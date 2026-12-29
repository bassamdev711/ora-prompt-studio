import { CAMERA_LIMITS, parseAspectRatio, type CameraDefinition, type Vec3 } from './model';
const rad=(deg:number)=>deg*Math.PI/180;
const deg=(radians:number)=>radians*180/Math.PI;
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const length=(v:Vec3)=>Math.hypot(...v);
const scaled=(v:Vec3,s:number):Vec3=>[v[0]*s,v[1]*s,v[2]*s];
const plus=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const normalizeAngle=(angle:number):number=>((angle+180)%360+360)%360-180;
export type DerivedCamera={azimuthDeg:number;elevationDeg:number;distanceM:number;aspect:number;activeSensorWidthMm:number;activeSensorHeightMm:number;horizontalFovDeg:number|null;verticalFovDeg:number|null;forward:Vec3;right:Vec3;up:Vec3};
/** Coordinates: world Y up, +Z front; +azimuth rotates camera from +Z toward +X.
 * Crop mode: centered crop, never stretch the physical virtual sensor.
 * Positive roll rotates the camera's right vector toward its original up vector. */
export function deriveCamera(camera:CameraDefinition):DerivedCamera {
  const offset=sub(camera.position,camera.target),distanceM=length(offset);
  const aspect=parseAspectRatio(camera.aspectRatio);
  if(!Number.isFinite(distanceM)||distanceM<CAMERA_LIMITS.distanceMin-1e-12||aspect===null||!Number.isFinite(camera.sensorWidthMm)||camera.sensorWidthMm<=0||!Number.isFinite(camera.sensorHeightMm)||camera.sensorHeightMm<=0||!Number.isFinite(camera.focalLengthMm)||camera.focalLengthMm<=0||!Number.isFinite(camera.rollDeg))throw new RangeError('Invalid camera geometry');
  const horizontal=Math.hypot(offset[0],offset[2]);
  // At the exact vertical pole there is no intrinsic azimuth. Use +Z as a deterministic fallback.
  const azimuth=horizontal===0?0:Math.atan2(offset[0],offset[2]);
  const elevation=Math.atan2(offset[1],horizontal);
  const forward=scaled(offset,-1/distanceM);
  const unrolledRight:Vec3=[Math.cos(azimuth),0,-Math.sin(azimuth)];
  const unrolledUp=cross(unrolledRight,forward);
  const roll=rad(camera.rollDeg);
  const right=plus(scaled(unrolledRight,Math.cos(roll)),scaled(unrolledUp,Math.sin(roll)));
  const up=plus(scaled(unrolledUp,Math.cos(roll)),scaled(unrolledRight,-Math.sin(roll)));
  const sensorAspect=camera.sensorWidthMm/camera.sensorHeightMm;
  const activeSensorWidthMm=aspect<sensorAspect?camera.sensorHeightMm*aspect:camera.sensorWidthMm;
  const activeSensorHeightMm=aspect>sensorAspect?camera.sensorWidthMm/aspect:camera.sensorHeightMm;
  const fov=(sensorMm:number)=>deg(2*Math.atan(sensorMm/(2*camera.focalLengthMm)));
  const perspective=camera.projection==='perspective';
  return {azimuthDeg:normalizeAngle(deg(azimuth)),elevationDeg:deg(elevation),distanceM,aspect,activeSensorWidthMm,activeSensorHeightMm,horizontalFovDeg:perspective?fov(activeSensorWidthMm):null,verticalFovDeg:perspective?fov(activeSensorHeightMm):null,forward,right,up};
}
export function setOrbit(camera:CameraDefinition,orbit:{azimuthDeg?:number;elevationDeg?:number;distanceM?:number}):CameraDefinition {
  const previous=deriveCamera(camera);
  const azimuth=orbit.azimuthDeg??previous.azimuthDeg,elevation=orbit.elevationDeg??previous.elevationDeg,distance=orbit.distanceM??previous.distanceM;
  if(!Number.isFinite(azimuth)||!Number.isFinite(elevation)||elevation< -90||elevation>90||!Number.isFinite(distance)||distance<CAMERA_LIMITS.distanceMin-1e-12||distance>CAMERA_LIMITS.distanceMax+1e-9)throw new RangeError('Invalid orbit values');
  const az=rad(normalizeAngle(azimuth)),el=rad(elevation);
  const position=plus(camera.target,[distance*Math.cos(el)*Math.sin(az),distance*Math.sin(el),distance*Math.cos(el)*Math.cos(az)]);
  if(position.some(n=>Math.abs(n)>CAMERA_LIMITS.world))throw new RangeError('Orbit position exceeds scene limits');
  return {...camera,position};
}
export type ProjectedPoint={x:number;y:number;depth:number;visible:boolean};
/** Normalized device coordinates x/y, with +x image right and +y image top.
 * Visibility means point frustum inclusion, not object occlusion. */
export function projectPoint(camera:CameraDefinition,point:Vec3):ProjectedPoint {
  const d=deriveCamera(camera),relative=sub(point,camera.position),depth=dot(relative,d.forward);
  const screenX=dot(relative,d.right),screenY=dot(relative,d.up);
  if(!Number.isFinite(depth)||!Number.isFinite(screenX)||!Number.isFinite(screenY))return {x:0,y:0,depth:0,visible:false};
  if(camera.projection==='perspective'&&depth<=0)return {x:0,y:0,depth,visible:false};
  const halfHeight=camera.projection==='perspective'?depth*Math.tan(rad(d.verticalFovDeg!)/2):camera.orthoHeightM/2;
  const x=screenX/(halfHeight*d.aspect),y=screenY/halfHeight;
  return {x,y,depth,visible:depth>=camera.nearM&&depth<=camera.farM&&Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=1+1e-12&&Math.abs(y)<=1+1e-12};
}
