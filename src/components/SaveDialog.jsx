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
    if (!name.trim()) return setMessage('이름을 지어 주세요');
    setBusy(true);
    try {
      const values = { name: name.trim(), isPublic, settings };
      await (fur ? updateFur(fur.id, values) : saveFur(values));
      onSaved(isPublic);
    } catch (error) {
      console.error(error);
      setMessage('저장하지 못했어요. 잠시 후 다시 해 주세요');
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} className="dialog" onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{user}'s 털뭉치</h2>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="털뭉치 이름" maxLength={20} autoComplete="off" autoFocus />
        <fieldset className="visibility">
          <label><input type="radio" name="visibility" checked={isPublic} onChange={() => setIsPublic(true)} /><span>공개</span></label>
          <label><input type="radio" name="visibility" checked={!isPublic} onChange={() => setIsPublic(false)} /><span>비공개</span></label>
        </fieldset>
        <p className="hint">{isPublic ? '모두가 갤러리에서 볼 수 있어요' : 'MY에서 나만 볼 수 있어요'}</p>
        {message && <p className="message" role="alert">{message}</p>}
        <div className="actions">
          <button type="button" className="link" onClick={() => ref.current.close()}>취소</button>
          <button type="submit" className="primary" disabled={busy}>저장</button>
        </div>
      </form>
    </dialog>
  );
}
