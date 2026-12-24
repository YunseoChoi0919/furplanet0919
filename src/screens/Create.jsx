import { t } from '../i18n.js';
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
  const [status, setStatus] = useState(editId ? t('털뭉치를 불러오는 중…', 'Loading your fur planet…') : '');

  const [round, setRound] = useState(0);      // reset하면 올라가서 사진 올리기 칸을 비움

  // 저장해 둔 값으로 채우기
  const restore = saved => {
    setPattern(saved.settings?.pattern ?? null);
    setShape({ ...DEFAULT_SHAPE, ...saved.settings?.shape });
    setSeed(seedOf(saved));
  };

  // reset: 수정 중이면 마지막으로 저장한 모습으로, 새로 만들 때는 털 모양만 기본값으로
  const reset = () => {
    if (!fur) return setShape(DEFAULT_SHAPE);
    restore(fur);
    setRound(n => n + 1);
  };

  // 수정: 저장해 둔 값을 불러와서 채움
  useEffect(() => {
    if (!editId) return;
    let alive = true;
    listFurs()
      .then(furs => {
        if (!alive) return;
        const mine = furs.find(f => f.id === editId && f.is_mine);
        if (!mine) return setStatus(t('수정할 수 있는 털뭉치가 아니에요', 'You cannot edit this fur planet'));
        setFur(mine);
        restore(mine);
        setStatus('');
      })
      .catch(error => { console.error(error); if (alive) setStatus(t('털뭉치를 불러오지 못했어요', 'Could not load the fur planet')); });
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
        {/* 수정 중: 저장하지 않고 MY로 돌아가기 */}
        {fur && <button type="button" className="close" aria-label={t('수정 닫기', 'Close editing')} onClick={() => go('my')}>✕</button>}
        <button type="button" className="reset" onClick={reset}>reset</button>
        <PatternPreview pattern={pattern} shape={shape} seed={seed} title={t('새 털뭉치 미리보기', 'New fur planet preview')} />
      </div>

      <PhotoPattern key={round} pattern={pattern} onChange={setPattern} />

      <ShapeControls shape={shape} onChange={setShape} />

      <button className="primary" onClick={() => setSaving(true)}>{fur ? t('수정 저장', 'Save changes') : t('저장하기', 'Save')}</button>
      {saving && <SaveDialog user={getUser()} fur={fur} settings={packSettings(pattern, shape, seed)} onClose={() => setSaving(false)} onSaved={isPublic => go(isPublic ? 'gallery' : 'my')} />}
    </Screen>
  );
}
