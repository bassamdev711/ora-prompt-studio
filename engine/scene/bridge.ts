import { adapters } from '../adapters';
import { deriveCamera } from './camera';
import { type SceneDocument, validateScene } from './model';

/** Camera-only compiler bridge. Legacy prompt builder and adapters remain unchanged. */
export const CAMERA_BRIDGE_VERSION = '1.0.0';
const n = (value: number): string => String(Number(value.toFixed(2)));
const clean = (value: string) => value.trim().replace(/\s+/gu, ' ');

type Result = {
  text: string;
  warnings: string[];
  trace?: {
    version: string;
    engine: SceneDocument['output']['engine'];
    projection: SceneDocument['camera']['projection'];
    azimuthDeg: number;
    elevationDeg: number;
    distanceM: number;
    focalLengthMm: number;
    horizontalFovDeg: number | null;
    verticalFovDeg: number | null;
    aspectRatio: string;
    rollDeg: number;
    apertureF: number;
    focusDistanceM: number;
    depthOfField: boolean;
    constraints: string[];
  };
};

const prefixes = {
  chatgpt: ['Create an image of ', 'أنشئ صورة لـ: '],
  gemini: ['Create a visually coherent image featuring ', 'أنشئ صورة متماسكة بصريًا تتضمن: '],
  grok: ['Generate an image: ', 'ولّد صورة: '],
  midjourney: ['', ''],
  flux: ['', ''],
} as const;

/** Localize adapter-owned framing only; never translate or replace the user's own subject. */
function promptFor(doc: SceneDocument, descriptions: string[], restrictions: string[]): string {
  const parts = { subject: clean(doc.subject.description), descriptions, restrictions, ratio: doc.camera.aspectRatio };
  const adapter = adapters[doc.output.engine];
  if (doc.output.language === 'en') return adapter(parts);
  // Midjourney's documented ratio suffix remains machine-readable. For other
  // engines, give ratio as ordinary text; do not introduce provider-specific flags.
  if (doc.output.engine === 'midjourney') return adapter(parts);
  const [from, to] = prefixes[doc.output.engine];
  const text = adapter({ ...parts, ratio: '' });
  const localized = from && text.startsWith(from) ? to + text.slice(from.length) : text;
  return [localized, `نسبة أبعاد الصورة: ${parts.ratio}.`].join(' ');
}

export function compileCameraBridge(doc: SceneDocument): Result {
  const validated = validateScene(doc);
  const ar = doc?.output?.language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  if (!validated.ok) return { text: '', warnings: [t('Invalid scene: ', 'بيانات المشهد غير صالحة: ') + validated.errors.join('; ')] };
  const scene = validated.value;
  if (!clean(scene.subject.description)) return { text: '', warnings: [t('Enter a subject description before compiling a prompt.', 'أدخل وصف العنصر الرئيسي قبل إنشاء البرومبت.')] };
  const c = scene.camera;
  const d = deriveCamera(c);
  const clauses: string[] = [];
  // Elevation and azimuth are relative to the target and the scene axes, not
  // inferred from the description. The proxy's front is +Z; a real subject may differ.
  const absAz = Math.abs(d.azimuthDeg);
  const view = absAz <= 15 ? t('front-facing view', 'منظر أمامي')
    : absAz < 75 ? t('three-quarter view', 'منظر بثلاثة أرباع')
      : absAz <= 105 ? t('side view', 'منظر جانبي')
        : absAz < 165 ? t('rear three-quarter view', 'منظر خلفي بثلاثة أرباع')
          : t('rear-facing view', 'منظر خلفي');
  const elevation = d.elevationDeg >= 75 ? t('near top-down view', 'منظر شبه عمودي من الأعلى')
    : d.elevationDeg >= 15 ? t('high-angle view', 'زاوية تصوير مرتفعة')
      : d.elevationDeg <= -75 ? t('near worm’s-eye view', 'منظر شبه عمودي من الأسفل')
        : d.elevationDeg <= -15 ? t('low-angle view', 'زاوية تصوير منخفضة')
          : t('roughly level with the target', 'بمستوى نقطة التركيز تقريبًا');
  // At a pole, azimuth is not a useful horizontal view classification.
  const shot = Math.abs(d.elevationDeg) >= 75 ? elevation : `${view}; ${elevation}`;
  clauses.push(t(`${shot} (camera azimuth ${n(d.azimuthDeg)}°, elevation ${n(d.elevationDeg)}° relative to the scene target)`,
    `${shot} (سمت الكاميرا ${n(d.azimuthDeg)}°، الارتفاع الزاوي ${n(d.elevationDeg)}° بالنسبة إلى هدف المشهد)`));
  if (scene.composition.shoulderProxy) {
    clauses.push(t('over-the-shoulder composition, guided by the proxy shoulder', 'تكوين من فوق الكتف بالاسترشاد بمجسم الكتف التمثيلي'));
  }
  clauses.push(c.projection === 'perspective'
    ? t(`camera-to-target distance ${n(d.distanceM)} m; camera position and distance determine viewpoint perspective`,
      `المسافة بين الكاميرا والهدف ${n(d.distanceM)} متر؛ موضع الكاميرا والمسافة يحددان منظور نقطة التصوير`)
    : t(`camera-to-target distance ${n(d.distanceM)} m; moving along the viewing axis does not change orthographic framing`,
      `المسافة بين الكاميرا والهدف ${n(d.distanceM)} متر؛ التحريك على محور النظر لا يغير التأطير المتعامد`));
  if (c.projection === 'perspective' && d.horizontalFovDeg !== null && d.verticalFovDeg !== null) {
    const f = d.horizontalFovDeg;
    const character = f > 90 ? t('ultra-wide framing', 'تأطير فائق الاتساع')
      : f > 65 ? t('wide-angle framing', 'تأطير واسع الزاوية')
        : f > 42 ? t('standard framing', 'تأطير اعتيادي')
          : t('narrow-angle framing', 'تأطير ضيق الزاوية');
    clauses.push(t(
      `perspective projection; ${character}, ${n(c.focalLengthMm)} mm focal length on a virtual ${n(c.sensorWidthMm)} × ${n(c.sensorHeightMm)} mm sensor (active area ${n(d.activeSensorWidthMm)} × ${n(d.activeSensorHeightMm)} mm); horizontal field of view ${n(f)}°, vertical field of view ${n(d.verticalFovDeg)}°; changing the lens at a fixed camera position changes framing, not viewpoint perspective`,
      `إسقاط منظوري؛ ${character}، بعد بؤري ${n(c.focalLengthMm)} مم على مستشعر افتراضي ${n(c.sensorWidthMm)} × ${n(c.sensorHeightMm)} مم (المساحة الفعالة ${n(d.activeSensorWidthMm)} × ${n(d.activeSensorHeightMm)} مم)؛ مجال رؤية أفقي ${n(f)}° ورأسي ${n(d.verticalFovDeg)}°؛ تغيير العدسة مع ثبات موقع الكاميرا يغير التأطير لا منظور نقطة التصوير`));
  } else {
    clauses.push(t(`orthographic projection with parallel lines and no perspective foreshortening from distance; view height ${n(c.orthoHeightM)} m, view width ${n(c.orthoHeightM * d.aspect)} m; framing is controlled by view size, not focal length`,
      `إسقاط متعامد بخطوط متوازية دون تصاغر منظوري بسبب المسافة؛ ارتفاع مجال العرض ${n(c.orthoHeightM)} متر وعرضه ${n(c.orthoHeightM * d.aspect)} متر؛ حجم العرض هو الذي يحدد التأطير لا البعد البؤري`));
  }
  if (Math.abs(c.rollDeg) > 0.001) {
    const angle = Math.abs(c.rollDeg);
    const roll = angle >= 165 ? t('inverted camera orientation', 'اتجاه كاميرا مقلوب')
      : angle >= 85 ? t('strongly rotated camera orientation', 'دوران كبير لاتجاه الكاميرا')
        : angle >= 5 ? t('tilted (Dutch-angle) composition', 'تكوين مائل (زاوية هولندية)')
          : t('slight camera tilt', 'ميل طفيف للكاميرا');
    clauses.push(t(`${roll}, camera roll ${n(c.rollDeg)}°`, `${roll}، دوران الكاميرا حول محور النظر ${n(c.rollDeg)}°`));
  } else clauses.push(t('level camera roll (0°)', 'دوران الكاميرا حول محور النظر 0°'));
  if (clean(scene.style.description)) clauses.push(clean(scene.style.description));
  const constraints = Array.from(new Set(scene.constraints.map(clean).filter(Boolean)));
  const warnings = [t(
    'Camera numbers are exact only for the local preview. They are visual targets, not guaranteed controls of the external generator; framing may also differ when the subject differs from the proxy.',
    'الأرقام الهندسية دقيقة للمعاينة المحلية فقط. وهي أهداف بصرية وليست تحكمًا مضمونًا في المولّد الخارجي؛ وقد يختلف التأطير عند اختلاف العنصر الحقيقي عن المجسم التمثيلي.')];
  if (scene.output.engine !== 'midjourney') warnings.push(t(
    'Aspect ratio is a text hint; set it separately in the generator if supported.',
    'نسبة الأبعاد تلميح نصي؛ اضبطها منفصلة في المولّد إذا كان يدعمها.'));
  if (c.projection === 'orthographic') warnings.push(t('Focal length is stored but does not drive orthographic framing.', 'البعد البؤري محفوظ لكنه لا يتحكم في التأطير المتعامد.'));
  if (c.depthOfField) warnings.push(t(
    `Depth of field, aperture f/${n(c.apertureF)} and focus distance ${n(c.focusDistanceM)} m are metadata only; optical blur is not simulated in Phase 1.`,
    `عمق المجال وفتحة العدسة f/${n(c.apertureF)} ومسافة التركيز ${n(c.focusDistanceM)} متر بيانات وصفية فقط؛ الضبابية البصرية غير محاكاة في المرحلة الأولى.`));
  if (constraints.length) warnings.push(t('Preservation constraints are instructions, not an external compliance guarantee.', 'قيود الحفاظ على العناصر تعليمات وليست ضمانًا لالتزام المولّد الخارجي.'));
  return {
    text: promptFor(scene, clauses, constraints),
    warnings,
    trace: {
      version: CAMERA_BRIDGE_VERSION, engine: scene.output.engine, projection: c.projection,
      azimuthDeg: d.azimuthDeg, elevationDeg: d.elevationDeg, distanceM: d.distanceM,
      focalLengthMm: c.focalLengthMm, horizontalFovDeg: d.horizontalFovDeg, verticalFovDeg: d.verticalFovDeg,
      aspectRatio: c.aspectRatio, rollDeg: c.rollDeg, apertureF: c.apertureF,
      focusDistanceM: c.focusDistanceM, depthOfField: c.depthOfField, constraints,
    },
  };
}
