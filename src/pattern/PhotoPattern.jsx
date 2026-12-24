import { t } from '../i18n.js';
// 사진 올리기 → 위치 맞추기 → 색과 얼룩 지도 보여주기
import { useEffect, useRef, useState } from 'react';
import { N, MAX_COLORS, drawPhoto, drawMap, extractPattern, toHex, recolor, solidPattern } from './colorPattern.js';
import './PhotoPattern.css';

const DETAIL = 52; // 무늬 세밀함: 8~64 중 80% 지점으로 고정

export default function PhotoPattern({ pattern, onChange }) {
  const photoRef = useRef(null), mapRef = useRef(null), fileRef = useRef(null);
  const view = useRef({ x: 0, y: 0, zoom: 1 });
  const [photo, setPhoto] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [count, setCount] = useState(4);       // 최대 색 개수
  const [moved, setMoved] = useState(0);       // 사진을 끌 때마다 증가
  const [error, setError] = useState('');

  // 값이 바뀌면 사진을 다시 그리고, 잠깐 멈추면 색을 다시 뽑음
  useEffect(() => {
    if (!photo) return;
    view.current.zoom = zoom;
    drawPhoto(photoRef.current, photo, view.current);
    const timer = setTimeout(() => {
      onChange(extractPattern(photoRef.current, count, DETAIL));
    }, 200);
    return () => clearTimeout(timer);
  }, [photo, zoom, count, moved]);

  // 무늬나 색이 바뀌면 얼룩 지도를 다시 그림 (저장된 무늬는 크기가 달라 지도를 그리지 않음)
  useEffect(() => {
    if (pattern?.size === N) drawMap(mapRef.current, pattern);
  }, [pattern]);

  const open = e => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      view.current = { x: 0, y: 0, zoom: 1 };
      setZoom(1);
      setError('');
      setPhoto(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(t('이 사진은 열 수 없어요. JPG나 PNG로 올려 주세요.', 'Cannot open this photo. Please use JPG or PNG.'));
    };
    img.src = url;
  };

  const clear = () => {
    fileRef.current.value = '';
    setPhoto(null);
    onChange(null);
  };

  // 단색: 사진은 치우고 한 가지 색으로
  const paintSolid = () => {
    const solid = solidPattern();
    if (pattern?.palette.length === 1) solid.palette = pattern.palette;   // 이미 한 가지 색이면 그 색 유지
    clear();
    onChange(solid);
  };

  const drag = e => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const ratio = N / e.currentTarget.clientWidth;   // 화면 크기 → 캔버스 128px
    view.current.x += e.movementX * ratio;
    view.current.y += e.movementY * ratio;
    setMoved(m => m + 1);
  };

  const slider = (label, value, set, min, max, step) => (
    <label className="pattern-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} />
    </label>
  );

  return (
    <div className="pattern">
      {/* 색을 정하는 두 가지 방법: 같은 모양의 버튼으로 나란히 */}
      <div className="pattern-choices">
        <label className="pattern-choice">
          {photo ? t('다른 사진 고르기', 'Choose another photo') : t('사진으로 무늬 만들기', 'Pattern from photo')}
          <input ref={fileRef} type="file" accept="image/*" onChange={open} />
        </label>
        <button type="button" className="pattern-choice" onClick={paintSolid}>{t('단색으로 칠하기', 'Solid color')}</button>
      </div>
      {error && <p className="message">{error}</p>}

      <div className="pattern-body" hidden={!photo}>
        <div className="pattern-views">
          <figure>
            <canvas ref={photoRef} className="pattern-photo" width={N} height={N}
              onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag} />
            <figcaption>{t('끌어서 위치 맞추기', 'Drag to adjust')}</figcaption>
          </figure>
          <figure>
            <canvas ref={mapRef} width={N} height={N} />
            <figcaption>{t('얼룩 지도', 'Pattern map')}</figcaption>
          </figure>
        </div>
      </div>

      {/* 색 동그라미를 누르면 직접 다른 색을 고를 수 있음. 사진을 다시 맞추면 사진 색으로 돌아감 */}
        {pattern && (
        <>
          <div className="pattern-colors">
            {pattern.palette.map((color, i) => (
              <input key={i} type="color" aria-label={t(`${i + 1}번 색 바꾸기`, `Change color ${i + 1}`)} value={toHex(color.tip)}
                onChange={e => onChange(recolor(pattern, i, e.target.value))} />
            ))}
          </div>
          <small className="pattern-hint">{t('동그라미를 누르면 색을 바꿀 수 있어요', 'Tap a circle to change the color')}</small>
          {!photo && <button type="button" className="link" onClick={clear}>{pattern.size === 1 ? t('단색 빼기', 'Remove color') : t('무늬 빼기', 'Remove pattern')}</button>}
        </>
      )}

      <div className="pattern-body" hidden={!photo}>
        {slider(t('사진 확대', 'Zoom'), zoom, setZoom, 1, 5, 0.05)}
        <div className="pattern-slider">
          <span>{t('색 개수', 'Colors')}</span>
          <div className="pattern-stepper">
            <output aria-live="polite">{count}</output>
            <div>
              <button type="button" aria-label={t('색 늘리기', 'More colors')} disabled={count >= MAX_COLORS} onClick={() => setCount(count + 1)}>▲</button>
              <button type="button" aria-label={t('색 줄이기', 'Fewer colors')} disabled={count <= 1} onClick={() => setCount(count - 1)}>▼</button>
            </div>
          </div>
        </div>
        <button type="button" className="link" onClick={clear}>{t('사진 지우기', 'Remove photo')}</button>
      </div>
    </div>
  );
}
