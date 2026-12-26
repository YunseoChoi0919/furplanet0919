import { useEffect, useState } from 'react';
import Screen from '../components/Screen.jsx';
import SaveDialog from '../components/SaveDialog.jsx';
import DeleteDialog from '../components/DeleteDialog.jsx';
import PhotoPattern from '../pattern/PhotoPattern.jsx';
import PatternPreview from '../pattern/PatternPreview.jsx';
import ShapeControls, { DEFAULT_SHAPE } from '../pattern/ShapeControls.jsx';
import '../pattern/PhotoPattern.css';
import { packSettings, randomSeed, seedOf } from '../pattern/packSettings.js';
import { getUser } from '../auth.js';
import { listFurs } from '../furs.js';
import { go } from '../App.jsx';
import { t } from '../i18n.js';

// 털뭉치 만들기. editId가 있으면 수정 화면
export default function Create({ editId }) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pattern, setPattern] = useState(null);
  const [shape, setShape] = useState(DEFAULT_SHAPE);
  const [seed, setSeed] = useState(randomSeed);   // 결 방향
  const [fur, setFur] = useState(null);           // 수정 중인 털뭉치
  const [status, setStatus] = useState(editId ? t('털뭉치를 불러오는 중…', 'Loading your fur planet…') : '');
  const [resetCount, setResetCount] = useState(0);   // 바뀌면 사진 칸이 새로 만들어짐

  const restore = saved => {
    setPattern(saved.settings?.pattern ?? null);
    setShape({ ...DEFAULT_SHAPE, ...saved.settings?.shape });
    setSeed(seedOf(saved));
  };

  // 수정 중이면 저장했던 모습으로, 아니면 모양만 기본값으로
  const reset = () => {
    if (fur) {
      restore(fur);
      setResetCount(resetCount + 1);
    } else {
      setShape(DEFAULT_SHAPE);
    }
  };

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

  // 다 불러오기 전에 저장하면 기본값으로 덮어써지니까 막아둠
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
        {fur && <button type="button" className="close" aria-label={t('수정 닫기', 'Close editing')} onClick={() => go('my')}>✕</button>}
        <button type="button" className="reset" onClick={reset}>reset</button>
        <PatternPreview pattern={pattern} shape={shape} seed={seed} title={t('새 털뭉치 미리보기', 'New fur planet preview')} />
      </div>

      <PhotoPattern key={resetCount} pattern={pattern} onChange={setPattern} />

      <ShapeControls shape={shape} onChange={setShape} />

      <button className={fur ? 'primary wavy' : 'primary'} onClick={() => setSaving(true)}>{fur ? t('수정 저장', 'Save changes') : t('저장하기', 'Save')}</button>
      {fur && <button type="button" className="link delete" onClick={() => setDeleting(true)}>{t('삭제하기', 'Delete')}</button>}
      {saving && (
        <SaveDialog user={getUser()} fur={fur} settings={packSettings(pattern, shape, seed)}
          onClose={() => setSaving(false)} onSaved={isPublic => go(isPublic ? 'gallery' : 'my')} />
      )}
      {deleting && <DeleteDialog fur={fur} onClose={() => setDeleting(false)} onDeleted={() => go('my')} />}
    </Screen>
  );
}
