// 만들기 화면의 털뭉치. fur.html(fur.js)을 끼워 넣어 바로 쓰다듬을 수 있고, 뽑은 무늬를 보내 입힘
import { useEffect, useRef } from 'react';

// 털 위에서의 마우스·손가락 위치를 앱 화면의 별가루(StarDust)에 알려 줌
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
      send();   // 준비되기 전에 고른 값이 있을 수 있으므로 보냄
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
