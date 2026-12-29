'use client';

import { Component, type CSSProperties, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Matrix4, OrthographicCamera, PerspectiveCamera, Vector3, MathUtils } from 'three';
import type { SceneDocument, CameraDefinition, Vec3 } from '@/engine/scene/model';
import { deriveCamera, setOrbit, projectPoint } from '@/engine/scene/camera';
import styles from './viewport.module.css';

type Quality = 'low' | 'medium' | 'high';
type Locale = 'ar' | 'en';
type Mode = 'webgl' | '2d';
interface ViewportProps {
  document: SceneDocument;
  locale: Locale;
  onCameraChange: (camera: CameraDefinition) => void;
  quality: Quality;
  force2D: boolean;
  onModeChange?: (mode: Mode) => void;
}

const translations = {
  en: {
    canvas: 'Interactive camera viewport', webgl: 'WEBGL / LIVE', fallback: '2D / PROJECTED', checking: 'Initializing viewport',
    help: 'Drag to orbit · scroll or pinch to move camera (perspective) or resize frame (orthographic) · arrow keys to orbit',
    explanation: 'Geometry projection; lighting and occlusion are not simulated in 2D.', unavailable: 'WebGL unavailable or lost. Geometry remains usable.',
    retry: 'Retry 3D', reference: 'REFERENCE / FIXED STAGE', perspective: 'Perspective', orthographic: 'Orthographic',
  },
  ar: {
    canvas: 'معاينة الكاميرا التفاعلية', webgl: 'WEBGL / مباشر', fallback: '2D / إسقاط هندسي', checking: 'تهيئة المعاينة',
    help: 'اسحب للدوران · مرّر أو قرّب بإصبعين لتحريك الكاميرا في المنظوري أو تغيير حجم الإطار في المتعامد · الأسهم للدوران',
    explanation: 'إسقاط هندسي دون محاكاة الإضاءة أو الاحتجاب في الوضع الثنائي.', unavailable: 'تعذر WebGL أو فُقد سياقه. لا تزال المعاينة الهندسية متاحة.',
    retry: 'إعادة محاولة 3D', reference: 'مرجع / مشهد ثابت', perspective: 'منظوري', orthographic: 'متعامد',
  },
} as const;

function CameraRig({ camera }: { camera: CameraDefinition }) {
  const { set, invalidate } = useThree();
  const active = useMemo(() => {
    const derived = deriveCamera(camera);
    const next = camera.projection === 'perspective'
      ? Object.assign(new PerspectiveCamera(), { manual: true })
      : Object.assign(new OrthographicCamera(), { manual: true });
    next.position.set(...camera.position);
    const right = new Vector3(...derived.right), up = new Vector3(...derived.up);
    const back = new Vector3(...derived.forward).negate();
    next.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, up, back));
    next.near = camera.nearM;
    next.far = camera.farM;
    if (next instanceof PerspectiveCamera) {
      next.aspect = derived.aspect;
      next.fov = derived.verticalFovDeg ?? 35;
    } else {
      const h = camera.orthoHeightM / 2, w = h * derived.aspect;
      next.left = -w; next.right = w; next.top = h; next.bottom = -h;
    }
    next.updateProjectionMatrix();
    next.updateMatrixWorld(true);
    return next;
  }, [camera]);
  useLayoutEffect(() => {
    // The exact same view basis and projection parameters used by projectPoint.
    set({ camera: active });
    invalidate();
  }, [active, invalidate, set]);
  return null;
}

function CanvasContext({ onLost }: { onLost: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const element = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    element.addEventListener('webglcontextlost', lost);
    return () => element.removeEventListener('webglcontextlost', lost);
  }, [gl, onLost]);
  return null;
}

function Product({ color }: { color: string }) {
  return <group>
    <mesh position={[0, -.14, 0]}>
      <boxGeometry args={[.64, .84, .36]} />
      <meshStandardMaterial color={color} roughness={.34} metalness={.2} />
    </mesh>
    <mesh position={[0, .35, 0]}>
      <cylinderGeometry args={[.19, .22, .15, 18]} />
      <meshStandardMaterial color='#77756a' roughness={.38} metalness={.5} />
    </mesh>
    <mesh position={[0, .53, 0]}>
      <cylinderGeometry args={[.23, .23, .21, 18]} />
      <meshStandardMaterial color='#1b1c1b' roughness={.26} metalness={.45} />
    </mesh>
    <mesh position={[0, -.12, .183]}>
      <boxGeometry args={[.4, .31, .012]} />
      <meshStandardMaterial color='#171717' roughness={.85} />
    </mesh>
    <mesh position={[0, -.09, .19]}>
      <boxGeometry args={[.21, .024, .006]} />
      <meshStandardMaterial color='#b4bbb4' />
    </mesh>
    <mesh position={[0, -.15, .19]}>
      <boxGeometry args={[.28, .014, .006]} />
      <meshStandardMaterial color='#656e66' />
    </mesh>
  </group>;
}

function Person({ color }: { color: string }) {
  return <group>
    <mesh position={[0, .60, 0]}><sphereGeometry args={[.17, 16, 12]} /><meshStandardMaterial color={color} roughness={.7} /></mesh>
    <mesh position={[0, .21, 0]}><cylinderGeometry args={[.23, .16, .51, 12]} /><meshStandardMaterial color={color} roughness={.7} /></mesh>
    {[-1, 1].map((side) => <group key={side}>
      <mesh position={[.12 * side, -.36, 0]}><cylinderGeometry args={[.095, .075, .64, 10]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[.29 * side, .06, 0]} rotation={[0, 0, .14 * side]}><cylinderGeometry args={[.07, .055, .49, 10]} /><meshStandardMaterial color={color} /></mesh>
    </group>)}
  </group>;
}

function Interior({ color }: { color: string }) {
  return <group>
    <mesh position={[0, -.35, 0]}><boxGeometry args={[1.2, .28, .75]} /><meshStandardMaterial color={color} roughness={.85} /></mesh>
    <mesh position={[0, .08, -.31]}><boxGeometry args={[1.2, .65, .16]} /><meshStandardMaterial color={color} roughness={.85} /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[.53 * side, -.08, .04]}><boxGeometry args={[.16, .45, .64]} /><meshStandardMaterial color={color} roughness={.86} /></mesh>)}
  </group>;
}

function Scene({ document, quality, onLost }: { document: SceneDocument; quality: Quality; onLost: () => void }) {
  const derived = deriveCamera(document.camera);
  const shoulder = document.composition.shoulderProxy;
  return <>
    <CameraRig camera={document.camera} />
    <CanvasContext onLost={onLost} />
    <color attach='background' args={[document.environment.background]} />
    {document.lighting.map(light => light.kind === 'ambient'
      ? <ambientLight key={light.id} color={light.color} intensity={light.intensity} />
      : <directionalLight key={light.id} position={light.position} color={light.color} intensity={light.intensity} />)}
    {document.objects.map(object => {
      const material = document.materials.find(item => item.id === object.materialId);
      const color = material?.color ?? '#b8c0b8';
      return <group key={object.id} position={object.position} rotation={object.rotationDeg.map(MathUtils.degToRad) as Vec3} scale={object.scale}>
        {object.kind === 'floor' && <mesh><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={color} roughness={material?.roughness ?? .9} metalness={material?.metalness ?? 0} /></mesh>}
        {object.kind === 'platform' && <mesh><cylinderGeometry args={[.5, .5, 1, quality === 'low' ? 20 : 40]} /><meshStandardMaterial color={color} roughness={material?.roughness ?? .6} metalness={material?.metalness ?? .1} /></mesh>}
        {object.kind === 'subject' && (document.subject.kind === 'person' ? <Person color={color} /> : document.subject.kind === 'interior' ? <Interior color={color} /> : <Product color={color} />)}
      </group>;
    })}
    {document.environment.grid && <gridHelper args={[12, 24, '#424842', '#292929']} position={[0, .004, 0]} />}
    {shoulder && <mesh position={document.camera.position.map((v, i) => v + derived.forward[i] * .75 + derived.right[i] * -.34 + derived.up[i] * -.32) as Vec3}>
      <sphereGeometry args={[.22, 16, 10]} /><meshStandardMaterial color='#535c53' roughness={.9} />
    </mesh>}
  </>;
}

type Line = [Vec3, Vec3];
function boxLines(center: Vec3, size: Vec3): Line[] {
  const points: Vec3[] = [];
  for (let i = 0; i < 8; i++) points.push([center[0] + (i & 1 ? 1 : -1) * size[0] / 2, center[1] + (i & 2 ? 1 : -1) * size[1] / 2, center[2] + (i & 4 ? 1 : -1) * size[2] / 2]);
  const lines: Line[] = [];
  for (let i = 0; i < 8; i++) for (const axis of [1, 2, 4]) if (!(i & axis)) lines.push([points[i], points[i | axis]]);
  return lines;
}
function transformLocal(point: Vec3, position: Vec3, scale: Vec3, rotation: Vec3): Vec3 {
  // Identical XYZ Euler rotation order to Three.js; apply Z, then Y, then X.
  const [a, b, c] = rotation.map(MathUtils.degToRad);
  const [x, y, z] = point.map((value, index) => value * scale[index]);
  const x1 = Math.cos(c) * x - Math.sin(c) * y, y1 = Math.sin(c) * x + Math.cos(c) * y;
  const x2 = Math.cos(b) * x1 + Math.sin(b) * z, z2 = -Math.sin(b) * x1 + Math.cos(b) * z;
  return [x2 + position[0], Math.cos(a) * y1 - Math.sin(a) * z2 + position[1], Math.sin(a) * y1 + Math.cos(a) * z2 + position[2]];
}
function cylinderLines(radius: number, height: number, center: Vec3): Line[] {
  const lines: Line[] = [];
  for (let i = 0; i < 24; i++) {
    const point = (angle: number, y: number): Vec3 => [center[0] + radius * Math.cos(angle), center[1] + y, center[2] + radius * Math.sin(angle)];
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    for (const sign of [-1, 1]) lines.push([point(a, sign * height / 2), point(b, sign * height / 2)]);
    if (i % 6 === 0) lines.push([point(a, -height / 2), point(a, height / 2)]);
  }
  return lines;
}
function ProjectedFallback({ document }: { document: SceneDocument }) {
  const aspect = deriveCamera(document.camera).aspect;
  const height = 600, width = height * aspect;
  const geometries = document.objects.flatMap(object => {
    let lines: Line[];
    if (object.kind === 'floor') lines = boxLines([0, 0, 0], [1, 1, 1]);
    else if (object.kind === 'platform') lines = cylinderLines(.5, 1, [0, 0, 0]);
    else if (document.subject.kind === 'person') lines = [...boxLines([0, .21, 0], [.46, .51, .32]), ...boxLines([0, .60, 0], [.34, .34, .34]), ...[-1, 1].flatMap(s => [...boxLines([.12 * s, -.36, 0], [.19, .64, .19]), ...boxLines([.29 * s, .06, 0], [.14, .49, .14])])];
    else if (document.subject.kind === 'interior') lines = [...boxLines([0, -.35, 0], [1.2, .28, .75]), ...boxLines([0, .08, -.31], [1.2, .65, .16])];
    else lines = [...boxLines([0, -.14, 0], [.64, .84, .36]), ...cylinderLines(.21, .15, [0, .35, 0]), ...cylinderLines(.23, .21, [0, .53, 0]), ...boxLines([0,-.12,.183],[.4,.31,.012])];
    return lines.map(([a, b]) => ({ line: [transformLocal(a, object.position, object.scale, object.rotationDeg), transformLocal(b, object.position, object.scale, object.rotationDeg)] as Line, stroke: object.kind === 'subject' ? '#00FF41' : '#646a64' }));
  });
  if (document.environment.grid) for (let i = -6; i <= 6; i += .5) geometries.push(
    { line: [[i, .004, -6], [i, .004, 6]], stroke: '#383838' },
    { line: [[-6, .004, i], [6, .004, i]], stroke: '#383838' });
  if (document.composition.shoulderProxy) {
    const d = deriveCamera(document.camera);
    const p = document.camera.position.map((v, i) => v+d.forward[i]*.75+d.right[i]*-.34+d.up[i]*-.32) as Vec3;
    for (const line of boxLines(p, [.44,.44,.44])) geometries.push({ line, stroke: '#888888' });
  }
  return <svg className={styles.fallback} viewBox={`0 0 ${width} ${height}`} aria-hidden='true' style={{ background: document.environment.background }}>
    {geometries.map(({ line, stroke }, index) => {
      let [a, b] = line;
      let pa = projectPoint(document.camera, a), pb = projectPoint(document.camera, b);
      const {nearM, farM} = document.camera;
      // Clip to camera depth range before dividing by perspective depth.
      if ((pa.depth < nearM && pb.depth < nearM) || (pa.depth > farM && pb.depth > farM)) return null;
      for (const plane of [nearM, farM]) {
        const isOutside = (depth: number) => plane === nearM ? depth < plane : depth > plane;
        if (isOutside(pa.depth)) {
          const t = (plane - pa.depth) / (pb.depth - pa.depth);
          a = a.map((v,i) => v + (b[i] - v) * t) as Vec3;
          pa = projectPoint(document.camera, a);
        }
        if (isOutside(pb.depth)) {
          const t = (plane - pb.depth) / (pa.depth - pb.depth);
          b = b.map((v,i) => v + (a[i] - v) * t) as Vec3;
          pb = projectPoint(document.camera, b);
        }
      }
      if (![pa.x, pa.y, pb.x, pb.y].every(Number.isFinite)) return null;
      return <line key={index} x1={(pa.x+1)*width/2} y1={(1-pa.y)*height/2} x2={(pb.x+1)*width/2} y2={(1-pb.y)*height/2} stroke={stroke} strokeWidth={1.4} vectorEffect='non-scaling-stroke' />;
    })}
  </svg>;
}

class RenderBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function webglAvailable() {
  try {
    const test = window.document.createElement('canvas');
    const gl = test.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

export default function Viewport({ document, locale, onCameraChange, quality, force2D, onModeChange }: ViewportProps) {
  const copy = translations[locale];
  const [status, setStatus] = useState<'checking' | Mode>('checking');
  const [revision, setRevision] = useState(0);
  const current = useRef(document.camera);
  const callback = useRef(onCameraChange);
  const frame = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const fail = useCallback(() => setStatus('2d'), []);
  useLayoutEffect(() => { current.current = document.camera; callback.current = onCameraChange; }, [document.camera, onCameraChange]);
  useEffect(() => {
    if (force2D) return;
    const timer = window.setTimeout(() => setStatus(webglAvailable() ? 'webgl' : '2d'), 0);
    return () => clearTimeout(timer);
  }, [revision, force2D]);
  const mode = force2D || status !== 'webgl' ? '2d' : 'webgl';
  useEffect(() => { onModeChange?.(mode); }, [mode, onModeChange]);
  const change = useCallback((next: CameraDefinition) => {
    current.current = next;
    callback.current(next);
  }, []);
  const orbit = useCallback((dx: number, dy: number) => {
    const camera = current.current;
    const { azimuthDeg, elevationDeg } = deriveCamera(camera);
    try { change(setOrbit(camera, { azimuthDeg: azimuthDeg - dx, elevationDeg: MathUtils.clamp(elevationDeg + dy,-89,89) })); } catch { /* Ignore out-of-bounds orbit. */ }
  }, [change]);
  const dolly = useCallback((factor: number) => {
    const camera = current.current;
    const { distanceM } = deriveCamera(camera);
    // Camera gestures use dolly in perspective and frame-height zoom in orthographic.
    // Optical focal length is always a separate inspector action.
    try { change(camera.projection === 'orthographic' ? {...camera,orthoHeightM:MathUtils.clamp(camera.orthoHeightM*factor,.4,12)} : setOrbit(camera, { distanceM: MathUtils.clamp(distanceM * factor, .5, 18) })); } catch { /* Ignore out-of-bounds dolly. */ }
  }, [change]);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      dolly(Math.exp(MathUtils.clamp(event.deltaY * (event.deltaMode === 1 ? .016 : .0015), -.4,.4)));
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [dolly]);

  const d = deriveCamera(document.camera);
  return <section className={styles.viewport} data-render-mode={mode} aria-label={copy.canvas}>
    <div className={styles.bar} dir='ltr'>
      <span><i className={mode === 'webgl' ? styles.live : styles.idle} />{status === 'checking' && !force2D ? copy.checking : mode === 'webgl' ? copy.webgl : copy.fallback}</span>
      <span>{copy.reference}</span>
    </div>
    <div className={styles.stage}><div ref={frame} tabIndex={0} role='group' aria-label={copy.canvas} className={styles.frame} dir='ltr' style={{ aspectRatio: d.aspect, "--frame-aspect": d.aspect } as CSSProperties}
      onPointerDown={event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        frame.current?.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, {x: event.clientX, y: event.clientY});
      }}
      onPointerMove={event => {
        const previous = pointers.current.get(event.pointerId);
        if (!previous) return;
        const next = {x: event.clientX, y: event.clientY};
        const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId);
        pointers.current.set(event.pointerId, next);
        if (others.length === 1) {
          const [,other] = others[0];
          const before = Math.hypot(previous.x-other.x, previous.y-other.y);
          const after = Math.hypot(next.x-other.x,next.y-other.y);
          if (before > 3 && after > 3) dolly(before/after);
        } else if (others.length === 0) orbit((next.x-previous.x)*.35,(next.y-previous.y)*.35);
      }}
      onPointerUp={event => pointers.current.delete(event.pointerId)}
      onPointerCancel={event => pointers.current.delete(event.pointerId)}
      onLostPointerCapture={event => pointers.current.delete(event.pointerId)}
      onKeyDown={event => {
        const step = event.shiftKey ? 10 : 2;
        switch(event.key) {
          case 'ArrowLeft': orbit(step,0); break;
          case 'ArrowRight': orbit(-step,0); break;
          case 'ArrowUp': orbit(0,step); break;
          case 'ArrowDown': orbit(0,-step); break;
          case '+': case '=': dolly(.9); break;
          case '-': dolly(1.1); break;
          default: return;
        }
        event.preventDefault();
      }}>
      {mode === 'webgl' ? <RenderBoundary key={`${revision}-${quality}`} onFailure={fail}><Canvas frameloop='demand' dpr={[1, quality === 'low' ? 1 : quality === 'medium' ? 1.25 : 1.5]} gl={{ antialias: quality !== 'low', powerPreference: 'low-power' }} style={{ position: 'absolute', inset: 0 }}><Scene document={document} quality={quality} onLost={fail} /></Canvas></RenderBoundary> : <ProjectedFallback document={document} />}
      {document.composition.guides && <svg className={styles.guides} viewBox='0 0 300 300' preserveAspectRatio='none' aria-hidden='true'>
        <path d='M100 0V300 M200 0V300 M0 100H300 M0 200H300' fill='none' stroke='#00FF41' strokeDasharray='3 4' vectorEffect='non-scaling-stroke' opacity='.55' />
        <path d='M143 150H157 M150 143V157' fill='none' stroke='#00FF41' vectorEffect='non-scaling-stroke' />
      </svg>}
      <span className={styles.hud}>{document.camera.projection === 'perspective' ? `${document.camera.focalLengthMm}mm · ${(d.verticalFovDeg ?? 0).toFixed(1)}° V` : `ORTHO · ${document.camera.orthoHeightM}m`} <br />{d.distanceM.toFixed(2)}m · AZ {d.azimuthDeg.toFixed(0)}° · EL {d.elevationDeg.toFixed(0)}°</span>
    </div></div>
    <div className={styles.footer}><p>{copy.help}</p>{mode === '2d' && <p>{copy.explanation}</p>}
      {!force2D && status === '2d' && <p role='status'>{copy.unavailable} <button type='button' onClick={() => { setStatus('checking'); setRevision(value => value+1); }}>{copy.retry}</button></p>}
    </div>
  </section>;
}
