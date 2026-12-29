import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultScene, type SceneDocument } from '../engine/scene/model';
import { compileCameraBridge } from '../engine/scene/bridge';

function sample(): SceneDocument {
  const doc = createDefaultScene();
  doc.subject.description = 'Perfume bottle';
  doc.camera.position = [0, 0.9, 5];
  doc.camera.target = [0, 0.9, 0];
  return doc;
}

test('scene camera bridge validates blank and invalid input', () => {
  assert.equal(compileCameraBridge(createDefaultScene()).text, '');
  const doc = sample();
  doc.camera.position = doc.camera.target;
  assert.equal(compileCameraBridge(doc).text, '');
  assert.match(compileCameraBridge(doc).warnings[0], /Invalid scene/);
});

test('camera bridge deterministic and uses actual geometric data, not canned legacy options', () => {
  const a = sample();
  const first = compileCameraBridge(a);
  assert.deepEqual(first, compileCameraBridge(structuredClone(a)));
  assert.match(first.text, /front-facing view/);
  assert.match(first.text, /distance 5 m/);
  assert.match(first.text, /50 mm focal length/);
  assert.match(first.text, /horizontal field of view 39\.6[0-9]?°/);
  assert.match(first.text, /roll \(0°\)/);
  a.camera.focalLengthMm = 24;
  const zoom = compileCameraBridge(a);
  assert.match(zoom.text, /24 mm focal length/);
  assert.match(zoom.text, /distance 5 m/);
  assert.notEqual(zoom.trace?.horizontalFovDeg, first.trace?.horizontalFovDeg);
  a.camera.position = [0, .9, 10];
  const dolly = compileCameraBridge(a);
  assert.match(dolly.text, /distance 10 m/);
  assert.equal(dolly.trace?.horizontalFovDeg, zoom.trace?.horizontalFovDeg);
  assert.match(dolly.text, /framing, not viewpoint perspective/);
});

test('orthographic framing excludes focal length and FOV, roll remains explicit', () => {
  const doc = sample();
  doc.camera.projection = 'orthographic';
  doc.camera.rollDeg = -15;
  doc.camera.orthoHeightM = 4;
  doc.camera.aspectRatio = '1:1';
  const r = compileCameraBridge(doc);
  assert.match(r.text, /orthographic projection/);
  assert.match(r.text, /view height 4 m, view width 4 m/);
  assert.doesNotMatch(r.text, /50 mm focal length|field of view/);
  assert.match(r.text, /roll -15°/);
  assert.equal(r.trace?.horizontalFovDeg, null);
  assert.match(r.warnings.join(' '), /does not drive orthographic/);
  doc.camera.focalLengthMm = 85;
  assert.equal(compileCameraBridge(doc).text, r.text);
});

test('all existing adapters preserve user constraints and only Midjourney emits aspect flag', () => {
  const doc = sample();
  doc.camera.aspectRatio = '9:16';
  doc.constraints = ['Preserve original color', 'Preserve shape', 'Preserve original color'];
  for (const engine of ['chatgpt','gemini','grok','midjourney','flux'] as const) {
    doc.output.engine = engine;
    const result = compileCameraBridge(doc);
    assert.match(result.text, /9:16/);
    assert.equal(result.text.match(/Preserve original color/g)?.length, 1);
    assert.match(result.text, /Preserve shape/);
    if (engine === 'midjourney') assert.match(result.text, / --ar 9:16$/);
    else assert.doesNotMatch(result.text, /--\w+/);
  }
});

test('Arabic camera clauses and localized adapter framing preserve original user text', () => {
  const doc = sample();
  doc.output.language = 'ar';
  doc.subject.description = 'زجاجة عطر';
  doc.constraints = ['حافظ على اللون الأصلي'];
  doc.camera.position = [5, 2, 0];
  for (const engine of ['chatgpt','gemini','grok','midjourney','flux'] as const) {
    doc.output.engine = engine;
    const r = compileCameraBridge(doc);
    assert.match(r.text, /زجاجة عطر/);
    assert.match(r.text, /منظر جانبي/);
    assert.match(r.text, /سمت الكاميرا 90°/);
    assert.match(r.text, /بعد بؤري 50 مم/);
    assert.match(r.text, /حافظ على اللون الأصلي/);
    assert.doesNotMatch(r.text, /Create an image|Generate an image|Composition aspect ratio/);
    if (engine === 'midjourney') assert.match(r.text, / --ar 3:2$/);
    else assert.match(r.text, /نسبة أبعاد الصورة: 3:2/);
  }
});

test('depth-of-field controls are metadata, not falsely simulated instructions', () => {
  const doc = sample();
  doc.camera.depthOfField = true;
  doc.camera.apertureF = 1.8;
  doc.camera.focusDistanceM = 3;
  const r = compileCameraBridge(doc);
  assert.doesNotMatch(r.text, /f\/1.8|depth of field/);
  assert.match(r.warnings.join(' '), /metadata only/);
  assert.equal(r.trace?.apertureF, 1.8);
  assert.equal(r.trace?.focusDistanceM, 3);
});
