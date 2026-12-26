// 만들기 화면의 미리보기. fur.html을 iframe으로 넣고 설정값을 보내줌
import { useEffect, useRef } from 'react';

// iframe 안의 마우스 위치는 바깥에서 모르니까, 별가루가 따라오도록 알려줌
function relayPointer(el) {
  const tell = point => {
    const box = el.getBoundingClientRect();
    dispatchEvent(new CustomEvent('stardust', { detail: point && { x: box.x + point.clientX, y: box.y + point.clientY } }));
  };
  const inner = el.contentWindow;
  const touch = e => tell(e.touches[0]);
  const end = () => tell(null);
  inner.addEventListener('mousemove', tell, { passive: true });
  inner.document.documentElement.addEventListener('mouseleave', end);
  inner.addEventListener('touchstart', touch, { passive: true });
  inner.addEventListener('touchmove', touch, { passive: true });
  inner.addEventListener('touchend', end);
  inner.addEventListener('touchcancel', end);
}

export default function PatternPreview({ pattern, shape, seed, title }) {
  const frame = useRef(null), latest = useRef({ pattern, shape, seed }), ready = useRef(false);

  const send = () => frame.current?.contentWindow.postMessage({ type: 'fur-pattern', ...latest.current }, location.origin);

  useEffect(() => {
    const receive = e => {
      if (e.source !== frame.current?.contentWindow || e.data?.type !== 'fur-ready') return;
      ready.current = true;
      relayPointer(frame.current);
      send();   // 로딩 중에 바꾼 값이 있을 수 있음
    };
    addEventListener('message', receive);
    return () => removeEventListener('message', receive);
  }, []);

  useEffect(() => {
    latest.current = { pattern, shape, seed };
    if (ready.current) send();
  }, [pattern, shape, seed]);

  return <iframe ref={frame} src="fur.html?preview" title={title} />;
}
