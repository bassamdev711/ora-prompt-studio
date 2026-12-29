import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultScene, parseScene, serializeScene, validateScene, SCENE_JSON_MAX_BYTES, type CameraDefinition, type Vec3 } from '../engine/scene/model';
import { deriveCamera, setOrbit, projectPoint } from '../engine/scene/camera';
import { applyCameraPreset, cameraPresets, focalPresets } from '../engine/scene/presets';
const close=(actual:number,expected:number,epsilon=1e-8)=>assert.ok(Math.abs(actual-expected)<=epsilon,`${actual} differs from ${expected}`);
const closeVec=(actual:Vec3,expected:Vec3)=>actual.forEach((v,i)=>close(v,expected[i]));
const camera=(patch:Partial<CameraDefinition>={}):CameraDefinition=>({...createDefaultScene().camera,position:[0,0,10],target:[0,0,0],...patch});
test('full-frame lens crop and known FOV values',()=>{
  const d=deriveCamera(camera());close(d.horizontalFovDeg!,39.597752709049864);close(d.verticalFovDeg!,26.991466561591622);
  close(deriveCamera(camera({focalLengthMm:24})).verticalFovDeg!,53.13010235415598);
  close(deriveCamera(camera({focalLengthMm:85})).verticalFovDeg!,16.071421421069587);
  const square=deriveCamera(camera({aspectRatio:'1:1'}));close(square.activeSensorWidthMm,24);close(square.activeSensorHeightMm,24);close(square.horizontalFovDeg!,square.verticalFovDeg!);
  const wide=deriveCamera(camera({aspectRatio:'16:9'}));close(wide.activeSensorWidthMm,36);close(wide.activeSensorHeightMm,20.25);
  const portrait=deriveCamera(camera({aspectRatio:'9:16'}));close(portrait.activeSensorWidthMm,13.5);close(portrait.activeSensorHeightMm,24);
});
test('spherical orbit uses one canonical pose and target-relative distance',()=>{
  const start=camera({target:[2,3,4],position:[2,3,14]});
  const atEast=setOrbit(start,{azimuthDeg:90,elevationDeg:30,distanceM:6});closeVec(atEast.position,[2+3*Math.sqrt(3),6,4]);
  const derived=deriveCamera(atEast);close(derived.azimuthDeg,90);close(derived.elevationDeg,30);close(derived.distanceM,6);
  for(const a of [-179,-45,0,72,179])for(const e of [-89,-30,0,45,89]){
    const result=deriveCamera(setOrbit(start,{azimuthDeg:a,elevationDeg:e,distanceM:4}));close(result.azimuthDeg,a);close(result.elevationDeg,e);close(result.distanceM,4);
  }
  assert.equal(atEast.focalLengthMm,start.focalLengthMm);closeVec(atEast.target,start.target);assert.throws(()=>setOrbit(start,{distanceM:0}));assert.throws(()=>setOrbit(start,{elevationDeg:91}));
});
test('front/rear and exact poles maintain finite orthonormal basis with roll',()=>{
  const front=deriveCamera(camera());closeVec(front.forward,[0,0,-1]);closeVec(front.right,[1,0,0]);closeVec(front.up,[0,1,0]);
  const rear=deriveCamera(camera({position:[0,0,-10]}));closeVec(rear.right,[-1,0,0]);
  const rolled=deriveCamera(camera({rollDeg:90}));closeVec(rolled.right,[0,1,0]);closeVec(rolled.up,[-1,0,0]);
  const dot=(a:Vec3,b:Vec3)=>a.reduce((v,c,i)=>v+c*b[i],0);
  for(const y of [-10,10]){
    const pole=deriveCamera(camera({position:[0,y,0],rollDeg:37}));close(pole.elevationDeg,Math.sign(y)*90);
    for(const axis of [pole.right,pole.up,pole.forward])close(Math.hypot(...axis),1);
    close(dot(pole.right,pole.forward),0);close(dot(pole.up,pole.forward),0);close(dot(pole.up,pole.right),0);
  }
});
test('projection obeys screen coordinates, depth, clipping, roll and camera reversal',()=>{
  const c=camera();const origin=projectPoint(c,[0,0,0]);close(origin.x,0);close(origin.y,0);close(origin.depth,10);assert.ok(origin.visible);
  // At depth 10, active full frame sensor gives half-width=3.6 and half-height=2.4.
  close(projectPoint(c,[3.6,2.4,0]).x,1);close(projectPoint(c,[3.6,2.4,0]).y,1);
  assert.equal(projectPoint(c,[3.61,0,0]).visible,false);assert.equal(projectPoint(c,[0,0,11]).visible,false);
  assert.equal(projectPoint(camera({nearM:11}),[0,0,0]).visible,false);assert.equal(projectPoint(camera({farM:9}),[0,0,0]).visible,false);
  assert.ok(projectPoint(camera({position:[0,0,-10]}),[1,0,0]).x<0);
  assert.ok(projectPoint(camera({rollDeg:90}),[0,1,0]).x>0);
  assert.ok(projectPoint(camera({rollDeg:90}),[1,0,0]).y<0);
});
test('perspective movement differs from focal length; ortho projection ignores depth scaling',()=>{
  const c=camera(),near=[1,0,5] as Vec3,far=[1,0,0] as Vec3;
  close(projectPoint(c,near).x/projectPoint(c,far).x,2);
  const long={...c,focalLengthMm:100};close(projectPoint(long,near).x/projectPoint(long,far).x,2);
  const moved=setOrbit(c,{distanceM:20});close(projectPoint(moved,near).x/projectPoint(moved,far).x,4/3);
  const ortho=camera({projection:'orthographic',orthoHeightM:4});const d=deriveCamera(ortho);
  assert.equal(d.horizontalFovDeg,null);assert.equal(d.verticalFovDeg,null);close(projectPoint(ortho,near).x,projectPoint(ortho,far).x);
});
test('all lens presets and twelve view presets valid; OTS requires shoulder proxy',()=>{
  assert.deepEqual(focalPresets,[14,24,35,50,85,135,200]);assert.equal(cameraPresets.length,12);
  assert.equal(new Set(cameraPresets.map(p=>p.id)).size,12);assert.equal(cameraPresets.filter(p=>p.requiresShoulder).length,1);
  const doc=createDefaultScene();for(const p of cameraPresets){const c=applyCameraPreset(doc.camera,p.id);assert.ok(validateScene({...doc,camera:c}).ok);close(deriveCamera(c).elevationDeg,p.elevationDeg);close(c.rollDeg,p.rollDeg);assert.equal(c.focalLengthMm,doc.camera.focalLengthMm);}
  const low=applyCameraPreset(doc.camera,'low-angle'),worm=applyCameraPreset(doc.camera,'worm-eye');
  assert.ok(low.position[1]>0);assert.ok(worm.position[1]>0);assert.ok(Math.hypot(worm.position[0],worm.position[2])>.9);
  closeVec(applyCameraPreset(worm,'front').target,[0,.9,0]);
  assert.throws(()=>applyCameraPreset(doc.camera,'invalid'));
});
test('JSON scene round-trip canonical and independent; all language & engine choices validate',()=>{
  const doc=createDefaultScene();doc.metadata.name='مشهد تجريبي';doc.subject.description='زجاجة عطر';doc.output.language='ar';doc.composition.shoulderProxy=true;
  const parsed=parseScene(serializeScene(doc));assert.ok(parsed.ok);assert.deepEqual(parsed.value,doc);assert.equal(serializeScene(parsed.value),serializeScene(doc));
  parsed.value.camera.position[0]=20;assert.notEqual(parsed.value.camera.position[0],doc.camera.position[0]);
  for(const engine of ['chatgpt','gemini','grok','midjourney','flux'] as const)assert.ok(validateScene({...doc,output:{engine,language:'en'}}).ok);
});
test('reject malformed, oversized, unknown, unsafe and unsupported stage data',()=>{
  const doc=createDefaultScene();
  for(const item of [null,[],{...doc,schemaVersion:2},{...doc,unknown:true},{...doc,camera:{...doc.camera,target:doc.camera.position}},{...doc,camera:{...doc.camera,position:[Infinity,0,0]}},{...doc,camera:{...doc.camera,position:[NaN,0,0]}},{...doc,camera:{...doc.camera,position:[,0,0]}},{...doc,camera:{...doc.camera,aspectRatio:'3:0'}},{...doc,camera:{...doc.camera,farM:.001}},{...doc,camera:{...doc.camera,focalLengthMm:0}},{...doc,camera:{...doc.camera,sensorWidthMm:0}},{...doc,subject:{...doc.subject,description:'<script>alert(1)</script>'}},{...doc,subject:{...doc.subject,description:'https://assets.invalid/model.glb'}},{...doc,objects:[]},{...doc,composition:{...doc.composition,shoulderProxy:'yes'}},{...doc,output:{engine:'other',language:'en'}}])assert.equal(validateScene(item).ok,false);
  assert.equal(parseScene('{invalid').ok,false);assert.equal(parseScene(' '.repeat(SCENE_JSON_MAX_BYTES+1)).ok,false);assert.equal(parseScene('{"__proto__":{}}').ok,false);assert.throws(()=>serializeScene({...doc,camera:{...doc.camera,rollDeg:Infinity}}));
});
