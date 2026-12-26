import { useEffect, useRef, useState } from 'react';
import { deleteFur } from '../furs.js';
import { t } from '../i18n.js';

// 삭제 확인 팝업. 지우면 되돌릴 수 없어서 한 번 더 물어봄
export default function DeleteDialog({ fur, onClose, onDeleted }) {
  const ref = useRef(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    ref.current.focus();
  }, []);

  const remove = async () => {
    setBusy(true);
    try {
      await deleteFur(fur.id);
      onDeleted();
    } catch (error) {
      console.error(error);
      setMessage(t('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'Could not delete. Please try again'));
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} className="dialog notice" tabIndex={-1} onClose={onClose}>
      <p className="hint">{t(`'${fur.name}'을(를) 삭제할까요?`, `Delete '${fur.name}'?`)}<br />{t('되돌릴 수 없어요', 'This cannot be undone')}</p>
      {message && <p className="message" role="alert">{message}</p>}
      <div className="actions">
        <button type="button" className="link" onClick={() => ref.current.close()}>{t('취소', 'Cancel')}</button>
        <button type="button" className="primary" disabled={busy} onClick={remove}>{t('삭제', 'Delete')}</button>
      </div>
    </dialog>
  );
}
