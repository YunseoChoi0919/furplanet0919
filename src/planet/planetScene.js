// 시작 화면: 털 행성 둘레를 강아지와 고양이가 걷는다
// images/dog.svg, images/cat.svg 를 불러와 부위별로 움직인다 (동작 값은 atc_sorok 기준)
const { sin, cos, PI } = Math;
const NS = 'http://www.w3.org/2000/svg';
const R = 128; // 행성 반지름 (장면 크기 400x400 기준)
const deg = r => r * 180 / PI;
const NEON_COLOR = '#EDE8DC';  // p5의 color(332, 58, 91)
const NEON_BLURS = [5, 3, 5]; // 넓은 빛 → 중간 빛 → 선명한 테두리
const NEON_OPACITY = 0.3; // 빛의 투명도 (0 = 안 보임, 1 = 진하게)

// 행성을 두른 가는 타원 (rx: 가로 반지름, ry: 세로 반지름, tilt: 기울기)
const RING = { rx: 188, ry: 52, tilt: -16, color: '#EDE8DC', width: 1, opacity: 0.55 };

const PETS = [
  {
    src: 'images/dog.svg',
    footX: 195, footY: 73, size: 1 / 145, start: 0,
    orbit: 0.24,     // 행성을 도는 속도 (라디안/초)
    stepSpeed: 2,  // 다리를 움직이는 속도
    rig: rigDog,
  },
  {
    src: 'images/cat.svg',
    footX: 167, footY: 87, size: 1 / 125, start: PI,
    orbit: 0.18,
    stepSpeed: 1.5,
    rig: rigCat,
  },
];

// ── SVG 경로를 절대좌표로 바꾸기 (몸통에 붙은 다리·꼬리를 움직이기 위해) ──
function parsePath(d) {
  const tokens = d.match(/[a-z]|-?(?:\d*\.\d+|\d+)/gi);
  const out = [];
  let i = 0, cmd, x = 0, y = 0, start = [0, 0], ctrl = null;
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
    const c = cmd.toLowerCase(), rel = cmd === c;
    const num = () => Number(tokens[i++]);
    const pt = () => [num() + (rel ? x : 0), num() + (rel ? y : 0)];
    if (c === 'z') { out.push(['Z', []]); [x, y] = start; ctrl = null; continue; }
    let type = 'L', pts;
    if (c === 'm') { type = 'M'; pts = [pt()]; start = pts[0]; cmd = rel ? 'l' : 'L'; }
    else if (c === 'l') pts = [pt()];
    else if (c === 'h') pts = [[num() + (rel ? x : 0), y]];
    else if (c === 'v') pts = [[x, num() + (rel ? y : 0)]];
    else if (c === 'c') { type = 'C'; pts = [pt(), pt(), pt()]; }
    else if (c === 's') { type = 'C'; const first = ctrl ? [2 * x - ctrl[0], 2 * y - ctrl[1]] : [x, y]; pts = [first, pt(), pt()]; }
    else throw new Error(`지원하지 않는 경로 명령: ${cmd}`);
    ctrl = type === 'C' ? pts[1] : null;
    [x, y] = pts[pts.length - 1];
    out.push([type, pts]);
  }
  return out;
}

// 영역(test)에 든 점만 축(px, py)을 중심으로 돌리는 함수를 만든다
function bender(path) {
  const segs = parsePath(path.getAttribute('d'));
  return joints => path.setAttribute('d', segs.map(([type, pts]) => type + pts.map(([x, y]) => {
    const j = joints.find(j => j.test(x, y));
    if (!j) return `${x},${y}`;
    const dx = x - j.px, dy = y - j.py, c = cos(j.a), s = sin(j.a);
    return `${j.px + dx * c - dy * s},${j.py + dx * s + dy * c}`;
  }).join(' ')).join(''));
}

// 원래 transform 뒤에 회전을 덧붙이는 함수를 만든다
function turner(el) {
  const base = el.getAttribute('transform') || '';
  return (...rots) => el.setAttribute('transform',
    base + rots.map(([a, x, y]) => ` rotate(${deg(a)} ${x} ${y})`).join(''));
}

// ── 부위 연결: 순서는 SVG 파일 안의 도형 순서 ──
function rigDog(parts) {
  const [backEar, frontLeg, backLeg, head, frontEar] = parts.map(turner);
  const body = bender(parts[5]);
  return t => {
    const swing = sin(t) * 0.3, h = sin(t) * 0.15, flap = sin(t * 2) * 0.18;
    backEar([h, 215, 33], [flap, 218, 20]);
    head([h, 215, 33]);
    frontEar([h, 215, 33], [-flap, 222, 21]);
    frontLeg([-swing, 213.5, 42.5]);
    backLeg([swing, 171.6, 43.1]);
    body([
      { a: swing, px: 216.5, py: 47.8, test: (x, y) => y > 60 && x > 200 },
      { a: -swing, px: 172.2, py: 51.3, test: (x, y) => y > 60 && x < 190 },
      { a: sin(t * 2) * 0.39 - 0.1, px: 162.8, py: 34, test: (x, y) => x < 156 && y < 35 },
    ]);
  };
}

function rigCat(parts) {
  const [farFront, farBack, backEar, head, , nearBack, nearFront] = parts.map(turner);
  const body = bender(parts[4]);
  return t => {
    const swing = sin(t) * 0.4, h = sin(t) * 0.1;
    farFront([-swing, 183.44, 87.09]);
    farBack([swing, 151.46, 87.09]);
    nearBack([-swing, 150.04, 87.09]);
    nearFront([swing, 184.85, 87.09]);
    backEar([h, 190, 48]);
    head([h, 187, 50]);
    body([{ a: sin(t * 1.5) * 0.3, px: 143.9, py: 52.7, test: (x, y) => x < 143.7 && y < 56 }]);
  };
}

const make = (tag, attrs) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

// p5 네온 코드처럼 흐림이 다른 그림자를 두 번씩 겹친다
function neonFilter() {
  const filter = make('filter', { id: 'neon', x: '-100%', y: '-150%', width: '300%', height: '400%' });
  const merge = make('feMerge', {});
  NEON_BLURS.forEach((blur, i) => {
    filter.append(make('feDropShadow', {
      in: 'SourceGraphic', dx: 0, dy: 0, stdDeviation: blur, 'flood-color': NEON_COLOR, 'flood-opacity': NEON_OPACITY, result: `glow${i}`,
    }));
    merge.append(make('feMergeNode', { in: `glow${i}` }), make('feMergeNode', { in: `glow${i}` }));
  });
  merge.append(make('feMergeNode', { in: 'SourceGraphic' }));
  filter.append(merge);
  return filter;
}

function ringHalf(sweep) {
  const { rx, ry, tilt, color, width, opacity } = RING;
  return make('path', {
    d: `M ${-rx} 0 A ${rx} ${ry} 0 0 ${sweep ? 0 : 1} ${rx} 0`,
    transform: `rotate(${tilt})`,
    fill: 'none', stroke: color, 'stroke-width': width, 'stroke-opacity': opacity,
  });
}

async function loadPet(pet) {
  const text = await (await fetch(pet.src)).text();
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  // 두 파일의 클래스 이름이 같아 섞이므로, 색을 도형에 직접 넣는다
  for (const [, cls, color] of doc.querySelector('style').textContent.matchAll(/\.([\w-]+)\s*\{\s*fill:\s*([^;]+);/g)) {
    doc.querySelectorAll(`.${cls}`).forEach(el => { el.setAttribute('fill', color); el.removeAttribute('class'); });
  }
  const group = make('g', {});
  const parts = [...doc.querySelectorAll('path, polygon')].map(el => group.appendChild(document.importNode(el, true)));
  return { ...pet, group, step: pet.rig(parts) };
}

// 반환값: 화면을 벗어날 때 부르는 정리 함수
export function initPlanet(holder) {
  let frame, stopped = false;

  Promise.all(PETS.map(loadPet)).then(pets => {
    if (stopped) return;
    const scene = make('svg', { viewBox: '-200 -200 400 400', width: '100%', height: '100%' });
    const d = R * 2.24; // 이미지의 투명 여백만큼 키움
    // 궤도 타원: 위쪽 절반은 행성 뒤, 아래쪽 절반은 행성 앞에 그려 감싸는 느낌을 준다
    scene.append(ringHalf(0), make('image', { href: 'images/fur-ball.png', x: -d / 2, y: -d / 2, width: d, height: d }), ringHalf(1), ...pets.map(p => p.group));
    // 강아지·고양이 네온 빛
    scene.prepend(neonFilter());
    for (const p of pets) p.group.setAttribute('filter', 'url(#neon)');
    holder.append(scene);

    const begin = performance.now();
    const tick = now => {
      const time = (now - begin) / 1000;
      for (const p of pets) {
        p.step(time * p.stepSpeed);
        p.group.setAttribute('transform',
          `rotate(${deg(p.start + time * p.orbit)}) translate(0 ${-R * 0.96}) scale(${R * p.size}) translate(${-p.footX} ${-p.footY})`);
      }
      frame = requestAnimationFrame(tick);
    };
    tick(begin);
  });

  return () => { stopped = true; cancelAnimationFrame(frame); };
}
