import { useEffect, useRef } from 'react';
import { t } from '../i18n.js';

// 편지 팝업. 바깥이나 ✕를 누르면 닫힘
export default function LetterDialog({ onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    ref.current.focus();
  }, []);

  return (
    <dialog ref={ref} className="letter" tabIndex={-1} onClose={onClose}
      onClick={e => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="letter-paper">
        <button type="button" className="letter-close" aria-label={t('편지 닫기', 'Close letter')} onClick={() => ref.current.close()}>✕</button>
        <p>안녕하세요!<br />이 웹을 만든 제작자입니다.</p>
        <p>저는 본가에서 강아지 복실이를 키우고 있는데요,<br />학업 때문에 서울에서 지내게 되면서 복실이를 자주 보지 못해 매우 슬펐습니다.<br />가끔 복실이가 보고 싶을 때면, 사진을 보면서 허공을 쓰다듬기도 했답니다 :)</p>
        <p>그러던 중 ‘쓰다듬을 수 있는 털뭉치를 웹으로 구현하면 어떨까?’ 하는 마음에서 이 작업을 시작하게 되었습니다.<br /><br />이 웹을 방문하신 모든 분들이 여기서 즐거운 시간을 보내시길 바랍니다. 감사합니다.</p>
        <p className="letter-ps">ps.혹시 의견이 있으시다면 <a href="mailto:yschoi0919@gmail.com">yschoi0919@gmail.com</a>으로 보내주세요!</p>
      </div>
    </dialog>
  );
}
