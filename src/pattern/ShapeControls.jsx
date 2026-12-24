// 털 모양 조절. 속털과 겉털을 따로 두지 않고 같은 비율로 함께 바꿈 (1 = 기본값)
export const DEFAULT_SHAPE = { length: 1, curl: 1, density: 1, width: 1 };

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
