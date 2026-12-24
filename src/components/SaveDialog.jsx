import { t } from '../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { saveFur, updateFur } from '../furs.js';

// 저장 팝업: 이름 입력 + 공개/비공개
// fur를 주면 그 털뭉치를 수정, 없으면 새로 저장
export default function SaveDialog({ user, fur, settings, onClose, onSaved }) {
  const ref = useRef(null);
  const [name, setName] = useState(fur?.name ?? '');
  const [isPublic, setIsPublic] = useState(fur?.is_public ?? true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const submit = async e => {
    e.preventDefault();
    if (!name.trim()) return setMessage(t('이름을 지어 주세요', 'Please give it a name'));
    setBusy(true);
    try {
      const values = { name: name.trim(), isPublic, settings };
      await (fur ? updateFur(fur.id, values) : saveFur(values));
      onSaved(isPublic);
    } catch (error) {
      console.error(error);
      setMessage(t('저장하지 못했어요. 잠시 후 다시 해 주세요', 'Could not save. Please try again'));
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} className="dialog" onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{user}'s {t('털뭉치', 'Fur Planet')}</h2>
        <input value={name} onChange={e => setName(e.target.value)} placeholder={t('털뭉치 이름', 'Fur planet name')} maxLength={20} autoComplete="off" autoFocus />
        <fieldset className="visibility">
          <label><input type="radio" name="visibility" checked={isPublic} onChange={() => setIsPublic(true)} /><span>{t('공개', 'Public')}</span></label>
          <label><input type="radio" name="visibility" checked={!isPublic} onChange={() => setIsPublic(false)} /><span>{t('비공개', 'Private')}</span></label>
        </fieldset>
        <p className="hint">{isPublic ? t('모두가 갤러리에서 볼 수 있어요', 'Everyone can see it in Galaxy') : t('MY에서 나만 볼 수 있어요', 'Only you can see it in MY')}</p>
        {message && <p className="message" role="alert">{message}</p>}
        <div className="actions">
          <button type="button" className="link" onClick={() => ref.current.close()}>{t('취소', 'Cancel')}</button>
          <button type="submit" className="primary" disabled={busy}>{t('저장', 'Save')}</button>
        </div>
      </form>
    </dialog>
  );
}
