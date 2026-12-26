import { useEffect, useState } from 'react';
import Screen from '../components/Screen.jsx';
import { getUser, logout } from '../auth.js';
import { listFurs } from '../furs.js';
import { seedOf } from '../pattern/packSettings.js';
import FurImage from '../components/FurImage.jsx';
import { go } from '../App.jsx';
import { t } from '../i18n.js';

// 행성 배치에 쓰는 값 (가로 440 기준)
const WIDTH = 440;
const LABEL = 24;   // 이름 자리
const GAP = 56;     // 행성끼리 최소 간격

// 털뭉치 번호로 정해지는 랜덤. 같은 털뭉치는 항상 같은 크기가 나옴
function makeRandom(id) {
  let n = 0;
  return (min, max) => {
    n++;
    const x = Math.abs(Math.sin(id * 12.9898 + n * 78.233)) * 43758.5453;
    return min + (x % 1) * (max - min);
  };
}

function overlaps(x, y, size, placed) {
  return placed.some(other => {
    const dx = (x + size / 2) - (other.x + other.size / 2);
    const dy = (y + size / 2) - (other.y + other.size / 2);
    return Math.hypot(dx, dy) < (size + other.size) / 2 + GAP;
  });
}

// 위에서부터 겹치지 않게 하나씩 놓기
function scatter(furs) {
  const placed = [];
  let previousTop = -50;

  for (const fur of furs) {
    const rand = makeRandom(fur.id);
    const size = 70 + rand(0, 1) ** 1.3 * 160;   // 70~230px
    let best;

    // 가로 위치를 14번 뽑아보고 제일 위에 들어가는 곳을 고름
    for (let k = 0; k < 14; k++) {
      const x = rand(0, WIDTH - size);
      let y = previousTop + rand(60, 140);
      while (overlaps(x, y, size, placed)) y += 8;

      const score = y + rand(0, 45);
      if (!best || score < best.score) best = { x, y, score };
    }

    previousTop = best.y;
    placed.push({
      fur, size, x: best.x, y: best.y,
      time: rand(4, 7), delay: -rand(0, 6), tilt: rand(-22, 22),
    });
  }

  const height = Math.max(0, ...placed.map(o => o.y + o.size + LABEL)) + 24;
  return { placed, height };
}

function shuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// 쓰다듬는 화면(fur.html)은 따로 된 페이지라 sessionStorage로 넘겨줌
function remember(f) {
  sessionStorage.setItem(`furSettings:${f.id}`, JSON.stringify(f.settings ?? {}));
  sessionStorage.setItem(`furName:${f.id}`, f.name);
  sessionStorage.setItem(`furDate:${f.id}`, f.created_at ?? '');
  sessionStorage.setItem(`furMine:${f.id}`, f.is_mine ? '1' : '');
}

// onlyMine이면 MY 화면
export default function Gallery({ onlyMine }) {
  const user = getUser();
  const [furs, setFurs] = useState(null);   // null = 불러오는 중
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    listFurs()
      .then(data => {
        if (!alive) return;
        const withSeed = shuffle(data).map(f => ({ ...f, settings: { ...f.settings, seed: seedOf(f) } }));
        setFurs(withSeed);   // 들어올 때마다 순서가 바뀜
      })
      .catch(error => { console.error(error); if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const list = furs?.filter(f => onlyMine ? f.is_mine : f.is_public) ?? [];
  const { placed, height } = scatter(list);

  let status = '';
  if (failed) status = t('갤러리를 불러오지 못했어요', 'Could not load the galaxy');
  else if (!furs) status = t('털뭉치를 찾는 중…', 'Looking for fur planets…');
  else if (list.length === 0 && onlyMine) status = t('아직 만든 털뭉치가 없어요', 'You have no fur planets yet');
  else if (list.length === 0) status = t('아직 털뭉치가 없어요', 'No fur planets yet');

  return (
    <Screen active={onlyMine ? 'my' : 'gallery'}>
      <div className="who">
        <span>{user ? t(`${user}님 안녕하세요!`, `Hello, ${user}!`) : t('털뭉치 구경 중이에요', 'Just browsing')}</span>
        {user
          ? <button className="link" onClick={logout}>{t('로그아웃', 'Log out')}</button>
          : <button className="link" onClick={() => go('login')}>{t('아이디로 들어가기', 'Log in with ID')}</button>}
      </div>
      <div className="space" style={{ aspectRatio: placed.length ? `${WIDTH} / ${height}` : undefined }}>
        {status && <div className="empty">{status}</div>}
        {placed.map(({ fur: f, size, x, y, time, delay, tilt }) => (
          <div key={f.id} className={`planet-card${f.id % 3 === 0 ? ' ringed' : ''}`}
            style={{ width: `${size / WIDTH * 100}%`, left: `${x / WIDTH * 100}%`, top: `${y / height * 100}%`, '--time': `${time}s`, '--delay': `${delay}s`, '--tilt': `${tilt}deg` }}>
            <a className="open" href={`fur.html?id=${f.id}`} onClick={() => remember(f)} aria-label={f.name}>
              <div className="thumb"><FurImage settings={f.settings} /></div>
            </a>
            <div className="title">
              <a className="meta" href={`fur.html?id=${f.id}`} onClick={() => remember(f)}>{f.name}</a>
              {onlyMine && <a className="moon" href={`#edit-${f.id}`} aria-label={t(`${f.name} 수정`, `Edit ${f.name}`)}>edit</a>}
            </div>
            {f.is_mine && <small className="mine">{f.is_public ? t('공개', 'Public') : t('비공개', 'Private')}</small>}
          </div>
        ))}
      </div>
    </Screen>
  );
}
