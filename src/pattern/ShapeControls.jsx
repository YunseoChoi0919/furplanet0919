// 털 모양 조절. 속털과 겉털을 따로 두지 않고 같은 비율로 함께 바꿈 (1 = 기본값)
export const DEFAULT_SHAPE = { length: 1, curl: 1, density: 1, width: 1 };

// 새로 만들 때의 시작 모양: 너무 극단적이지 않은 범위에서 무작위 (0.05 단위)
const RANDOM_RANGE = { length: [0.6, 1.3], curl: [0, 2.5], density: [0.7, 1.3], width: [0.7, 1.6] };
export const randomShape = (random = Math.random) => Object.fromEntries(Object.entries(RANDOM_RANGE).map(
  ([key, [low, high]]) => [key, Math.round((low + random() * (high - low)) * 20) / 20],
));

// 저장된 털뭉치의 모양. 랜덤 시작값이 생기기 전(v 없음)에 모양을 조절하지 않고 저장한 것은
// 번호로 정해지는 랜덤 모양을 보여줌 (볼 때마다 같음, 저장된 데이터는 바꾸지 않음)
export function shapeOf(fur) {
  const { v, shape } = fur.settings ?? {};
  const untouched = !v && Object.keys(DEFAULT_SHAPE).every(key => (shape?.[key] ?? 1) === 1);
  if (!untouched) return { ...DEFAULT_SHAPE, ...shape };
  let seed = (fur.id * 2654435761) % 2147483647; // 가까운 번호끼리도 다르게 섞음
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  return randomShape(random);
}

const CONTROLS = [
  // 키, 이름, 최소, 최대
  ['length', '털 길이', 0.4, 1.4],
  ['curl', '곱슬', 0, 3],
  ['density', '밀도', 0.3, 1.5],   // 최대값은 public/fur.js의 MAX_DENSITY와 같아야 함
  ['width', '털 굵기', 0.5, 2],
];

export default function ShapeControls({ shape, onChange }) {
  return (
    <div className="pattern">
      {CONTROLS.map(([key, label, min, max]) => (
        <label key={key} className="pattern-slider">
          <span>{label}</span>
          <input type="range" min={min} max={max} step="0.05" value={shape[key]}
            onChange={e => onChange({ ...shape, [key]: Number(e.target.value) })} />
        </label>
      ))}
      <button type="button" className="link" onClick={() => onChange(DEFAULT_SHAPE)}>기본 모양으로</button>
    </div>
  );
}
