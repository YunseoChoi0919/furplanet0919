import { useEffect, useState } from 'react';

// fur.js가 그린 털뭉치의 정지 그림. 숨긴 iframe에서 한 번만 그려 모든 곳에서 재사용
// TODO: 커스터마이징 값(settings)이 생기면 털뭉치마다 다르게 그리기
let cached;

function renderFur() {
  cached ??= new Promise(resolve => {
    const frame = document.createElement('iframe');
    frame.src = 'fur.html?thumb';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed; left:-9999px; width:400px; height:400px; border:0';
    const receive = e => {
      if (e.source !== frame.contentWindow || e.data?.type !== 'fur-thumb') return;
      removeEventListener('message', receive);
      frame.remove();
      resolve(e.data.url);
    };
    addEventListener('message', receive);
    document.body.append(frame);
  });
  return cached;
}

export default function FurImage({ alt = '' }) {
  const [url, setUrl] = useState();
  useEffect(() => {
    let alive = true;
    renderFur().then(u => alive && setUrl(u));
    return () => { alive = false; };
  }, []);
  return <img src={url} alt={alt} style={url ? undefined : { visibility: 'hidden' }} />;
}
