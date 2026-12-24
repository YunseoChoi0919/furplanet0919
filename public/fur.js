// noprotect
// 털 쓰다듬기 (p5.js 웹 에디터용)
//
// 마우스·터치패드·터치스크린으로 털 위를 움직이면 쓰다듬어짐 (두 손가락 스크롤도 가능)
//   R 키: 쓰다듬은 자국 초기화
//   K 키: 동그란 커서 켜기/끄기
//
// 무늬: fur_pattern.svg를 에디터에 업로드하면 그 모양대로, 없으면 바둑판무늬로 나옴

// ── 털 구조 ──
const MAX_DENSITY = 1.5;         // 밀도를 올릴 수 있는 최대 배율 (이만큼 미리 만들어 두고 일부만 그림)
const SURFACE_COUNT = 11000 * MAX_DENSITY;     // 표면털 가닥 수
const UNDER_COUNT = 11550 * MAX_DENSITY;       // 바탕털 가닥 수
const TOTAL = SURFACE_COUNT + UNDER_COUNT;
const SEGMENTS = 12;             // 한 가닥의 마디 수
const STRIDE = SEGMENTS + 1;
const SHADE_LEVELS = 4;          // 가닥별 밝기 단계 수
const CLUMP_SIZE = 60;           // 털 뭉치 크기

// ── 색 [R, G, B] ──
const SKIN_RGB = [209, 184, 184];
const FUR_ROOT = [208, 190, 160];    // 크림색 털: 뿌리 → 끝
const FUR_TIP = [253, 247, 233];
const CHECK_ROOT = [182, 152, 110];  // 베이지 무늬 털: 뿌리 → 끝
const CHECK_TIP = [236, 214, 178];
const FUR_SHADE_MIN = 0.86;          // 가닥별 밝기 편차 (1에 가까울수록 균일)
const UNDERCOAT_DARKEN = 0.85;       // 바탕털을 살짝 어둡게 (깊이감)

// ── 조절값 ──
const P = {
  area: 0.4,         // 털 영역 반지름 (화면 짧은 변 대비 비율)
  skinFade: 0.1,     // 피부색 테두리가 배경으로 번지는 폭

  // 바탕털
  uLen: 23.75,       // 길이
  uWidth: 0.3,       // 굵기
  uAlpha: 0.88,      // 진하기
  uWave: 1.2,        // 꼬불 크기
  uCycles: 0.25,     // 꼬불 횟수
  uCurl: 0.45,       // 한쪽으로 휘는 정도
  uJitter: 0.18,     // 가닥별 방향 흐트러짐

  // 표면털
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

// 반지름 156px일 때를 배율 1로 삼아 길이·굵기·붓 등을 함께 키움 (어느 화면에서도 같은 모양)
const REF_RADIUS = 156;
const furScale = () => furRadius / REF_RADIUS;

// 컴퓨터에서도 휴대폰 크기로: 화면 폭은 앱과 같은 최대 480px, 털뭉치 반지름은 휴대폰 크기까지만
const FRAME_WIDTH = 480;
const frameWidth = () => Math.min(windowWidth, FRAME_WIDTH);
const fitRadius = () => Math.min(Math.min(width, height) * P.area, THUMB ? Infinity : REF_RADIUS);

// ── 데이터 ──
// 가닥 번호: 0 ~ SURFACE_COUNT-1 은 표면털, 그 뒤는 바탕털
const rootX = new Float32Array(TOTAL), rootY = new Float32Array(TOTAL);  // 뿌리 위치
const lens = new Float32Array(TOTAL);
const angleJitter = new Float32Array(TOTAL);
const curlK = new Float32Array(TOTAL), curlPhase = new Float32Array(TOTAL);
const clumpId = new Uint32Array(TOTAL);
const shadeIdx = new Uint8Array(TOTAL);
const dirX = new Float32Array(TOTAL), dirY = new Float32Array(TOTAL);    // 쓰다듬은 방향
const brushW = new Float32Array(TOTAL);                                  // 쓰다듬은 정도 (0~1)
const ptsX = new Float32Array(TOTAL * STRIDE), ptsY = new Float32Array(TOTAL * STRIDE);

// 웹 에디터는 오래 걸리는 for문을 무한 루프로 오해해서 멈춤.
// 그래서 털 전체를 도는 반복은 for 대신 forEach로 처리
const ALL_STRANDS = Uint32Array.from({ length: TOTAL }, (_, i) => i);
const ALL_SEGMENTS = Uint32Array.from({ length: SEGMENTS }, (_, i) => i);

let furRadius = 0;
let clumps = [];
// 같은 색끼리 묶어 한 번에 그림. 인덱스 = 무늬(0/1) * SHADE_LEVELS + 밝기
let surfaceBuckets = [], underBuckets = [];

const PAT_W = 512, PAT_H = 384;
// 사진에서 뽑은 무늬 { size, labels, palette } (src/pattern/colorPattern.js가 만듦). 없으면 기본 무늬
let photoPattern = null;
const COLOR_SLOTS = 5;           // 무늬에 쓸 수 있는 색의 수

// 만들기 화면에서 고른 털 모양 (기본값의 몇 배인지). 속털·겉털에 똑같이 적용
let furShape = { length: 1, curl: 1, density: 1, width: 1 };
const active = new Uint8Array(TOTAL);   // 지금 밀도에서 그리는 가닥은 1

let patMask = null;

let grainTurn = 0;               // 결 전체를 돌리는 각도

// 저장하거나 앱에서 보낸 값을 적용. 남이 저장한 값도 읽으므로 범위를 벗어나면 고쳐 씀
const SHAPE_LIMITS = { length: [0.4, 1.4], curl: [0, 3], density: [0.3, MAX_DENSITY], width: [0.5, 2] };
function applySettings(pattern, shape, seed) {
  // 결 번호: 결의 흐름(noise)과 전체 방향을 털뭉치마다 다르게. 털의 모양·위치는 그대로
  if (Number.isFinite(seed)) {
    noiseSeed(seed);
    grainTurn = ((seed * 0.6180339887) % 1) * TWO_PI;
  }
  for (const [key, [low, high]] of Object.entries(SHAPE_LIMITS)) {
    const value = Number(shape?.[key] ?? 1);
    furShape[key] = Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : 1;
  }
  const { size, labels, palette } = pattern ?? {};
  const rgb = c => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite);
  const valid = Number.isInteger(size) && size > 0 && size <= 128 && labels?.length === size * size
    && Array.isArray(palette) && palette.length >= 1 && palette.length <= COLOR_SLOTS
    && palette.every(p => rgb(p?.root) && rgb(p?.tip));
  photoPattern = valid
    ? { size, palette, labels: Uint8Array.from(labels, v => Math.min(palette.length - 1, Math.max(0, Number(v) || 0))) }
    : null;
}              // SVG에서 만든 무늬 마스크 (1 = 칠해진 영역)

let flowT = 0;
let wheelDX = 0, wheelDY = 0;
let showCursor = true;

// fur.html?thumb : 갤러리 카드용 정지 그림 (바람·쓰다듬기 없음, 투명 배경)
const THUMB = new URLSearchParams(location.search).has('thumb');
const THUMB_SIZE = 400;
// fur.html?preview : 만들기 화면에 끼워 넣는 모드 (쓰다듬기 가능, 투명 배경, 메뉴 없음)
const PREVIEW = new URLSearchParams(location.search).has('preview');

function setup() {
  pixelDensity(1);
  if (THUMB) return setupThumb();
  if (PREVIEW) { randomSeed(1); noiseSeed(1); } // 갤러리 그림과 같은 모양
  const cnv = createCanvas(frameWidth(), windowHeight);
  cnv.style('display', 'block');
  cnv.style('position', 'relative');  // 배경 위에
  cnv.style('margin', '0 auto');
  cnv.style('touch-action', 'none');  // 터치로 쓰다듬을 때 페이지가 스크롤되지 않게
  if (!PREVIEW) { loadSaved(); setupLang(); }
  createFur();
  loadPatternSvg();
  if (PREVIEW) setupPreview();
}

// 언어 전환: 앱(src/i18n.js)과 같은 저장값을 씀
function setupLang() {
  const button = document.querySelector('.lang');
  const apply = () => {
    const en = localStorage.getItem('furLang') === 'en';
    const set = (selector, ko, english) => { document.querySelector(selector).textContent = en ? english : ko; };
    document.documentElement.lang = en ? 'en' : 'ko';
    set('.topbar .make', '털뭉치 행성 만들기', 'New Planet');
    set('.home', '처음으로', 'Home');
    set('.lang', 'EN', '한');
    const date = document.querySelector('.fur-date');
    if (date.dataset.day) date.textContent = (en ? 'Created ' : '생성일 ') + date.dataset.day;
  };
  button.addEventListener('click', () => {
    localStorage.setItem('furLang', localStorage.getItem('furLang') === 'en' ? 'ko' : 'en');
    apply();
  });
  apply();
}

// fur.html?id=번호 : 갤러리에서 누를 때 넘겨둔 저장값
function loadSaved() {
  const id = new URLSearchParams(location.search).get('id');
  document.querySelector('.fur-name').textContent = sessionStorage.getItem('furName:' + id) ?? '';
  if (sessionStorage.getItem('furMine:' + id)) {   // 내 털뭉치에만 수정 버튼
    const link = document.querySelector('.moon');
    link.href = 'index.html#edit-' + Number(id);
    link.hidden = false;
  }
  const made = new Date(sessionStorage.getItem('furDate:' + id) || NaN);   // 만든 날: 2026.12.25
  if (!isNaN(made)) document.querySelector('.fur-date').dataset.day = [made.getFullYear(), made.getMonth() + 1, made.getDate()].map(n => String(n).padStart(2, '0')).join('.');
  try {
    const saved = JSON.parse(sessionStorage.getItem('furSettings:' + id));
    if (saved) applySettings(saved.pattern, saved.shape, saved.seed);
  } catch (e) {
    console.log('저장된 값을 읽지 못해 기본 털뭉치를 보여줍니다.');
  }
}

// 갤러리용: 앱이 저장값을 보낼 때마다 한 장씩 그려 이미지로 돌려줌
function setupThumb() {
  noLoop();
  P.wind = 0;
  randomSeed(1); noiseSeed(1); // 그릴 때마다 같은 모양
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
  document.querySelector('.topbar').remove();
  document.querySelector('.space').remove();
  document.querySelector('.home').remove();
  document.querySelector('.lang').remove();
  document.querySelector('.fur-title').remove();
  document.documentElement.style.background = document.body.style.background = 'transparent';
  // 앱에서 사진 무늬를 보내면 바로 입힘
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
    flowT = 0; // 몇 번을 다시 그려도 털 결이 같게
    drawSkin();
    updateFur({ inside: false, px: 0, py: 0, mvx: 0, mvy: 0 });
    renderFurLayer(underBuckets, true);
    renderFurLayer(surfaceBuckets, false);
    return;
  }
  clear(); // 배경은 페이지(css/fur.css)가 그림
  drawSkin();
  const brush = getStroke();
  updateFur(brush);
  renderFurLayer(underBuckets, true);      // 바탕털 먼저
  renderFurLayer(surfaceBuckets, false);   // 표면털 나중에
  if (showCursor && brush.inside) drawCursor(brush.px, brush.py);
}

// ── 털 만들기 ──
function createFur() {
  furRadius = fitRadius();
  const R = furRadius, left = width / 2 - R, top = height / 2 - R;

  // 뭉치 중심점: 격자마다 하나씩, 조금씩 어긋나게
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

  ALL_STRANDS.forEach((i) => {
    const under = i >= SURFACE_COUNT;
    const a = random(TWO_PI), r = sqrt(random()) * R;
    const x = rootX[i] = width / 2 + cos(a) * r;
    const y = rootY[i] = height / 2 + sin(a) * r;

    // 가장 가까운 뭉치에 소속시킴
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
  });
  assignPattern();
}

// ── 무늬 ──
// 뿌리 위치가 무늬 안인지 밖인지에 따라 가닥을 색깔별로 나눔
function assignPattern() {
  surfaceBuckets = Array.from({ length: SHADE_LEVELS * COLOR_SLOTS }, () => []);
  underBuckets = Array.from({ length: SHADE_LEVELS * COLOR_SLOTS }, () => []);
  const S = furScale();
  const cell = P.checkSize * S, warp = P.checkWarp * S, noiseK = 0.008 / S;
  const span = 2 * furRadius * P.patScale;

  ALL_STRANDS.forEach((i) => {
    const x = rootX[i] - width / 2, y = rootY[i] - height / 2;
    // 경계가 칼같지 않게 noise로 살짝 일그러뜨림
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
    active[i] = (i * 0.6180339887) % 1 < furShape.density / MAX_DENSITY ? 1 : 0;  // 고르게 골라냄
    if (active[i]) layer[p * SHADE_LEVELS + shadeIdx[i]].push(i);
  });
}

// SVG에서 칠해진 영역만 마스크로 만듦 (색은 무시)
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

// ── 입력 ──
// 이번 프레임의 붓 위치(px, py)와 이동량(mvx, mvy)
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
  if (PREVIEW) return true; // 만들기 화면에서는 휠로 페이지를 스크롤
  wheelDX -= event.deltaX * P.wheelGain;
  wheelDY -= event.deltaY * P.wheelGain;
  return false; // 페이지 스크롤 방지
}

function keyPressed() {
  if (key === 'r' || key === 'R') { brushW.fill(0); dirX.fill(0); dirY.fill(0); }
  if (key === 'k' || key === 'K') showCursor = !showCursor;
}

// ── 털 움직임 계산 ──
function updateFur({ inside, px, py, mvx, mvy }) {
  const S = furScale();
  const speed = Math.sqrt(mvx * mvx + mvy * mvy);
  const brushing = inside && speed > 0.3;
  const sx = px - mvx, sy = py - mvy;   // 붓이 지나간 선분의 시작점
  const brushR = P.brushR * S;
  const segK = 1 / SEGMENTS;

  // 뭉치마다 기본 결 방향이 천천히 바뀜
  flowT += P.flow;
  for (const g of clumps) g.angle = noise(g.x * 0.004 / S, g.y * 0.004 / S, flowT) * TWO_PI * 2 + grainTurn;

  const curl = furShape.curl, cycles = 1 + Math.max(0, curl - 1) * 0.5;  // 많이 곱슬하면 굴곡 횟수도 늘림

  ALL_STRANDS.forEach((i) => {
    if (!active[i]) return;
    const x0 = rootX[i], y0 = rootY[i];
    const under = i >= SURFACE_COUNT;
    const guide = clumps[clumpId[i]];

    // 붓이 지나간 선분과 가까운 털일수록 붓 방향으로 눕힘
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

    // 원래 결 방향과 쓰다듬은 방향을 섞음
    const w = brushW[i];
    const base = guide.angle + angleJitter[i];
    const angle = Math.atan2(
      Math.sin(base) * (1 - w) + dirY[i] * w,
      Math.cos(base) * (1 - w) + dirX[i] * w
    );
    const wind = Math.sin(frameCount * P.windSpeed + x0 * 0.05 / S) * P.wind;
    const segLen = lens[i] * furShape.length * segK * S;

    // 뿌리부터 마디를 하나씩 이어 붙임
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
  });

}

// ── 그리기 ──
// 단색 털만: 어두운 색이면 피부도 어둡게, 털 끝은 살짝 밝게 (결이 보이게). 얼룩이 있으면 그대로 둠
const brightness = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const solidColor = () => (photoPattern?.palette.length === 1 ? photoPattern.palette[0] : null);
const DARK = 100;          // 털 끝 밝기가 이보다 낮으면 어두운 색
const TIP_LIFT = 0.25;     // 검정에 가까울 때 털 끝에 섞는 흰색의 비율

function skinColor() {
  const solid = solidColor();
  if (!solid) return SKIN_RGB;
  const shade = Math.min(1, brightness(solid.root) / brightness(FUR_ROOT));
  return SKIN_RGB.map((v, ch) => Math.round((v * shade + solid.root[ch]) / 2));  // 어둡게 한 살색과 뿌리색의 중간
}

function tipColor(color) {
  if (!solidColor()) return color.tip;
  const lift = TIP_LIFT * Math.max(0, 1 - brightness(color.tip) / DARK);  // 어두울수록 많이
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

function renderFurLayer(layer, under) {
  const ctx = drawingContext, S = furScale();
  ctx.lineCap = 'round';
  ALL_SEGMENTS.forEach((s) => {
    const k = s / SEGMENTS;   // 0 = 뿌리, 1 = 끝
    ctx.lineWidth = (under ? P.uWidth * (1 - k) + 0.18 : P.sWidth * (1 - k) + 0.3) * furShape.width * S;
    layer.forEach((strands, b) => {
      if (strands.length === 0) return;
      const alt = b >= SHADE_LEVELS ? P.checkStrength : 0;   // 무늬 칸이면 베이지 쪽으로
      const level = lerp(FUR_SHADE_MIN, 1, (b % SHADE_LEVELS) / (SHADE_LEVELS - 1));
      const bright = level * (under ? UNDERCOAT_DARKEN : 1);
      const photoColor = photoPattern?.palette[Math.floor(b / SHADE_LEVELS)];
      const photoTip = photoColor && tipColor(photoColor);
      const furColor = (ch) => Math.floor(bright * (photoColor ? lerp(photoColor.root[ch], photoTip[ch], k) : lerp(
        lerp(FUR_ROOT[ch], FUR_TIP[ch], k),
        lerp(CHECK_ROOT[ch], CHECK_TIP[ch], k),
        alt
      )));
      ctx.strokeStyle = `rgba(${furColor(0)},${furColor(1)},${furColor(2)},${under ? P.uAlpha : P.sAlpha})`;
      ctx.beginPath();
      strands.forEach((i) => {
        const o = i * STRIDE + s;
        ctx.moveTo(ptsX[o], ptsY[o]);
        ctx.lineTo(ptsX[o + 1], ptsY[o + 1]);
      });
      ctx.stroke();
    });
  });
}

function drawCursor(x, y) {
  noFill();
  stroke(255, 120);
  strokeWeight(1);
  // circle(x, y, P.brushR * furScale() * 2);
}

// ── 창 크기가 바뀌면 털도 비율대로 늘이거나 줄임 ──
function windowResized() {
  const oldW = width, oldH = height, oldR = furRadius;
  resizeCanvas(frameWidth(), windowHeight);
  furRadius = fitRadius();
  const ratio = furRadius / oldR;
  ALL_STRANDS.forEach((i) => {
    rootX[i] = width / 2 + (rootX[i] - oldW / 2) * ratio;
    rootY[i] = height / 2 + (rootY[i] - oldH / 2) * ratio;
  });
  for (const g of clumps) {
    g.x = width / 2 + (g.x - oldW / 2) * ratio;
    g.y = height / 2 + (g.y - oldH / 2) * ratio;
  }
  assignPattern();
}