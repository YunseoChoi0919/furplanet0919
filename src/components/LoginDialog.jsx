import { t } from '../i18n.js';
import { useEffect, useRef } from 'react';
import { go } from '../App.jsx';

// 구경 모드에서 MY나 만들기를 누르면 뜨는 팝업
export default function LoginDialog() {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    ref.current.focus(); // 열릴 때 '닫기'에 점선 테두리가 생기지 않게 팝업 자체에 초점
  }, []);
  return (
    <dialog ref={ref} className="dialog notice" tabIndex={-1} onClose={() => go('gallery')}>
      <p className="hint">{t('아이디 로그인이 필요해요', 'Please log in with your ID')}</p>
      <div className="actions">
        <button className="link" onClick={() => ref.current.close()}>{t('닫기', 'Close')}</button>
        <button className="primary" onClick={() => go('login')}>{t('로그인하기', 'Log in')}</button>
      </div>
    </dialog>
  );
}
