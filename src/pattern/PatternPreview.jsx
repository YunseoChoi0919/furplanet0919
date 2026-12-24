// 만들기 화면의 털뭉치. fur.html(fur.js)을 끼워 넣어 바로 쓰다듬을 수 있고, 뽑은 무늬를 보내 입힘
import { useEffect, useRef } from 'react';

export default function PatternPreview({ pattern, title }) {
  const frame = useRef(null), latest = useRef(pattern), ready = useRef(false);

  const send = () => frame.current?.contentWindow.postMessage({ type: 'fur-pattern', pattern: latest.current }, location.origin);

  useEffect(() => {
    const receive = e => {
      if (e.source !== frame.current?.contentWindow || e.data?.type !== 'fur-ready') return;
      ready.current = true;
      if (latest.current) send();   // 준비되기 전에 고른 무늬가 있으면 보냄
    };
    addEventListener('message', receive);
    return () => removeEventListener('message', receive);
  }, []);

  useEffect(() => {
    latest.current = pattern;
    if (ready.current) send();
  }, [pattern]);

  return <iframe ref={frame} src="fur.html?preview" title={title} />;
}
