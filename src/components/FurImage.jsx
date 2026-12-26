import { useEffect, useState } from 'react';

// 갤러리에 보이는 털뭉치 그림.
// 화면 밖에 숨긴 iframe(fur.html?thumb) 하나한테 그려달라고 해서 이미지로 받아온다
const cache = new Map();     // 한 번 그린 건 다시 안 그림
const waiting = new Map();   // 그림을 기다리는 요청들
let ready, lastId = 0;

function openPainter() {
  ready ??= new Promise(resolve => {
    const frame = document.createElement('iframe');
    frame.src = 'fur.html?thumb';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed; left:-9999px; width:400px; height:400px; border:0';
    addEventListener('message', e => {
      if (e.source !== frame.contentWindow) return;
      if (e.data?.type === 'fur-ready') resolve(frame.contentWindow);
      if (e.data?.type === 'fur-thumb') {
        waiting.get(e.data.id)?.(e.data.url);
        waiting.delete(e.data.id);
      }
    });
    document.body.append(frame);
  });
  return ready;
}

function paint(key) {
  if (!cache.has(key)) {
    cache.set(key, openPainter().then(painter => new Promise(resolve => {
      const { pattern, shape, seed } = JSON.parse(key);
      const id = ++lastId;
      waiting.set(id, resolve);
      painter.postMessage({ type: 'fur-render', id, pattern, shape, seed }, location.origin);
    })));
  }
  return cache.get(key);
}

export default function FurImage({ settings, alt = '' }) {
  const [url, setUrl] = useState();
  const key = JSON.stringify(settings ?? {});
  useEffect(() => {
    let alive = true;
    paint(key).then(u => alive && setUrl(u));
    return () => { alive = false; };
  }, [key]);
  return <img src={url} alt={alt} style={url ? undefined : { visibility: 'hidden' }} />;
}
