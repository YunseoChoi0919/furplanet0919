// 털뭉치 쓰다듬기 (p5.js)
// 마우스나 손가락으로 문지르면 털이 눕는다. R키를 누르면 원래대로
//
// fur.html          : 갤러리에서 행성을 누르면 나오는 화면
// fur.html?preview  : 만들기 화면의 미리보기 (iframe)
// fur.html?thumb    : 갤러리 그림 그리는 용 (iframe)

// 가닥 수
const MAX_DENSITY = 1.5;   // 밀도 슬라이더 최대값. 그만큼 미리 만들어두고 골라서 그림
const SURFACE_COUNT = 11000 * MAX_DENSITY;   // 겉털
const UNDER_COUNT = 11550 * MAX_DENSITY;     // 속털
const TOTAL = SURFACE_COUNT + UNDER_COUNT;
const SEGMENTS = 12;       // 한 가닥을 12마디로
const STRIDE = SEGMENTS + 1;
const SHADE_LEVELS = 4;    // 가닥 밝기 4단계
const CLUMP_SIZE = 60;     // 뭉치 크기

// 색 [R, G, B]
const SKIN_RGB = [209, 184, 184];
const FUR_ROOT = [208, 190, 160];    // 기본 크림색: 뿌리, 끝
const FUR_TIP = [253, 247, 233];
const CHECK_ROOT = [182, 152, 110];  // 기본 베이지 무늬
const CHECK_TIP = [236, 214, 178];
const FUR_SHADE_MIN = 0.86;          // 1에 가까울수록 밝기가 고름
const UNDERCOAT_DARKEN = 0.85;       // 속털은 살짝 어둡게

const P = {
  area: 0.4,         // 털 영역 반지름 (화면 짧은 변 대비 비율)
  skinFade: 0.1,     // 피부색 테두리가 배경으로 번지는 폭

  // 속털
  uLen: 23.75,       // 길이
  uWidth: 0.3,       // 굵기
  uAlpha: 0.88,      // 진하기
  uWave: 1.2,        // 꼬불 크기
  uCycles: 0.25,     // 꼬불 횟수
  uCurl: 0.45,       // 한쪽으로 휘는 정도
  uJitter: 0.18,     // 가닥별 방향 흐트러짐

  // 겉털
  sLen: 32.5,
  sWidth: 0.8,
  sAlpha: 0.64,
  sWave: 0.6,        // 뭉치 굴곡
  sCycles: 0.8,      // 굴곡 횟수
  sBend: 0.25,       // 뭉치별 휨
  sJitter: 0.126,

  // 움직임
  wind: 0.01,        // 바람 세기
  windSpeed: 0.001,
  flow: 0.0004,      // 결이 저절로 흐르는 속도

  // 쓰다듬기
  brushR: 90,        // 붓 크기
  brushS: 0.25,      // 붓 세기
  recover: 0.999,    // 1에 가까울수록 자국이 오래 남음
  wheelGain: 0.5,    // 두 손가락 스크롤 감도

  // 무늬
  checkStrength: 0.75, // 무늬 진하기 (0이면 무늬 없음)
  patScale: 1.2,       // SVG 무늬 크기
  checkSize: 200,      // SVG가 없을 때 바둑판 한 칸 크기
  checkWarp: 10        // 무늬 경계 흐트러짐
};

// 반지름 156px를 기준으로 길이, 굵기, 붓 크기를 같이 늘리고 줄임
const REF_RADIUS = 156;
const furScale = () => furRadius / REF_RADIUS;

// 컴퓨터에서 너무 커지지 않게, 폭은 480px까지
const FRAME_WIDTH = 480;
const frameWidth = () => Math.min(windowWidth, FRAME_WIDTH);
const fitRadius = () => Math.min(Math.min(width, height) * P.area, THUMB ? Infinity : REF_RADIUS);

// 가닥마다의 정보. 앞쪽 SURFACE_COUNT개가 겉털, 나머지가 속털
const rootX = new Float32Array(TOTAL), rootY = new Float32Array(TOTAL);
const lens = new Float32Array(TOTAL);
const angleJitter = new Float32Array(TOTAL);
const curlK = new Float32Array(TOTAL), curlPhase = new Float32Array(TOTAL);
const clumpId = new Uint32Array(TOTAL);
const shadeIdx = new Uint8Array(TOTAL);
const dirX = new Float32Array(TOTAL), dirY = new Float32Array(TOTAL);   // 쓰다듬은 방향
const brushW = new Float32Array(TOTAL);                                 // 쓰다듬은 정도 0~1
const ptsX = new Float32Array(TOTAL * STRIDE), ptsY = new Float32Array(TOTAL * STRIDE);

let furRadius = 0;
let clumps = [];
// 같은 색 가닥끼리 모아서 한 번에 그림. 번호 = 색 번호 * SHADE_LEVELS + 밝기
let surfaceBuckets = [], underBuckets = [];

const PAT_W = 512, PAT_H = 384;
// 저장값에 있는 것들
let photoPattern = null;   // { size, labels, palette }  없으면 기본 무늬
const COLOR_SLOTS = 5;     // 색은 최대 5개
let furShape = { length: 1, curl: 1, density: 1, width: 1 };
let grainTurn = 0;         // 결 전체를 돌리는 각도

const active = new Uint8Array(TOTAL);   // 지금 밀도에서 그릴 가닥
let patMask = null;                     // fur_pattern.svg로 만든 기본 무늬

// 저장값 적용. 남이 저장한 것도 읽으니까 이상한 값은 걸러냄
const SHAPE_LIMITS = { length: [0.4, 1.4], curl: [0, 3], density: [0.3, MAX_DENSITY], width: [0.5, 2] };

function isColor(c) {
  return Array.isArray(c) && c.length === 3 && c.every(Number.isFinite);
}

function applySettings(pattern, shape, seed) {
  if (Number.isFinite(seed)) {
    noiseSeed(seed);
    grainTurn = ((seed * 0.6180339887) % 1) * TWO_PI;
  }

  for (const [key, [low, high]] of Object.entries(SHAPE_LIMITS)) {
    const value = Number(shape?.[key] ?? 1);
    furShape[key] = Number.isFinite(value) ? constrain(value, low, high) : 1;
  }

  photoPattern = null;
  if (!pattern) return;
  const { size, labels, palette } = pattern;
  if (!Number.isInteger(size) || size <= 0 || size > 128 || labels?.length !== size * size) return;
  if (!Array.isArray(palette) || palette.length < 1 || palette.length > COLOR_SLOTS) return;
  if (!palette.every(p => isColor(p?.root) && isColor(p?.tip))) return;

  const clean = Uint8Array.from(labels, v => constrain(Number(v) || 0, 0, palette.length - 1));
  photoPattern = { size, palette, labels: clean };
}

let flowT = 0;
let wheelDX = 0, wheelDY = 0;

const THUMB = new URLSearchParams(location.search).has('thumb');
const THUMB_SIZE = 400;
const PREVIEW = new URLSearchParams(location.search).has('preview');

function setup() {
  pixelDensity(1);
  if (THUMB) return setupThumb();
  if (PREVIEW) { randomSeed(1); noiseSeed(1); }   // 갤러리 그림이랑 똑같이 나오게
  const cnv = createCanvas(frameWidth(), windowHeight);
  cnv.style('display', 'block');
  cnv.style('position', 'relative');   // 배경보다 위에
  cnv.style('margin', '0 auto');
  cnv.style('touch-action', 'none');   // 문지를 때 화면이 스크롤되지 않게
  if (!PREVIEW) { loadSaved(); setupLang(); }
  createFur();
  loadPatternSvg();
  if (PREVIEW) setupPreview();
}

// 한/영 버튼 (src/i18n.js랑 같은 값을 씀)
function setupLang() {
  const button = document.querySelector('.lang');
  const apply = () => {
    const en = localStorage.getItem('furLang') === 'en';
    const set = (selector, ko, english) => { document.querySelector(selector).textContent = en ? english : ko; };
    document.documentElement.lang = en ? 'en' : 'ko';
    set('.topbar .make', '털뭉치 행성 만들기', 'New Planet');
    set('.home', '처음으로', 'Home');
    set('.lang', 'EN', '한');
    set('.fur-hint', '털뭉치를 쓰다듬을 수 있어요.', 'You can pet this fur planet.');
    const date = document.querySelector('.fur-date');
    if (date.dataset.day) date.textContent = (en ? 'Created ' : '생성일 ') + date.dataset.day;
  };
  button.addEventListener('click', () => {
    localStorage.setItem('furLang', localStorage.getItem('furLang') === 'en' ? 'ko' : 'en');
    apply();
  });
  apply();
}

// 갤러리에서 넘겨준 이름, 날짜, 설정값 읽기
function loadSaved() {
  const id = new URLSearchParams(location.search).get('id');
  document.querySelector('.fur-name').textContent = sessionStorage.getItem('furName:' + id) ?? '';
  if (sessionStorage.getItem('furMine:' + id)) {   // 내 것만 edit 버튼
    const link = document.querySelector('.moon');
    link.href = 'index.html#edit-' + Number(id);
    link.hidden = false;
  }
  const made = new Date(sessionStorage.getItem('furDate:' + id) || NaN);
  if (!isNaN(made)) {
    const month = String(made.getMonth() + 1).padStart(2, '0');
    const day = String(made.getDate()).padStart(2, '0');
    document.querySelector('.fur-date').dataset.day = `${made.getFullYear()}.${month}.${day}`;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem('furSettings:' + id));
    if (saved) applySettings(saved.pattern, saved.shape, saved.seed);
  } catch (e) {
    console.log('저장된 값을 읽지 못해 기본 털뭉치를 보여줍니다.');
  }
}

// 갤러리 그림: 설정값을 받으면 한 장 그려서 이미지로 돌려줌
function setupThumb() {
  noLoop();
  P.wind = 0;
  randomSeed(1); noiseSeed(1);
  createCanvas(THUMB_SIZE, THUMB_SIZE);
  createFur();
  loadPatternSvg().then(() => {
    addEventListener('message', e => {
      if (e.source !== parent || e.origin !== location.origin || e.data?.type !== 'fur-render') return;
      applySettings(e.data.pattern, e.data.shape, e.data.seed);
      assignPattern();
      redraw();
      parent.postMessage({ type: 'fur-thumb', id: e.data.id, url: drawingContext.canvas.toDataURL('image/png') }, location.origin);
    });
    parent.postMessage({ type: 'fur-ready' }, location.origin);
  });
}

function setupPreview() {
  // 미리보기에서는 털만 보이게
  for (const el of document.querySelectorAll('.topbar, .space, .home, .lang, .fur-title, .fur-hint')) el.remove();
  document.documentElement.style.background = document.body.style.background = 'transparent';
  addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin || e.data?.type !== 'fur-pattern') return;
    applySettings(e.data.pattern, e.data.shape, e.data.seed);
    assignPattern();
  });
  parent.postMessage({ type: 'fur-ready' }, location.origin);
}

function draw() {
  if (THUMB) {
    clear();
    flowT = 0;   // 안 하면 그릴 때마다 결이 조금씩 달라짐
    drawSkin();
    updateFur({ inside: false, px: 0, py: 0, mvx: 0, mvy: 0 });
    renderFurLayer(underBuckets, true);
    renderFurLayer(surfaceBuckets, false);
    return;
  }
  clear();   // 배경은 css에서
  drawSkin();
  const brush = getStroke();
  updateFur(brush);
  renderFurLayer(underBuckets, true);      // 속털 먼저
  renderFurLayer(surfaceBuckets, false);
}

// 안내 문구를 털뭉치 바로 밑에 (털이 길수록 더 아래로)
function placeHint() {
  const hint = document.querySelector('.fur-hint');
  if (hint) hint.style.top = `${height / 2 + furRadius * (1 + 0.25 * furShape.length) + 16}px`;
}

function createFur() {
  furRadius = fitRadius();
  placeHint();
  const R = furRadius, left = width / 2 - R, top = height / 2 - R;

  // 뭉치 중심은 격자 칸마다 하나씩, 위치를 살짝 흔들어서
  const cells = Math.ceil(2 * REF_RADIUS / CLUMP_SIZE);
  const cellSize = 2 * R / cells;
  clumps = [];
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      clumps.push({
        x: left + (gx + random(0.25, 0.75)) * cellSize,
        y: top + (gy + random(0.25, 0.75)) * cellSize,
        phase: random(TWO_PI),
        length: random(0.8, 1.2),
        bend: random(-1, 1),
        angle: 0
      });
    }
  }

  for (let i = 0; i < TOTAL; i++) {
    const under = i >= SURFACE_COUNT;
    const a = random(TWO_PI), r = sqrt(random()) * R;
    const x = rootX[i] = width / 2 + cos(a) * r;
    const y = rootY[i] = height / 2 + sin(a) * r;

    // 제일 가까운 뭉치 찾기
    let nearest = 0, best = Infinity;
    for (let id = 0; id < clumps.length; id++) {
      const d = (x - clumps[id].x) ** 2 + (y - clumps[id].y) ** 2;
      if (d < best) { best = d; nearest = id; }
    }
    clumpId[i] = nearest;
    lens[i] = under
      ? P.uLen * random(0.65, 1.25)
      : P.sLen * clumps[nearest].length * random(0.94, 1.06);
    angleJitter[i] = random(-1, 1) * (under ? P.uJitter : P.sJitter);
    curlK[i] = random(-1, 1);
    curlPhase[i] = random(TWO_PI);
    shadeIdx[i] = floor(random(SHADE_LEVELS));
  }
  assignPattern();
}

// 뿌리 위치를 보고 가닥마다 무슨 색인지 정함
function assignPattern() {
  surfaceBuckets = Array.from({ length: SHADE_LEVELS * COLOR_SLOTS }, () => []);
  underBuckets = Array.from({ length: SHADE_LEVELS * COLOR_SLOTS }, () => []);
  const S = furScale();
  const cell = P.checkSize * S, warp = P.checkWarp * S, noiseK = 0.008 / S;
  const span = 2 * furRadius * P.patScale;

  for (let i = 0; i < TOTAL; i++) {
    const x = rootX[i] - width / 2, y = rootY[i] - height / 2;
    // 무늬 경계가 너무 반듯하지 않게 살짝 흔듦
    const wx = x + (noise(x * noiseK + 50, y * noiseK) - 0.5) * 2 * warp;
    const wy = y + (noise(x * noiseK, y * noiseK + 90) - 0.5) * 2 * warp;
    let p;
    if (photoPattern) {
      const { size, labels } = photoPattern;
      const at = v => constrain(Math.floor((0.5 + v / (2 * furRadius)) * size), 0, size - 1);
      p = labels[at(wy) * size + at(wx)];
    } else if (patMask) {
      const ix = Math.floor((0.5 + wx / span) * PAT_W);
      const iy = Math.floor((0.5 + wy / span) * PAT_H);
      p = (ix >= 0 && ix < PAT_W && iy >= 0 && iy < PAT_H) ? patMask[iy * PAT_W + ix] : 0;
    } else {
      p = (Math.floor(wx / cell) + Math.floor(wy / cell)) & 1;
    }
    const layer = i >= SURFACE_COUNT ? underBuckets : surfaceBuckets;
    // 밀도만큼만 골라 그림. 0.618...을 곱하면 골고루 골라짐
    active[i] = (i * 0.6180339887) % 1 < furShape.density / MAX_DENSITY ? 1 : 0;
    if (active[i]) layer[p * SHADE_LEVELS + shadeIdx[i]].push(i);
  }
}

// 기본 무늬: svg에서 칠해진 부분만 가져옴
async function loadPatternSvg() {
  try {
    const res = await fetch('fur_pattern.svg');
    if (!res.ok) throw new Error(res.status);
    const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
    const paths = doc.querySelectorAll('path');
    if (paths.length === 0) throw new Error('path가 없음');
    const viewBox = doc.documentElement.getAttribute('viewBox') || '0 0 1024 768';
    const [vx, vy, vw, vh] = viewBox.trim().split(/[\s,]+/).map(Number);

    const cv = document.createElement('canvas');
    cv.width = PAT_W; cv.height = PAT_H;
    const c = cv.getContext('2d');
    c.scale(PAT_W / vw, PAT_H / vh);
    c.translate(-vx, -vy);
    for (const el of paths) c.fill(new Path2D(el.getAttribute('d')));

    const data = c.getImageData(0, 0, PAT_W, PAT_H).data;
    patMask = new Uint8Array(PAT_W * PAT_H).map((_, i) => (data[i * 4 + 3] > 127 ? 1 : 0));
    assignPattern();
  } catch (e) {
    console.log('fur_pattern.svg를 못 읽어서 바둑판무늬로 표시합니다.');
  }
}

// 붓 위치(px, py)랑 이번 프레임에 움직인 양(mvx, mvy)
function getStroke() {
  const inside = mouseX >= 0 && mouseX < width && mouseY >= 0 && mouseY < height;
  const brush = {
    inside,
    px: mouseX + wheelDX,
    py: mouseY + wheelDY,
    mvx: inside ? mouseX - pmouseX + wheelDX : 0,
    mvy: inside ? mouseY - pmouseY + wheelDY : 0
  };
  wheelDX = wheelDY = 0;
  return brush;
}

function mouseWheel(event) {
  if (PREVIEW) return true;   // 미리보기 위에서는 그냥 스크롤
  wheelDX -= event.deltaX * P.wheelGain;
  wheelDY -= event.deltaY * P.wheelGain;
  return false;
}

function keyPressed() {
  if (key === 'r' || key === 'R') { brushW.fill(0); dirX.fill(0); dirY.fill(0); }
}

// 가닥마다 마디 위치 계산
function updateFur({ inside, px, py, mvx, mvy }) {
  const S = furScale();
  const speed = Math.sqrt(mvx * mvx + mvy * mvy);
  const brushing = inside && speed > 0.3;
  const sx = px - mvx, sy = py - mvy;   // 붓이 출발한 곳
  const brushR = P.brushR * S;
  const segK = 1 / SEGMENTS;

  // 결 방향은 noise로 천천히 흐름
  flowT += P.flow;
  for (const g of clumps) g.angle = noise(g.x * 0.004 / S, g.y * 0.004 / S, flowT) * TWO_PI * 2 + grainTurn;

  const curl = furShape.curl;
  const cycles = 1 + Math.max(0, curl - 1) * 0.5;   // 곱슬이 세면 더 많이 꼬불

  for (let i = 0; i < TOTAL; i++) {
    if (!active[i]) continue;
    const x0 = rootX[i], y0 = rootY[i];
    const under = i >= SURFACE_COUNT;
    const guide = clumps[clumpId[i]];

    // 붓이 지나간 길에 가까운 털일수록 그 방향으로 눕힘
    if (brushing) {
      let t = ((x0 - sx) * mvx + (y0 - sy) * mvy) / (speed * speed);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = x0 - (sx + mvx * t), dy = y0 - (sy + mvy * t);
      const d2 = dx * dx + dy * dy;
      if (d2 < brushR * brushR) {
        const f = 1 - Math.sqrt(d2) / brushR;
        const amt = f * f * P.brushS;
        dirX[i] += (mvx / speed - dirX[i]) * amt;
        dirY[i] += (mvy / speed - dirY[i]) * amt;
        brushW[i] = Math.min(1, brushW[i] + amt);
      }
    }
    brushW[i] *= P.recover;

    // 원래 결 + 쓰다듬은 방향
    const w = brushW[i];
    const base = guide.angle + angleJitter[i];
    const angle = Math.atan2(
      Math.sin(base) * (1 - w) + dirY[i] * w,
      Math.cos(base) * (1 - w) + dirX[i] * w
    );
    const wind = Math.sin(frameCount * P.windSpeed + x0 * 0.05 / S) * P.wind;
    const segLen = lens[i] * furShape.length * segK * S;

    // 뿌리에서부터 한 마디씩
    let x = x0, y = y0, o = i * STRIDE;
    ptsX[o] = x; ptsY[o] = y;
    for (let s = 0; s < SEGMENTS; s++) {
      const u = (s + 0.5) * segK;
      const bend = under
        ? P.uCurl * curlK[i] * u * curl + P.uWave * curl * Math.sin(TWO_PI * P.uCycles * cycles * u + curlPhase[i])
        : P.sWave * curl * (Math.sin(TWO_PI * P.sCycles * cycles * u + guide.phase) - Math.sin(guide.phase))
          + P.sBend * guide.bend * u;
      const dir = angle + bend * (1 - 0.45 * w) + wind * u;
      x += Math.cos(dir) * segLen;
      y += Math.sin(dir) * segLen;
      o++;
      ptsX[o] = x; ptsY[o] = y;
    }
  }
}

// 검은색처럼 어두운 단색은 결이 안 보이고 분홍 피부가 튀어서 따로 손봄
const brightness = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const solidColor = () => (photoPattern?.palette.length === 1 ? photoPattern.palette[0] : null);
const DARK = 100;        // 이것보다 어두우면
const TIP_LIFT = 0.25;   // 털 끝에 흰색을 섞음

function skinColor() {
  const solid = solidColor();
  if (!solid) return SKIN_RGB;
  const shade = Math.min(1, brightness(solid.root) / brightness(FUR_ROOT));
  return SKIN_RGB.map((v, ch) => Math.round((v * shade + solid.root[ch]) / 2));
}

function tipColor(color) {
  if (!solidColor()) return color.tip;
  const lift = TIP_LIFT * Math.max(0, 1 - brightness(color.tip) / DARK);
  return color.tip.map(v => v + (255 - v) * lift);
}

function drawSkin() {
  const ctx = drawingContext, cx = width / 2, cy = height / 2;
  const rgb = skinColor().join(',');
  const inner = Math.max(0, Math.min(furRadius - 1, furRadius * (1 - P.skinFade)));
  const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, furRadius);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, furRadius, 0, TWO_PI);
  ctx.fill();
}

// 마디 하나의 색
function segmentColor(bucket, k, under) {
  const level = lerp(FUR_SHADE_MIN, 1, (bucket % SHADE_LEVELS) / (SHADE_LEVELS - 1));
  const bright = level * (under ? UNDERCOAT_DARKEN : 1);
  const photoColor = photoPattern?.palette[Math.floor(bucket / SHADE_LEVELS)];
  const photoTip = photoColor && tipColor(photoColor);
  const check = bucket >= SHADE_LEVELS ? P.checkStrength : 0;   // 기본 무늬의 베이지 칸

  return [0, 1, 2].map(ch => {
    const value = photoColor
      ? lerp(photoColor.root[ch], photoTip[ch], k)
      : lerp(lerp(FUR_ROOT[ch], FUR_TIP[ch], k), lerp(CHECK_ROOT[ch], CHECK_TIP[ch], k), check);
    return Math.floor(bright * value);
  });
}

function renderFurLayer(layer, under) {
  const ctx = drawingContext, S = furScale();
  ctx.lineCap = 'round';

  for (let s = 0; s < SEGMENTS; s++) {
    const k = s / SEGMENTS;   // 0이 뿌리, 1이 끝
    ctx.lineWidth = (under ? P.uWidth * (1 - k) + 0.18 : P.sWidth * (1 - k) + 0.3) * furShape.width * S;

    layer.forEach((strands, bucket) => {
      if (strands.length === 0) return;
      const [r, g, b] = segmentColor(bucket, k, under);
      ctx.strokeStyle = `rgba(${r},${g},${b},${under ? P.uAlpha : P.sAlpha})`;
      ctx.beginPath();
      for (const i of strands) {
        const o = i * STRIDE + s;
        ctx.moveTo(ptsX[o], ptsY[o]);
        ctx.lineTo(ptsX[o + 1], ptsY[o + 1]);
      }
      ctx.stroke();
    });
  }
}

// 창 크기가 바뀌면 털도 같은 비율로
function windowResized() {
  const oldW = width, oldH = height, oldR = furRadius;
  resizeCanvas(frameWidth(), windowHeight);
  furRadius = fitRadius();
  placeHint();
  const ratio = furRadius / oldR;
  for (let i = 0; i < TOTAL; i++) {
    rootX[i] = width / 2 + (rootX[i] - oldW / 2) * ratio;
    rootY[i] = height / 2 + (rootY[i] - oldH / 2) * ratio;
  }
  for (const g of clumps) {
    g.x = width / 2 + (g.x - oldW / 2) * ratio;
    g.y = height / 2 + (g.y - oldH / 2) * ratio;
  }
  assignPattern();
}
