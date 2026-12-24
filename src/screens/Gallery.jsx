import { useEffect, useState } from 'react';
import Screen from '../components/Screen.jsx';
import { getUser, logout } from '../auth.js';
import { listFurs } from '../furs.js';
import { seedOf } from '../pattern/packSettings.js';
import FurImage from '../components/FurImage.jsx';
import { go } from '../App.jsx';

// onlyMine이 false면 공개 털뭉치 전체, true(MY)면 내가 만든 것 전부
// 행성들을 흩뿌리기: 크기는 제각각, 자리는 겹치지 않는 빈 곳을 찾아 정함.
// 크기와 궤도는 털뭉치 번호로 정해지고, 자리는 섞인 순서에 따라 달라짐. 좌표는 폭 440 기준
const WIDTH = 440;
const LABEL = 24; // 이름이 차지하는 높이
const GAP = 56;   // 행성 사이의 최소 여백 (키우면 더 널찍해짐)

function scatter(furs) {
  const placed = [];
  let previousTop = -50; // 첫 행성은 위쪽에서 시작
  for (const fur of furs) {
    let n = 0;
    const rand = (min, max) => min + (Math.abs(Math.sin(fur.id * 12.9898 + ++n * 78.233)) * 43758.5453 % 1) * (max - min);
    const size = 70 + rand(0, 1) ** 1.3 * 160; // 70~230, 작은 행성이 조금 더 많게
    let best;
    // 가로 위치 후보를 여러 개 뽑아, 겹치지 않고 가장 위쪽인 자리를 고름
    for (let k = 0; k < 14; k++) {
      const x = rand(0, WIDTH - size);
      let y = previousTop + rand(60, 140);
      const hits = () => placed.some(o => {
        const dx = (x + size / 2) - (o.x + o.size / 2), dy = (y + size / 2) - (o.y + o.size / 2);
        return Math.hypot(dx, dy) < (size + o.size) * 0.5 + GAP;
      });
      while (hits()) y += 8;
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

export default function Gallery({ onlyMine }) {
  const user = getUser(); // 없으면 구경 모드
  const [furs, setFurs] = useState(null); // null이면 불러오는 중
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    listFurs()
      .then(data => alive && setFurs(shuffle(data).map(f => ({ ...f, settings: { ...f.settings, seed: seedOf(f) } })))) // 들어올 때마다 순서를 섞음
      .catch(error => { console.error(error); if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const list = furs?.filter(f => onlyMine ? f.is_mine : f.is_public) ?? [];
  const { placed, height } = scatter(list);
  const status = failed ? '갤러리를 불러오지 못했어요'
    : !furs ? '털뭉치를 찾는 중…'
    : list.length === 0 ? (onlyMine ? '아직 만든 털뭉치가 없어요' : '아직 털뭉치가 없어요') : '';

  return (
    <Screen active={onlyMine ? 'my' : 'gallery'}>
      <div className="who">
        <span>{user ? `${user}님 안녕하세요!` : '털뭉치 구경 중이에요'}</span>
        {user
          ? <button className="link" onClick={logout}>로그아웃</button>
          : <button className="link" onClick={() => go('login')}>아이디로 들어가기</button>}
      </div>
      <div className="space" style={{ aspectRatio: placed.length ? `${WIDTH} / ${height}` : undefined }}>
        {status && <div className="empty">{status}</div>}
        {placed.map(({ fur: f, size, x, y, time, delay, tilt }) => (
          <div key={f.id} className={`planet-card${f.id % 3 === 0 ? ' ringed' : ''}`}
            style={{ width: `${size / WIDTH * 100}%`, left: `${x / WIDTH * 100}%`, top: `${y / height * 100}%`, '--time': `${time}s`, '--delay': `${delay}s`, '--tilt': `${tilt}deg` }}>
            <a className="open" href={`fur.html?id=${f.id}`}
              onClick={() => {
                sessionStorage.setItem(`furSettings:${f.id}`, JSON.stringify(f.settings ?? {}));
                sessionStorage.setItem(`furName:${f.id}`, f.name);
                sessionStorage.setItem(`furDate:${f.id}`, f.created_at ?? '');
              }}>
              <div className="thumb"><FurImage settings={f.settings} /></div>
              <div className="meta">{f.name}</div>
            </a>
            {f.is_mine && <small className="mine">{f.is_public ? '공개' : '비공개'}</small>}
            {/* MY에서는 수정 버튼이 위성처럼 곁에 떠 있음. 행성이 화면 오른쪽이면 왼쪽에 */}
            {onlyMine && (
              <a className={`moon${x + size / 2 > WIDTH / 2 ? ' left' : ''}`} href={`#edit-${f.id}`} aria-label={`${f.name} 수정`}>edit</a>
            )}
          </div>
        ))}
      </div>
    </Screen>
  );
}
