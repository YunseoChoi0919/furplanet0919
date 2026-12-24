import { useState } from 'react';
import Screen from '../components/Screen.jsx';
import SaveDialog from '../components/SaveDialog.jsx';
import { getUser } from '../auth.js';
import { go } from '../App.jsx';

// 새 털뭉치 만들기 (와이어프레임: 세부 조정은 아직 없음)
const OPTIONS = ['색', '길이', '무늬'];

export default function Create() {
  const [saving, setSaving] = useState(false);
  return (
    <Screen>
      <div className="topbar">
        <button onClick={() => go('gallery')}>← 이전으로</button>
        <h1>털뭉치 만들기</h1>
      </div>

      <div className="preview">
        <img src="images/fur-ball.png" alt="새 털뭉치 미리보기" />
      </div>

      <div className="options">
        {OPTIONS.map(label => (
          <div key={label} className="option">
            <span>{label}</span>
            <div className="slot">준비 중</div>
          </div>
        ))}
      </div>

      <button className="primary" onClick={() => setSaving(true)}>저장하기</button>
      {saving && <SaveDialog user={getUser()} onClose={() => setSaving(false)} onSaved={() => go('gallery')} />}
    </Screen>
  );
}
