import type { CameraDefinition, Vec3 } from './model';
import { setOrbit } from './camera';
export type CameraPreset={id:string;labelAr:string;labelEn:string;azimuthDeg:number;elevationDeg:number;rollDeg:number;distanceM?:number;target?:Vec3;requiresShoulder?:boolean};
export const focalPresets=[14,24,35,50,85,135,200] as const;
export const cameraPresets:CameraPreset[]=[
  {id:'front',labelAr:'أمامي',labelEn:'Front View',azimuthDeg:0,elevationDeg:0,rollDeg:0},
  {id:'side',labelAr:'جانبي',labelEn:'Side View',azimuthDeg:90,elevationDeg:0,rollDeg:0},
  {id:'three-quarter',labelAr:'ثلاثة أرباع',labelEn:'Three-quarter View',azimuthDeg:45,elevationDeg:0,rollDeg:0},
  {id:'rear',labelAr:'خلفي',labelEn:'Rear View',azimuthDeg:180,elevationDeg:0,rollDeg:0},
  {id:'top-down',labelAr:'عمودي من الأعلى',labelEn:'Top-down View',azimuthDeg:0,elevationDeg:90,rollDeg:0},
  {id:'bird-eye',labelAr:'عين الطائر',labelEn:"Bird's-eye View",azimuthDeg:30,elevationDeg:70,rollDeg:0},
  {id:'low-angle',labelAr:'زاوية منخفضة',labelEn:'Low Angle',azimuthDeg:0,elevationDeg:-10,rollDeg:0,distanceM:4},
  {id:'high-angle',labelAr:'زاوية مرتفعة',labelEn:'High Angle',azimuthDeg:0,elevationDeg:35,rollDeg:0},
  {id:'dutch',labelAr:'زاوية هولندية',labelEn:'Dutch Angle',azimuthDeg:0,elevationDeg:0,rollDeg:20},
  {id:'over-the-shoulder',labelAr:'فوق الكتف',labelEn:'Over-the-shoulder',azimuthDeg:15,elevationDeg:5,rollDeg:0,requiresShoulder:true},
  {id:'eye-level',labelAr:'مستوى العين',labelEn:'Eye Level',azimuthDeg:25,elevationDeg:0,rollDeg:0},
  {id:'worm-eye',labelAr:'من مستوى الأرض',labelEn:"Worm's-eye View",azimuthDeg:0,elevationDeg:-50,rollDeg:0,distanceM:1.8,target:[0,1.5,0]},
];
export function applyCameraPreset(camera:CameraDefinition,id:string):CameraDefinition {
  const p=cameraPresets.find(x=>x.id===id);
  if(!p)throw new RangeError('Unknown camera preset');
  // Presets frame the fixed phase-one stage: reset target to its center unless
  // a preset needs a different height; keep lens and user distance unless overridden.
  const target:Vec3=p.target?[...p.target]:[0,.9,0];
  const position:Vec3=[camera.position[0]-camera.target[0]+target[0],camera.position[1]-camera.target[1]+target[1],camera.position[2]-camera.target[2]+target[2]];
  const moved=setOrbit({...camera,position,target},{azimuthDeg:p.azimuthDeg,elevationDeg:p.elevationDeg,distanceM:p.distanceM});
  return {...moved,rollDeg:p.rollDeg};
}
