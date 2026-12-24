import { useEffect, useState } from 'react';
import Screen from '../components/Screen.jsx';
import { getUser, logout } from '../auth.js';
import { listFurs } from '../furs.js';
import { go } from '../App.jsx';

// onlyMine이 false면 공개 털뭉치 전체, true(MY)면 내가 만든 것 전부
export default function Gallery({ onlyMine }) {
  const user = getUser(); // 없으면 구경 모드
  const [furs, setFurs] = useState(null); // null이면 불러오는 중
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    listFurs()
      .then(data => alive && setFurs(data))
      .catch(error => { console.error(error); if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const list = furs?.filter(f => onlyMine ? f.is_mine : f.is_public) ?? [];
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
      <div className="grid">
        {status && <div className="empty">{status}</div>}
        {list.map(f => (
          <a key={f.id} className="card" href={`fur.html?id=${f.id}`}>
            <div className="thumb"><img src="images/fur-ball.png" alt="" /></div>
            <div className="meta">{f.name}{f.is_mine && <small>{f.is_public ? '내 털뭉치 · 공개' : '내 털뭉치 · 비공개'}</small>}</div>
          </a>
        ))}
      </div>
    </Screen>
  );
}
