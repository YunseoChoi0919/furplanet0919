import { t } from '../i18n.js';
// 털 모양 슬라이더. 1이 기본값이고 속털, 겉털에 같이 적용
export const DEFAULT_SHAPE = { length: 1, curl: 1, density: 1, width: 1 };

const CONTROLS = [
  // [값 이름, 화면 이름, 최소, 최대]
  ['length', ['털 길이', 'Length'], 0.4, 1.4],
  ['curl', ['곱슬', 'Curl'], 0, 3],
  ['density', ['밀도', 'Density'], 0.3, 1.5],   // 최대값 바꾸면 fur.js의 MAX_DENSITY도
  ['width', ['털 굵기', 'Thickness'], 0.5, 2],
];

export default function ShapeControls({ shape, onChange }) {
  return (
    <div className="pattern">
      {CONTROLS.map(([key, label, min, max]) => (
        <label key={key} className="pattern-slider">
          <span>{t(...label)}</span>
          <input type="range" min={min} max={max} step="0.05" value={shape[key]}
            onChange={e => onChange({ ...shape, [key]: Number(e.target.value) })} />
        </label>
      ))}
    </div>
  );
}
