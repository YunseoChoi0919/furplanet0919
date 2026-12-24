// 저장할 값 만들기: 사진은 저장하지 않고, 색·얼룩 지도·모양 값만 담음
const SAVE_SIZE = 64;   // 얼룩 지도를 64×64로 줄여 저장 (약 4KB)

export function packSettings(pattern, shape) {
  if (!pattern) return { v: 2, shape };
  const { size, labels, palette } = pattern;
  const step = size / SAVE_SIZE;
  let small = '';
  for (let y = 0; y < SAVE_SIZE; y++) {
    for (let x = 0; x < SAVE_SIZE; x++) small += labels[Math.floor((y + 0.5) * step) * size + Math.floor((x + 0.5) * step)];
  }
  return { v: 2, shape, pattern: { size: SAVE_SIZE, labels: small, palette } };
}
