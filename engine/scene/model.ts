/** Phase 1 scene intermediate representation. No renderer or browser dependencies. */
export type Vec3 = [number, number, number];
export type CameraDefinition = {
  position: Vec3; target: Vec3; rollDeg: number; focalLengthMm: number;
  sensorWidthMm: number; sensorHeightMm: number; projection: 'perspective' | 'orthographic';
  orthoHeightM: number; aspectRatio: string; nearM: number; farM: number;
  apertureF: number; focusDistanceM: number; depthOfField: boolean;
};
export type SubjectKind = 'product' | 'person' | 'interior';
export type SceneObject = { id: string; kind: 'subject' | 'floor' | 'platform'; name: string; position: Vec3; scale: Vec3; rotationDeg: Vec3; materialId: string };
export type LightDefinition = { id: string; kind: 'ambient' | 'directional'; position: Vec3; color: string; intensity: number };
export type MaterialDefinition = {id: string; color: string; roughness: number; metalness: number};
export type SceneDocument = {
  schemaVersion: 1; metadata: {name: string}; units: {world: 'm'; angles: 'deg'; lens: 'mm'};
  subject: {description: string; kind: SubjectKind}; camera: CameraDefinition;
  lighting: LightDefinition[]; objects: SceneObject[];
  composition: {guides: boolean; shoulderProxy: boolean}; environment: {background: string; grid: boolean};
  materials: MaterialDefinition[]; style: {description: string}; constraints: string[];
  output: {engine: 'chatgpt' | 'gemini' | 'grok' | 'midjourney' | 'flux'; language: 'ar' | 'en'};
};
export const CAMERA_LIMITS = { world: 1000, distanceMin: .05, distanceMax: 1000, focalMin: 1, focalMax: 1200, sensorMin: 1, sensorMax: 100, nearMin: .001, farMax: 10000, orthoMin: .05, orthoMax: 1000, apertureMin: .7, apertureMax: 128 } as const;
export const SCENE_JSON_MAX_BYTES = 256 * 1024;
export function createDefaultScene(): SceneDocument {
  return {
    schemaVersion: 1, metadata: {name: 'Untitled scene'}, units: {world:'m', angles:'deg', lens:'mm'},
    subject: {description: '', kind:'product'},
    camera: {position:[4,2.4,5],target:[0,.9,0],rollDeg:0,focalLengthMm:50,sensorWidthMm:36,sensorHeightMm:24,projection:'perspective',orthoHeightM:3,aspectRatio:'3:2',nearM:.01,farM:1000,apertureF:2.8,focusDistanceM:Math.hypot(4,1.5,5),depthOfField:false},
    lighting:[{id:'ambient',kind:'ambient',position:[0,0,0],color:'#ffffff',intensity:1.1},{id:'key',kind:'directional',position:[3,5,4],color:'#ffffff',intensity:2}],
    objects:[
      {id:'subject',kind:'subject',name:'Subject',position:[0,.9,0],scale:[1,1,1],rotationDeg:[0,0,0],materialId:'subject'},
      {id:'floor',kind:'floor',name:'Floor',position:[0,-.05,0],scale:[12,.1,12],rotationDeg:[0,0,0],materialId:'floor'},
      {id:'platform',kind:'platform',name:'Platform',position:[0,.15,0],scale:[1.8,.3,1.8],rotationDeg:[0,0,0],materialId:'platform'},
    ],
    composition:{guides:true,shoulderProxy:false}, environment:{background:'#121212',grid:true},
    materials:[{id:'subject',color:'#00ff41',roughness:.5,metalness:.05},{id:'floor',color:'#1a1a1a',roughness:.9,metalness:0},{id:'platform',color:'#292929',roughness:.65,metalness:.1}],
    style:{description:''},constraints:[], output:{engine:'chatgpt',language:'en'},
  };
}
export type SceneValidation = {ok:true;value:SceneDocument}|{ok:false;errors:string[]};
const plainObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value==='object' && !Array.isArray(value) && Object.getPrototypeOf(value)===Object.prototype;
const finiteIn = (value: unknown,min:number,max:number): value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const safeText = (value:unknown,max:number):value is string => typeof value==='string'&&value.length<=max&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(value)&&!/(?:\b(?:https?|ftp|file|javascript|data|vbscript):\s*|<\s*\/?\s*(?:script|iframe|object|embed|svg)\b)/iu.test(value);
export function parseAspectRatio(value: string): number | null {
  if(typeof value!=='string'||!/^\d{1,3}:\d{1,3}$/u.test(value))return null;
  const [w,h]=value.split(':').map(Number); const aspect=w/h;
  return w>0&&h>0&&aspect>=1/4&&aspect<=4 ? aspect:null;
}
const validVec=(v:unknown):v is Vec3 => Array.isArray(v)&&v.length===3&&v.every(n=>finiteIn(n,-CAMERA_LIMITS.world,CAMERA_LIMITS.world))&&[0,1,2].every(i=>Object.prototype.hasOwnProperty.call(v,i));
const cloneVec=(v:Vec3):Vec3=>[v[0],v[1],v[2]];
const enumOf=<T extends string>(value:unknown,options:readonly T[]):value is T => typeof value==='string'&&options.includes(value as T);
function sameShape(value:unknown,reference:unknown):boolean {
  if(Array.isArray(reference))return Array.isArray(value)&&value.length===reference.length&&reference.every((item,i)=>sameShape(value[i],item));
  if(plainObject(reference))return plainObject(value)&&Object.keys(value).length===Object.keys(reference).length&&Object.entries(reference).every(([key,item])=>Object.prototype.hasOwnProperty.call(value,key)&&sameShape(value[key],item));
  return value===reference;
}
export function validateScene(input:unknown):SceneValidation {
  const errors:string[]=[];
  function record(value:unknown,path:string,keys:string[]):Record<string,unknown> {
    if(!plainObject(value)){errors.push(`${path}: expected object`);return {};}
    for(const key of keys)if(!Object.prototype.hasOwnProperty.call(value,key))errors.push(`${path}.${key}: missing`);
    for(const key of Object.keys(value))if(!keys.includes(key))errors.push(`${path}: unknown field`);
    return value;
  }
  function check(ok:unknown,path:string){if(!ok)errors.push(`${path}: invalid or out of bounds`);}
  const defaults=createDefaultScene();
  const root=record(input,'scene',Object.keys(defaults));
  check(root.schemaVersion===1,'schemaVersion');
  const metadata=record(root.metadata,'metadata',['name']);
  check(safeText(metadata.name,120)&&metadata.name.trim().length>0,'metadata.name');
  check(sameShape(root.units,defaults.units),'units');
  const subject=record(root.subject,'subject',['description','kind']);
  check(safeText(subject.description,1500),'subject.description');
  check(enumOf(subject.kind,['product','person','interior']),'subject.kind');
  const c=record(root.camera,'camera',Object.keys(defaults.camera));
  check(validVec(c.position),'camera.position');check(validVec(c.target),'camera.target');
  if(validVec(c.position)&&validVec(c.target)){
    const d=Math.hypot(...c.position.map((n,i)=>n-(c.target as Vec3)[i]));
    check(finiteIn(d,CAMERA_LIMITS.distanceMin,CAMERA_LIMITS.distanceMax),'camera.distance');
  }
  check(finiteIn(c.rollDeg,-180,180),'camera.rollDeg');
  check(finiteIn(c.focalLengthMm,CAMERA_LIMITS.focalMin,CAMERA_LIMITS.focalMax),'camera.focalLengthMm');
  check(finiteIn(c.sensorWidthMm,CAMERA_LIMITS.sensorMin,CAMERA_LIMITS.sensorMax),'camera.sensorWidthMm');
  check(finiteIn(c.sensorHeightMm,CAMERA_LIMITS.sensorMin,CAMERA_LIMITS.sensorMax),'camera.sensorHeightMm');
  check(enumOf(c.projection,['perspective','orthographic']),'camera.projection');
  check(finiteIn(c.orthoHeightM,CAMERA_LIMITS.orthoMin,CAMERA_LIMITS.orthoMax),'camera.orthoHeightM');
  check(typeof c.aspectRatio==='string'&&parseAspectRatio(c.aspectRatio)!==null,'camera.aspectRatio');
  check(finiteIn(c.nearM,CAMERA_LIMITS.nearMin,CAMERA_LIMITS.distanceMax),'camera.nearM');
  check(finiteIn(c.farM,CAMERA_LIMITS.nearMin,CAMERA_LIMITS.farMax)&&typeof c.nearM==='number'&&c.farM>c.nearM,'camera.farM');
  check(finiteIn(c.apertureF,CAMERA_LIMITS.apertureMin,CAMERA_LIMITS.apertureMax),'camera.apertureF');
  check(finiteIn(c.focusDistanceM,CAMERA_LIMITS.distanceMin,CAMERA_LIMITS.farMax),'camera.focusDistanceM');
  check(typeof c.depthOfField==='boolean','camera.depthOfField');
  // Until a Scene Builder exists, imported fixed preview geometry must match what is rendered.
  for(const key of ['lighting','objects','environment','materials'] as const)check(sameShape(root[key],defaults[key]),key);
  const composition=record(root.composition,'composition',['guides','shoulderProxy']);
  check(typeof composition.guides==='boolean','composition.guides');check(typeof composition.shoulderProxy==='boolean','composition.shoulderProxy');
  const style=record(root.style,'style',['description']);check(safeText(style.description,500),'style.description');
  check(Array.isArray(root.constraints)&&root.constraints.length<=20&&Array.from(root.constraints).every(x=>safeText(x,200)),'constraints');
  const output=record(root.output,'output',['engine','language']);
  check(enumOf(output.engine,['chatgpt','gemini','grok','midjourney','flux']),'output.engine');
  check(enumOf(output.language,['ar','en']),'output.language');
  if(errors.length)return {ok:false,errors};
  // Build fresh canonical known keys and detach from the incoming object.
  const valid=root as SceneDocument;
  const camera=valid.camera;
  return {ok:true,value:{...defaults,metadata:{name:valid.metadata.name},subject:{description:valid.subject.description,kind:valid.subject.kind},camera:{position:cloneVec(camera.position),target:cloneVec(camera.target),rollDeg:camera.rollDeg,focalLengthMm:camera.focalLengthMm,sensorWidthMm:camera.sensorWidthMm,sensorHeightMm:camera.sensorHeightMm,projection:camera.projection,orthoHeightM:camera.orthoHeightM,aspectRatio:camera.aspectRatio,nearM:camera.nearM,farM:camera.farM,apertureF:camera.apertureF,focusDistanceM:camera.focusDistanceM,depthOfField:camera.depthOfField},composition:{guides:valid.composition.guides,shoulderProxy:valid.composition.shoulderProxy},style:{description:valid.style.description},constraints:[...valid.constraints],output:{engine:valid.output.engine,language:valid.output.language}}};
}
export function parseScene(json:string):SceneValidation {
  if(typeof json!=='string'||json.length>SCENE_JSON_MAX_BYTES||new TextEncoder().encode(json).byteLength>SCENE_JSON_MAX_BYTES)return {ok:false,errors:['scene: exceeds import size limit']};
  try{return validateScene(JSON.parse(json));}catch{return {ok:false,errors:['scene: invalid JSON']};}
}
export function serializeScene(doc:SceneDocument):string {
  const result=validateScene(doc);
  if(!result.ok)throw new TypeError(result.errors.join('; '));
  return JSON.stringify(result.value,null,2);
}
