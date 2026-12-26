// DB에 저장할 값 만들기. 사진은 저장 안 함
const SAVE_SIZE = 64;   // 얼룩 지도는 64x64로 줄임 (4KB 정도)

export function packSettings(pattern, shape, seed) {
  if (!pattern) return { shape, seed };
  const { size, labels, palette } = pattern;
  const step = size / SAVE_SIZE;
  let small = '';
  for (let y = 0; y < SAVE_SIZE; y++) {
    for (let x = 0; x < SAVE_SIZE; x++) {
      const row = Math.floor((y + 0.5) * step);
      const col = Math.floor((x + 0.5) * step);
      small += labels[row * size + col];
    }
  }
  return { shape, seed, pattern: { size: SAVE_SIZE, labels: small, palette } };
}

// seed: 결 방향을 정하는 번호. 예전에 저장해서 seed가 없는 건 id를 대신 씀
export const randomSeed = () => 1 + Math.floor(Math.random() * 1000000);
export const seedOf = fur => fur.settings?.seed ?? fur.id;
