import { useEffect, useState } from 'react';
import Screen from '../components/Screen.jsx';
import { getUser, logout } from '../auth.js';
import { listFurs } from '../furs.js';

export default function Gallery({ onlyMine, onToggle }) {
  const [furs, setFurs] = useState(null); // null이면 불러오는 중
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    listFurs()
      .then(data => alive && setFurs(data))
      .catch(error => { console.error(error); if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const list = furs?.filter(f => !onlyMine || f.is_mine) ?? [];
  const status = failed ? '갤러리를 불러오지 못했어요'
    : !furs ? '털뭉치를 찾는 중…'
    : list.length === 0 ? (onlyMine ? '아직 만든 털뭉치가 없어요' : '아직 털뭉치가 없어요') : '';

  return (
    <Screen>
      <div className="topbar">
        <h1>갤러리</h1>
        <button className={onlyMine ? 'on' : ''} onClick={onToggle}>MY</button>
        <a className="btn" href="#create">털뭉치 만들기</a>
      </div>
      <p className="who">접속: {getUser()}</p>
      <div className="grid">
        {status && <div className="empty">{status}</div>}
        {list.map(f => (
          <a key={f.id} className="card" href={`fur.html?id=${f.id}`}>
            <div className="thumb"><img src="images/fur-ball.png" alt="" /></div>
            <div className="meta">{f.name}{f.is_mine && <small>{f.is_public ? '내 털뭉치 · 공개' : '내 털뭉치 · 비공개'}</small>}</div>
          </a>
        ))}
      </div>
      <button className="link" onClick={logout}>로그아웃</button>
    </Screen>
  );
}
