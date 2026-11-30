'use strict';

const $ = id => document.getElementById(id);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (start, end, amount) => start + (end - start) * amount;
const format = (value, digits = 1) => value.toLocaleString('es-ES', { maximumFractionDigits: digits });
const defaults = {
  probe: 'linear', gain: 50, depth: 4, focus: 2, frequency: 10, range: 60,
  color: false, dopplerGain: 48, prf: 3, wall: 90, invert: false,
  boxX: 4.65, boxZ: 1.65, boxW: 2.44, boxH: 1.64, labels: false,
  ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => ['tgc' + index, 0]))
};
const state = { ...defaults };
const controls = new Map();
const screen = $('screen');
const ctx = screen.getContext('2d');
const area = { x: 16, y: 12, w: 565, h: 389 };
const maxDepth = 6;
const centerX = 3.2;
const widthPerDepth = 6.4 / defaults.depth;
const viewWidth = () => state.depth * widthPerDepth;
const viewLeft = () => centerX - viewWidth() / 2;
let frozen = false;
let comparing = false;
let frame = 0;
let pulseTime = 0;
let lastTime = null;
let dirty = true;

function addControls(container, definitions, style = 'linear') {
  const panel = $(container);
  panel.classList.add(style + '-grid');
  for (const [index, [key, caption, min, max, step, unit]] of definitions.entries()) {
    const control = document.createElement('label');
    control.className = 'control ' + style;
    const heading = document.createElement('span');
    heading.className = 'control-caption';
    const name = document.createElement('span');
    name.textContent = style === 'fader' ? String(index + 1) : caption;
    if (style === 'fader') name.title = caption;
    name.id = key + '-label';
    const output = document.createElement('output');
    output.htmlFor = key;
    output.setAttribute('aria-live', 'off');
    const input = document.createElement('input');
    Object.assign(input, { id: key, type: 'range', min, max, step, value: state[key] });
    if (style === 'fader') {
      input.setAttribute('aria-label', 'TGC · ' + caption);
      input.setAttribute('aria-orientation', 'vertical');
    } else {
      input.setAttribute('aria-labelledby', name.id);
    }
    input.addEventListener('input', () => {
      state[key] = Number(input.value);
      sync();
      requestDraw();
    });
    let dial = null;
    if (style === 'rotary') {
      dial = document.createElement('span');
      dial.className = 'dial';
      const grip = document.createElement('span');
      grip.className = 'dial-grip';
      grip.setAttribute('aria-hidden', 'true');
      dial.append(input, grip);
      bindDial(input, grip);
      heading.append(name, output);
      control.append(dial, heading);
    } else if (style === 'fader') {
      control.append(input, name, output);
    } else {
      heading.append(name, output);
      control.append(heading, input);
    }
    panel.append(control);
    controls.set(key, { input, output, unit, dial });
  }
}

function bindDial(input, grip) {
  let drag = null;

  grip.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || input.disabled) return;
    event.preventDefault();
    input.focus({ preventScroll: true });
    grip.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      value: input.valueAsNumber
    };
  });

  grip.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId || input.disabled) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const distance = event.clientX - drag.x + drag.y - event.clientY;
    const previous = input.valueAsNumber;
    input.valueAsNumber = clamp(drag.value + distance * (max - min) / 160, min, max);
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'));
  });

  grip.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) drag = null;
  });
}

addControls('b-controls', [
  ['gain', 'Ganancia general', 0, 100, 1, '%'],
  ['depth', 'Profundidad', 2, maxDepth, .1, 'cm'],
  ['focus', 'Foco', .2, 6, .1, 'cm'],
  ['frequency', 'Frecuencia', 5, 17, 1, 'MHz'],
  ['range', 'Rango dinámico', 30, 90, 1, 'dB']
], 'rotary');
addControls('tgc-controls', Array.from({ length: 6 }, (_, index) => [
  'tgc' + index, ['Superficie', 'Banda 2', 'Banda 3', 'Banda 4', 'Banda 5', 'Fondo'][index], -18, 18, 1, 'dB'
]), 'fader');
addControls('d-controls', [
  ['dopplerGain', 'Ganancia Doppler', 0, 100, 1, '%'],
  ['prf', 'Escala PRF', .4, 4, .1, 'kHz'],
  ['wall', 'Filtro de pared', 0, 800, 10, 'Hz']
], 'rotary');
addControls('box-controls', [
  ['boxX', 'Centro lateral', .2, 6.2, .01, 'cm'],
  ['boxZ', 'Centro en profundidad', .2, 6, .01, 'cm'],
  ['boxW', 'Anchura', .4, 6.4, .02, 'cm'],
  ['boxH', 'Altura', .4, 6, .02, 'cm']
]);

function sync() {
  const convex = state.probe === 'convex';
  $('depth').min = convex ? 4 : 2;
  $('depth').max = convex ? 16 : 6;
  $('frequency').min = convex ? 2 : 5;
  $('frequency').max = convex ? 6 : 17;
  $('probe-name').textContent = convex ? 'Sonda convexa' : 'Sonda lineal';
  for (const id of ['linear', 'convex']) {
    $(id).disabled = frozen;
    $(id).setAttribute('aria-pressed', String(state.probe === id));
  }
  state.focus = Math.min(state.focus, state.depth);
  const boxLimit = 2 * centerX;
  state.boxW = Math.min(state.boxW, boxLimit);
  state.boxH = Math.min(state.boxH, state.depth);
  state.boxX = clamp(state.boxX, state.boxW / 2, boxLimit - state.boxW / 2);
  state.boxZ = clamp(state.boxZ, state.boxH / 2, state.depth - state.boxH / 2);
  $('focus').max = state.depth;
  $('boxX').min = state.boxW / 2;
  $('boxX').max = Number((boxLimit - state.boxW / 2).toFixed(2));
  $('boxZ').min = state.boxH / 2;
  $('boxZ').max = Number((state.depth - state.boxH / 2).toFixed(2));
  $('boxH').max = state.depth;
  for (const [key, { input, output, unit, dial }] of controls) {
    input.value = state[key];
    output.value = format(state[key], 2) + ' ' + unit;
    input.setAttribute('aria-valuetext', output.value);
    input.disabled = frozen;
    if (dial) {
      const fraction = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min));
      dial.style.setProperty('--angle', mix(-135, 135, fraction) + 'deg');
    }
  }
  $('doppler-panel').hidden = !state.color;
  $('b-mode').setAttribute('aria-pressed', String(!state.color));
  $('b-mode').disabled = frozen;
  $('trackball').disabled = frozen || !state.color;
  $('screen').closest('.monitor').classList.toggle('paused', frozen);
  $('legend').classList.toggle('inverted', state.invert);
  $('status').textContent = frozen ? 'Congelado' : 'En directo';
  $('freeze').textContent = frozen ? 'Reanudar' : 'Congelar';
  $('compare').textContent = comparing ? 'Cerrar comparación' : 'Comparar';
  $('labels').textContent = state.labels ? 'Ocultar anatomía' : 'Ver anatomía';
  for (const [id, active] of Object.entries({ color: state.color, invert: state.invert, labels: state.labels, freeze: frozen, compare: comparing })) {
    $(id).setAttribute('aria-pressed', String(active));
  }
  for (const id of ['color', 'invert', 'labels']) $(id).disabled = frozen;
  screen.dataset.drag = String(state.color && !frozen);
}

const vessel = { x: 4.65, z: 1.66, rx: .49, rz: .29 };
const nerve = { x: 2.72, z: 2.17, rx: .49, rz: .22 };
const fascicles = [
  [-.33, -.03, .071], [-.19, -.08, .069], [-.05, -.10, .061], [.08, -.095, .059],
  [.22, -.065, .069], [.34, -.012, .064], [-.25, .055, .061], [-.11, .047, .076],
  [.04, .056, .073], [.19, .066, .068], [.28, .025, .049], [-.03, .139, .051]
];

function hash(x, y) {
  let bits = Math.imul(x + 15733, 374761393) ^ Math.imul(y + 491, 668265263);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967295;
}

function texture(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = x - xi;
  const v = y - yi;
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}

function echo(x, z) {
  const skin = .13 + .033 * Math.sin(x * 1.9) + .019 * Math.cos(x * 3);
  const fascia = .65 + .11 * Math.sin(x * .95 + .4) + .07 * Math.cos(x * 1.9);
  const deepFascia = 3.04 + .23 * Math.cos(x * .98 + .8) + .12 * Math.sin(x * 2.1);
  const fine = texture(x * 108, z * 148);
  const coarse = texture(x * 42, z * 85);
  const grain = (fine * .62 + coarse * .38 - .5) * 2;
  if (z < skin) return 2 + fine * 5;
  let amplitude = 0;
  if (z < skin + .077) {
    amplitude = 163 + grain * 81;
  } else if (z < fascia) {
    const septum = Math.pow(.5 + .5 * Math.sin(z * 51 + 3 * Math.sin(x * 2.5) + x * 3.7), 12);
    amplitude = 49 + grain * 58 + septum * (57 + coarse * 44);
  } else {
    const striation = Math.pow(.5 + .5 * Math.sin(z * 49 + x * 10 + 3.4 * Math.sin(x * 1.8 + z)), 14);
    const bundling = texture(x * 8 + z * 6, z * 19);
    amplitude = 47 + grain * 66 + bundling * 26 + striation * (30 + bundling * 57);
    if (z > deepFascia) amplitude = amplitude * .75 + texture(x * 20, z * 10) * 16;
  }
  amplitude += 126 * Math.exp(-Math.pow((z - fascia) / .025, 2));
  amplitude += 86 * Math.exp(-Math.pow((z - deepFascia) / .036, 2));
  amplitude += 23 * Math.exp(-Math.pow((x - vessel.x) / .28, 4)) *
    clamp((z - vessel.z - vessel.rz) / .2, 0, 1) * Math.exp(-Math.max(0, z - 2) * 1.15);
  const vn = Math.hypot((x - vessel.x) / vessel.rx, (z - vessel.z) / vessel.rz);
  if (vn < .96) return 4 + fine * 9;
  amplitude += (38 + 68 * Math.abs(z - vessel.z) / vessel.rz) * Math.exp(-Math.pow((vn - 1) / .083, 2));
  const nx = x - nerve.x;
  const nz = z - nerve.z - .09 * nx;
  const nn = Math.hypot(nx / nerve.rx, nz / nerve.rz);
  if (nn < 1.14) {
    let nerveEcho = 108 + 48 * grain + 72 * Math.exp(-Math.pow((nn - .97) / .075, 2));
    for (const [fx, fz, radius] of fascicles) {
      const distance = Math.hypot(nx - fx, (nz - fz) * 1.4) / radius;
      if (distance < .95) nerveEcho = mix(25 + 18 * fine, nerveEcho, clamp((distance - .70) / .25, 0, 1));
    }
    amplitude = mix(nerveEcho, amplitude, clamp((nn - 1.02) / .12, 0, 1));
  }
  return clamp(amplitude, 0, 255);
}

function makeField(depth, fieldWidth, fieldHeight) {
  const width = depth * widthPerDepth;
  const left = centerX - width / 2;
  const field = new Uint8Array(fieldWidth * fieldHeight);
  for (let row = 0; row < fieldHeight; row++) {
    for (let col = 0; col < fieldWidth; col++) {
      field[row * fieldWidth + col] = echo(left + col * width / (fieldWidth - 1), row * depth / (fieldHeight - 1));
    }
  }
  return { field, fieldWidth, fieldHeight, width, left, depth };
}

const fields = { linear: makeField(maxDepth, 1153, 720) };
const scanLayer = document.createElement('canvas');
scanLayer.width = area.w;
scanLayer.height = area.h;
const scanCtx = scanLayer.getContext('2d');

function sector() {
  const path = new Path2D();
  const x = area.x + area.w / 2;
  const y = area.y - 36;
  const angle = Math.PI * .225;
  path.arc(x, y, area.h + 36, Math.PI / 2 - angle, Math.PI / 2 + angle);
  path.arc(x, y, 50, Math.PI / 2 + angle, Math.PI / 2 - angle, true);
  path.closePath();
  return path;
}

const bImage = ctx.createImageData(area.w, area.h);
function buildBMode() {
  const convex = state.probe === 'convex';
  if (convex && !fields.convex) fields.convex = makeField(16, 1025, 641);
  const { field, fieldWidth, fieldHeight, width: sceneWidth, left: sceneLeft, depth: fieldDepth } = fields[state.probe];
  const pixels = bImage.data;
  const contrast = 60 / state.range;
  const frequency = convex ? (state.frequency - 2) / 12 : (state.frequency - 5) / 12;
  const gain = (state.gain - 50) / 50;
  const left = viewLeft();
  const width = viewWidth();
  const columns = Array.from({ length: area.w }, (_, x) => {
    const sampleX = left + x / (area.w - 1) * width;
    return Math.round((sampleX - sceneLeft) / sceneWidth * (fieldWidth - 1));
  });

  for (let y = 0; y < area.h; y++) {
    const fraction = y / (area.h - 1);
    const z = fraction * state.depth;
    const fieldY = Math.round(z * (fieldHeight - 1) / fieldDepth);
    const row = fieldY * fieldWidth;
    const band = clamp(fraction * 6 - .5, 0, 5);
    const low = Math.floor(band);
    const tgc = mix(state['tgc' + low], state['tgc' + Math.min(low + 1, 5)], band - low);

    // High frequencies resolve superficial echoes well, but lose fine contrast as the signal attenuates.
    const deep = clamp((z - .75) / 3.75, 0, 1);
    const penetrationLoss = frequency * deep * deep * (3 - 2 * deep);
    const axialBlur = Math.round(1 + 3 * (1 - frequency) + 6 * penetrationLoss);
    const axialWeight = .30 * (1 - frequency) + .64 * penetrationLoss;
    const upperRow = Math.max(0, fieldY - axialBlur) * fieldWidth;
    const lowerRow = Math.min(fieldHeight - 1, fieldY + axialBlur) * fieldWidth;
    const focusLoss = Math.abs(z - state.focus);
    const lateralBlur = Math.round(1 + 2.4 * focusLoss + 3 * (1 - frequency) + 5 * penetrationLoss);
    const halfBlur = Math.ceil(lateralBlur / 2);
    const lateralWeight = clamp(.09 + .13 * focusLoss + .25 * (1 - frequency) + .33 * penetrationLoss, .08, .73);
    const attenuation = (1.25 + frequency * 4.65) * z;
    const deepClutter = Math.max(0, gain) * deep;

    for (let x = 0; x < area.w; x++) {
      const col = columns[x];
      const lateral = (
        field[row + Math.max(0, col - lateralBlur)] + field[row + Math.min(fieldWidth - 1, col + lateralBlur)] +
        field[row + Math.max(0, col - halfBlur)] + field[row + Math.min(fieldWidth - 1, col + halfBlur)]
      ) / 4;
      const axial = (field[upperRow + col] + field[lowerRow + col]) / 2;
      const signal = mix(mix(field[row + col], lateral, lateralWeight), axial, axialWeight);
      const resolved = mix(signal, 52, penetrationLoss * .53);
      const amplified = resolved * (1 + gain * .46) + gain * 22;
      const clutter = 65 + 40 * hash(col, fieldY);
      const display = mix(amplified, clutter, deepClutter * .64);
      const gray = clamp((display - 57 - attenuation + tgc * 2.35) * contrast + 57, 0, 255);
      const offset = (y * area.w + x) * 4;
      pixels[offset] = gray;
      pixels[offset + 1] = gray;
      pixels[offset + 2] = gray;
      pixels[offset + 3] = 255;
    }
  }
}

const px = x => area.x + (x - viewLeft()) / viewWidth() * area.w;
const py = z => area.y + z / state.depth * area.h;
function box() {
  return {
    x: px(state.boxX - state.boxW / 2),
    y: py(state.boxZ - state.boxH / 2),
    w: state.boxW / viewWidth() * area.w,
    h: state.boxH / state.depth * area.h
  };
}

function drawDoppler() {
  const rect = box();
  const phase = pulseTime % .94 / .94;
  const pulse = Math.exp(-Math.pow((phase - .23) / .115, 2));
  const peak = .43 + .77 * pulse;
  const bloom = Math.max(0, state.dopplerGain - 72) * .009;
  const cx = px(vessel.x);
  const cy = py(vessel.z);
  const rx = vessel.rx / viewWidth() * area.w;
  const ry = vessel.rz / state.depth * area.h;
  const nyquist = state.prf / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  const tile = 3;
  for (let y = Math.floor(Math.max(rect.y, cy - ry * (1 + bloom))); y < Math.min(rect.y + rect.h, cy + ry * (1 + bloom)); y += tile) {
    for (let x = Math.floor(Math.max(rect.x, cx - rx * (1 + bloom))); x < Math.min(rect.x + rect.w, cx + rx * (1 + bloom)); x += tile) {
      const r = Math.hypot((x + tile / 2 - cx) / rx, (y + tile / 2 - cy) / ry);
      if (r > 1 + bloom || state.dopplerGain < 5) continue;
      const grain = texture(x * .22 - pulseTime * 15, y * .21);
      const sampledRadius = r / (1 + bloom);
      const shift = peak * Math.max(.11, 1 - sampledRadius * sampledRadius) * (.8 + grain * .4);
      if (shift * 1000 < state.wall || (1 - Math.min(r, 1)) * .45 + grain * .48 + state.dopplerGain * .006 < .46) continue;
      const wrapped = shift - state.prf * Math.floor((shift + nyquist) / state.prf);
      const level = Math.abs(wrapped) / nyquist;
      const warm = (wrapped >= 0) !== state.invert;
      const lightness = 39 + 21 * level;
      ctx.fillStyle = `hsla(${warm ? 2 + 41 * level : 227 - 31 * level}, 94%, ${lightness}%, ${clamp(.24 + state.dopplerGain * .007 - Math.max(0, r - 1), 0, .94)})`;
      ctx.fillRect(x, y, tile, tile);
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#9bdeeb';
  ctx.setLineDash([5, 3]);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

function drawAnnotations() {
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#d2e0e7';
  ctx.strokeStyle = '#d2e0e7';
  const right = area.x + area.w;
  for (let cm = 0; cm <= state.depth; cm += .5) {
    const y = py(cm);
    const major = Number.isInteger(cm);
    ctx.beginPath();
    ctx.moveTo(right + 4, y);
    ctx.lineTo(right + (major ? 14 : 9), y);
    ctx.stroke();
    if (major) ctx.fillText(String(cm), right + 19, y + 5);
  }
  ctx.fillText('cm', right + 18, 417);
  ctx.fillStyle = '#9bdeeb';
  ctx.beginPath();
  ctx.moveTo(right - 2, py(state.focus));
  ctx.lineTo(right - 14, py(state.focus) - 6);
  ctx.lineTo(right - 14, py(state.focus) + 6);
  ctx.fill();
  if (!state.labels) return;
  for (const [label, x, z, left] of [
    ['Músculo', 1.2, 1.42, true], ['Vaso', vessel.x, vessel.z, false], ['Nervio', nerve.x, nerve.z, true]
  ]) {
    if (z > state.depth - .10 || x < viewLeft() || x > viewLeft() + viewWidth()) continue;
    const startX = px(x);
    const startY = py(z);
    const endY = startY - 19;
    const endX = startX + (left ? -34 : 34);
    const width = ctx.measureText(label).width + 12;
    const labelX = clamp(left ? endX - width : endX, area.x, right - width);
    ctx.fillStyle = '#101c25';
    ctx.fillRect(labelX, endY - 13, width, 22);
    ctx.strokeStyle = '#9bdeeb';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.fillStyle = '#ebf8fd';
    ctx.fillText(label, labelX + 6, endY + 3);
  }
}

function settingsText() {
  const settings = `${$('probe-name').textContent} · B · Ganancia ${state.gain} % · Profundidad ${format(state.depth)} cm · Foco ${format(state.focus)} cm · ${state.frequency} MHz · ${state.range} dB`;
  return state.color ? settings + ` · Color · PRF ${format(state.prf)} kHz` : settings;
}

// Original circular Praxis mark, drawn into each ultrasound frame and its captures.
const praxisMark = new Path2D('M1560 508.886L1549.17 508.886L1549.17 505.857C1549.17 502.467 1548.15 499.648 1546.11 497.4C1544.11 495.152 1541.41 494.029 1538.02 494.029C1534.63 494.029 1531.92 495.152 1529.89 497.4C1527.88 499.648 1526.88 502.467 1526.88 505.857L1526.88 509L1516 509L1516 505.171C1516 501.705 1516.78 498.238 1518.34 494.771C1519.91 491.343 1522.06 488.676 1524.8 486.771C1521.94 485.019 1519.76 482.619 1518.26 479.571C1516.75 476.524 1516 472.962 1516 468.886L1516 465L1526.88 465L1526.88 468.2C1526.88 471.59 1527.88 474.39 1529.89 476.6C1531.92 478.848 1534.63 479.971 1538.02 479.971C1541.41 479.971 1544.11 478.848 1546.11 476.6C1548.15 474.39 1549.17 471.59 1549.17 468.2L1549.17 465L1560 465L1560 468.886C1560 472.352 1559.22 475.8 1557.66 479.229C1556.12 482.657 1553.99 485.324 1551.24 487.229C1554.1 488.981 1556.27 491.381 1557.74 494.429C1559.25 497.514 1560 501.095 1560 505.171L1560 508.886Z');
function drawPraxisMark() {
  const size = 25;
  ctx.save();
  ctx.translate(area.x + 7, area.y + 7);
  ctx.scale(size / 67, size / 67);
  ctx.translate(-1504, -454);
  ctx.beginPath();
  ctx.arc(1537.5, 487.5, 33.5, 0, Math.PI * 2);
  ctx.fillStyle = '#F86E41';
  ctx.fill();
  ctx.fillStyle = '#16232B';
  ctx.fill(praxisMark);
  ctx.restore();
}

function draw() {
  if (dirty) {
    buildBMode();
    scanCtx.putImageData(bImage, 0, 0);
  }
  ctx.fillStyle = '#080c10';
  ctx.fillRect(0, 0, screen.width, screen.height);
  ctx.save();
  if (state.probe === 'convex') ctx.clip(sector());
  ctx.drawImage(scanLayer, area.x, area.y);
  if (state.color) drawDoppler();
  ctx.restore();
  drawAnnotations();
  drawPraxisMark();
  if (dirty) $('readout').textContent = settingsText();
  dirty = false;
}

function tick(timestamp) {
  frame = 0;
  if (!frozen) {
    if (lastTime !== null) pulseTime += Math.min(timestamp - lastTime, 50) / 1000;
    lastTime = timestamp;
  }
  draw();
  if (state.color && !frozen) frame = requestAnimationFrame(tick);
  else lastTime = null;
}

function requestDraw() {
  dirty = true;
  if (!frame) frame = requestAnimationFrame(tick);
}

function toggleSetting(key) {
  state[key] = !state[key];
  sync();
  requestDraw();
}

for (const probe of ['linear', 'convex']) {
  $(probe).addEventListener('click', () => {
    if (state.probe === probe || frozen) return;
    const convex = probe === 'convex';
    Object.assign(state, { probe, depth: convex ? 10 : defaults.depth,
      focus: convex ? 5 : defaults.focus, frequency: convex ? 4 : defaults.frequency });
    sync();
    requestDraw();
  });
}

$('b-mode').addEventListener('click', () => {
  if (state.color) toggleSetting('color');
});
for (const key of ['color', 'invert', 'labels']) $(key).addEventListener('click', () => toggleSetting(key));
$('freeze').addEventListener('click', () => {
  frozen = !frozen;
  if (frozen && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
    draw();
  }
  lastTime = null;
  sync();
  if (!frozen) requestDraw();
});

$('compare').addEventListener('click', () => {
  comparing = !comparing;
  if (comparing) {
    if (dirty) draw();
    $('capture').getContext('2d').drawImage(screen, 0, 0);
    const tgc = Array.from({ length: 6 }, (_, index) => state['tgc' + index]).join(' / ');
    const doppler = state.color
      ? ` · Ganancia color ${state.dopplerGain} % · Filtro ${state.wall} Hz · Mapa ${state.invert ? 'invertido' : 'normal'}`
      : '';
    $('capture-settings').textContent = settingsText() + ` · TGC ${tgc} dB` + doppler;
  }
  $('reference').hidden = !comparing;
  document.querySelector('.view').classList.toggle('comparing', comparing);
  sync();
});

$('reset').addEventListener('click', () => {
  Object.assign(state, defaults);
  frozen = false;
  comparing = false;
  $('reference').hidden = true;
  document.querySelector('.view').classList.remove('comparing');
  pulseTime = 0;
  lastTime = null;
  sync();
  requestDraw();
});

let drag = null;
function screenPoint(event) {
  const rect = screen.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * screen.width / rect.width,
    y: (event.clientY - rect.top) * screen.height / rect.height
  };
}

screen.addEventListener('pointerdown', event => {
  if (!state.color || frozen || drag || event.button !== 0) return;
  const p = screenPoint(event);
  const rect = box();
  if (p.x < area.x || p.x > area.x + area.w || p.y < area.y || p.y > area.y + area.h) return;
  if (p.x < rect.x || p.x > rect.x + rect.w || p.y < rect.y || p.y > rect.y + rect.h) return;
  drag = { id: event.pointerId, point: p, x: state.boxX, z: state.boxZ };
  screen.setPointerCapture(event.pointerId);
});

screen.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId || frozen) return;
  const p = screenPoint(event);
  state.boxX = drag.x + (p.x - drag.point.x) / area.w * viewWidth();
  state.boxZ = drag.z + (p.y - drag.point.y) / area.h * state.depth;
  sync();
  requestDraw();
});

screen.addEventListener('lostpointercapture', event => {
  if (drag?.id === event.pointerId) drag = null;
});

const ball = $('trackball');
let ballDrag;
function moveBox(dx, dz) {
  state.boxX += dx;
  state.boxZ += dz;
  sync();
  requestDraw();
}
ball.addEventListener('pointerdown', event => {
  if (event.button !== 0 || ballDrag || ball.disabled) return;
  ball.setPointerCapture(event.pointerId);
  ballDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
ball.addEventListener('pointermove', event => {
  if (ballDrag?.id !== event.pointerId || ball.disabled) return;
  moveBox((event.clientX - ballDrag.x) * .018, (event.clientY - ballDrag.y) * .018);
  ballDrag.x = event.clientX;
  ballDrag.y = event.clientY;
});
ball.addEventListener('lostpointercapture', () => { ballDrag = null; });
ball.addEventListener('keydown', event => {
  const offset = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[event.key];
  if (!offset) return;
  event.preventDefault();
  moveBox(...offset);
});

sync();
requestDraw();
