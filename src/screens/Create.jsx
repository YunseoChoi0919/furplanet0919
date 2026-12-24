import { useEffect, useState } from 'react';
import Screen from '../components/Screen.jsx';
import SaveDialog from '../components/SaveDialog.jsx';
import PhotoPattern from '../pattern/PhotoPattern.jsx';
import PatternPreview from '../pattern/PatternPreview.jsx';
import ShapeControls, { DEFAULT_SHAPE } from '../pattern/ShapeControls.jsx';
import '../pattern/PhotoPattern.css';
import { packSettings, randomSeed, seedOf } from '../pattern/packSettings.js';
import { getUser } from '../auth.js';
import { listFurs } from '../furs.js';
import { go } from '../App.jsx';

// 털뭉치 만들기 / 수정(editId가 있을 때). 색·무늬는 사진에서 뽑고, 모양은 슬라이더로 조절 (코드는 src/pattern/)
export default function Create({ editId }) {
  const [saving, setSaving] = useState(false);
  const [pattern, setPattern] = useState(null);
  const [shape, setShape] = useState(DEFAULT_SHAPE);
  const [seed, setSeed] = useState(randomSeed);   // 털 결 방향
  const [fur, setFur] = useState(null);       // 수정 중인 내 털뭉치
  const [status, setStatus] = useState(editId ? '털뭉치를 불러오는 중…' : '');

  // 수정: 저장해 둔 값을 불러와서 채움
  useEffect(() => {
    if (!editId) return;
    let alive = true;
    listFurs()
      .then(furs => {
        if (!alive) return;
        const mine = furs.find(f => f.id === editId && f.is_mine);
        if (!mine) return setStatus('수정할 수 있는 털뭉치가 아니에요');
        setFur(mine);
        setPattern(mine.settings?.pattern ?? null);
        setShape({ ...DEFAULT_SHAPE, ...mine.settings?.shape });
        setSeed(seedOf(mine));
        setStatus('');
      })
      .catch(error => { console.error(error); if (alive) setStatus('털뭉치를 불러오지 못했어요'); });
    return () => { alive = false; };
  }, [editId]);

  // 불러오기 전에는 저장하지 못하게 (기본값으로 덮어쓰는 것을 막음)
  if (status) {
    return (
      <Screen active="my">
        <p className="empty">{status}</p>
      </Screen>
    );
  }

  return (
    <Screen active={fur ? 'my' : 'create'}>
      <div className="preview">
        {/* 털 모양(슬라이더 값)을 기본으로 */}
        <button type="button" className="reset" onClick={() => setShape(DEFAULT_SHAPE)}>reset</button>
        <PatternPreview pattern={pattern} shape={shape} seed={seed} title="새 털뭉치 미리보기" />
      </div>

      <PhotoPattern pattern={pattern} onChange={setPattern} />

      <ShapeControls shape={shape} onChange={setShape} />

      <button className="primary" onClick={() => setSaving(true)}>{fur ? '수정 저장' : '저장하기'}</button>
      {saving && <SaveDialog user={getUser()} fur={fur} settings={packSettings(pattern, shape, seed)} onClose={() => setSaving(false)} onSaved={isPublic => go(isPublic ? 'gallery' : 'my')} />}
    </Screen>
  );
}
