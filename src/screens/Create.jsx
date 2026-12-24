import { useState } from 'react';
import Screen from '../components/Screen.jsx';
import SaveDialog from '../components/SaveDialog.jsx';
import PhotoPattern from '../pattern/PhotoPattern.jsx';
import PatternPreview from '../pattern/PatternPreview.jsx';
import { getUser } from '../auth.js';
import { go } from '../App.jsx';

// 새 털뭉치 만들기. 색·무늬는 사진에서 뽑고(src/pattern/), 길이는 아직 준비 중
const OPTIONS = ['길이'];

export default function Create() {
  const [saving, setSaving] = useState(false);
  const [pattern, setPattern] = useState(null);
  return (
    <Screen active="create">
      <div className="preview">
        <PatternPreview pattern={pattern} title="새 털뭉치 미리보기" />
      </div>

      <PhotoPattern onChange={setPattern} />

      <div className="options">
        {OPTIONS.map(label => (
          <div key={label} className="option">
            <span>{label}</span>
            <div className="slot">준비 중</div>
          </div>
        ))}
      </div>

      <button className="primary" onClick={() => setSaving(true)}>저장하기</button>
      {saving && <SaveDialog user={getUser()} onClose={() => setSaving(false)} onSaved={isPublic => go(isPublic ? 'gallery' : 'my')} />}
    </Screen>
  );
}
