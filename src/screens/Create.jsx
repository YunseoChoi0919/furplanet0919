import { useState } from 'react';
import Screen from '../components/Screen.jsx';
import SaveDialog from '../components/SaveDialog.jsx';
import PhotoPattern from '../pattern/PhotoPattern.jsx';
import PatternPreview from '../pattern/PatternPreview.jsx';
import ShapeControls, { DEFAULT_SHAPE } from '../pattern/ShapeControls.jsx';
import '../pattern/PhotoPattern.css';
import { getUser } from '../auth.js';
import { go } from '../App.jsx';

// 새 털뭉치 만들기. 색·무늬는 사진에서 뽑고, 모양은 슬라이더로 조절 (코드는 src/pattern/)
export default function Create() {
  const [saving, setSaving] = useState(false);
  const [pattern, setPattern] = useState(null);
  const [shape, setShape] = useState(DEFAULT_SHAPE);
  return (
    <Screen active="create">
      <div className="preview">
        <PatternPreview pattern={pattern} shape={shape} title="새 털뭉치 미리보기" />
      </div>

      <PhotoPattern onChange={setPattern} />

      <ShapeControls shape={shape} onChange={setShape} />

      <button className="primary" onClick={() => setSaving(true)}>저장하기</button>
      {saving && <SaveDialog user={getUser()} onClose={() => setSaving(false)} onSaved={isPublic => go(isPublic ? 'gallery' : 'my')} />}
    </Screen>
  );
}
