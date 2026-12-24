// 저장할 값 만들기: 사진은 저장하지 않고, 색·얼룩 지도·모양 값·결 번호(seed)만 담음
const SAVE_SIZE = 64;   // 얼룩 지도를 64×64로 줄여 저장 (약 4KB)

export function packSettings(pattern, shape, seed) {
  if (!pattern) return { shape, seed };
  const { size, labels, palette } = pattern;
  const step = size / SAVE_SIZE;
  let small = '';
  for (let y = 0; y < SAVE_SIZE; y++) {
    for (let x = 0; x < SAVE_SIZE; x++) small += labels[Math.floor((y + 0.5) * step) * size + Math.floor((x + 0.5) * step)];
  }
  return { shape, seed, pattern: { size: SAVE_SIZE, labels: small, palette } };
}

// 털 결의 방향을 정하는 번호. 새로 만들 때는 무작위, 번호 없이 저장된 옛 털뭉치는 자기 id를 씀
export const randomSeed = () => 1 + Math.floor(Math.random() * 1000000);
export const seedOf = fur => fur.settings?.seed ?? fur.id;
