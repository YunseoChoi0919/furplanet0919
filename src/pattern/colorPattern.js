// 사진에서 색과 얼룩을 뽑는 계산만 담당 (화면과 무관)
// 순서: 흐리게 하기 → Lab 색으로 바꾸기 → k-means로 대표색 찾기 → 얼룩 지도 정리

export const N = 128;           // 분석할 사진의 가로·세로 픽셀 수
export const MAX_COLORS = 5;

const MERGE_DISTANCE = 10;      // 이보다 비슷한 색은 하나로 합침
const LIGHT_WEIGHT = 0.5;       // 밝기 차이를 절반만 반영 (그림자 대책)

const PIXELS = Array.from({ length: N * N }, (_, i) => i);   // 모든 픽셀 번호
const INSIDE = PIXELS.filter(i => {                          // 원 안의 픽셀 번호
  const x = (i % N) - N / 2, y = Math.floor(i / N) - N / 2;
  return x * x + y * y < (N / 2) * (N / 2);
});

// 사진을 N×N 캔버스에 꽉 차게 그림. view = { x, y, zoom } 이동값은 범위를 넘지 않게 고쳐 줌
export function drawPhoto(canvas, photo, view) {
  const scale = (N / Math.min(photo.width, photo.height)) * view.zoom;
  const w = photo.width * scale, h = photo.height * scale;
  const limit = (v, max) => Math.max(-max, Math.min(max, v));
  view.x = limit(view.x, (w - N) / 2);
  view.y = limit(view.y, (h - N) / 2);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, N, N);
  ctx.drawImage(photo, (N - w) / 2 + view.x, (N - h) / 2 + view.y, w, h);
}

// 작게 줄였다가 다시 키우면 털 가닥은 뭉개지고 큰 얼룩만 남음
function blurredPixels(canvas, detail) {
  const resize = (source, size) => {
    const out = document.createElement('canvas');
    out.width = out.height = size;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, size, size);
    return out;
  };
  return resize(resize(canvas, detail), N).getContext('2d').getImageData(0, 0, N, N).data;
}

// RGB → Lab. 사람 눈에 비슷한 색일수록 숫자도 가까워짐
function toLab(r, g, b) {
  const [R, G, B] = [r, g, b].map(v => {
    v /= 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  });
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505);
  const Y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const Z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [(116 * Y - 16) * LIGHT_WEIGHT, 500 * (X - Y), 200 * (Y - Z)];
}

// 두 색이 얼마나 다른지 (Lab 공간의 거리)
const colorGap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// 가장 가까운 대표색의 번호
function nearest(color, centers) {
  let best = 0, bestDist = Infinity;
  centers.forEach((center, k) => {
    const d = colorGap(color, center);
    if (d < bestDist) { bestDist = d; best = k; }
  });
  return best;
}

// k-means: 배정하기 → 평균으로 옮기기를 10번 반복
function findCenters(labs, count) {
  // 시작점: 이미 고른 색들과 가장 다른 색을 하나씩 추가
  const centers = [labs[INSIDE[0]]];
  while (centers.length < count) {
    let far = INSIDE[0], farDist = -1;
    for (const i of INSIDE) {
      const d = colorGap(labs[i], centers[nearest(labs[i], centers)]);
      if (d > farDist) { farDist = d; far = i; }
    }
    centers.push(labs[far]);
  }

  for (let round = 0; round < 10; round++) {
    const sums = centers.map(() => [0, 0, 0, 0]);   // L합, a합, b합, 개수
    for (const i of INSIDE) {
      const s = sums[nearest(labs[i], centers)];
      s[0] += labs[i][0]; s[1] += labs[i][1]; s[2] += labs[i][2]; s[3]++;
    }
    sums.forEach((s, k) => {
      if (s[3] > 0) centers[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
  }
  return centers;
}

// 주변 5×5칸에서 가장 많은 번호로 바꿔 잡티를 없앰 (다수결)
function cleanLabels(old) {
  return PIXELS.map(i => {
    const x = i % N, y = Math.floor(i / N);
    const votes = new Array(MAX_COLORS).fill(0);
    for (let yy = Math.max(0, y - 2); yy <= Math.min(N - 1, y + 2); yy++) {
      for (let xx = Math.max(0, x - 2); xx <= Math.min(N - 1, x + 2); xx++) votes[old[yy * N + xx]]++;
    }
    return votes.indexOf(Math.max(...votes));
  });
}

// 어두운 순서로 줄 세운 색에서 from~to 구간의 평균
function averageOf(colors, from, to) {
  const start = Math.floor(colors.length * from);
  const part = colors.slice(start, Math.max(start + 1, Math.ceil(colors.length * to)));
  return [0, 1, 2].map(ch => Math.round(part.reduce((sum, c) => sum + c[ch], 0) / part.length));
}

// 사진 캔버스 → { size, labels(픽셀마다 색 번호), palette(색마다 뿌리색·끝색) }
export function extractPattern(canvas, count, detail) {
  const px = blurredPixels(canvas, detail);
  const labs = PIXELS.map(i => toLab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]));

  const centers = [];   // 너무 비슷한 대표색은 버림
  for (const c of findCenters(labs, count)) {
    if (centers.every(o => colorGap(o, c) > MERGE_DISTANCE)) centers.push(c);
  }

  let labels = PIXELS.map(i => nearest(labs[i], centers));
  for (let round = 0; round < 3; round++) labels = cleanLabels(labels);

  // 원 안에 실제로 남은 색만 0번부터 다시 번호를 매김
  const used = [...new Set(INSIDE.map(i => labels[i]))];
  labels = labels.map(k => Math.max(0, used.indexOf(k)));

  // 얼룩마다 어두운 쪽은 뿌리 색, 밝은 쪽은 끝 색 (흐리기 전 사진에서 뽑음)
  const original = canvas.getContext('2d').getImageData(0, 0, N, N).data;
  const palette = used.map((_, k) => {
    const colors = INSIDE.filter(i => labels[i] === k)
      .map(i => [original[i * 4], original[i * 4 + 1], original[i * 4 + 2]])
      .sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    return { root: averageOf(colors, 0.1, 0.35), tip: averageOf(colors, 0.65, 0.95) };
  });

  return { size: N, labels, palette };
}

// 얼룩 지도를 그림으로 보여줌
export function drawMap(canvas, { labels, palette }) {
  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(N, N);
  PIXELS.forEach(i => out.data.set([...palette[labels[i]].tip, 255], i * 4));
  ctx.putImageData(out, 0, 0);
}

// '#rrggbb' ↔ [r, g, b]
export const toHex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');

// 색 하나를 직접 고른 색으로 바꿈. 뿌리색은 원래의 어두운 정도를 그대로 따라감
export function recolor(pattern, index, hex) {
  const tip = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const sum = c => c[0] + c[1] + c[2];
  const old = pattern.palette[index];
  const shade = sum(old.tip) ? Math.min(1, sum(old.root) / sum(old.tip)) : 0.8;
  const color = { tip, root: tip.map(v => Math.round(v * shade)) };
  return { ...pattern, palette: pattern.palette.map((c, i) => (i === index ? color : c)) };
}

// 단색: 1×1 지도에 색 하나 (처음엔 크림색)
export const solidPattern = () => ({ size: 1, labels: [0], palette: [{ root: [203, 183, 150], tip: [244, 228, 196] }] });
