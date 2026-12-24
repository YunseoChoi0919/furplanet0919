import { t } from '../i18n.js';
import { useEffect, useRef } from 'react';
import { initPlanet } from './planetScene.js';

// 털 행성과 강아지·고양이. 애니메이션은 planetScene.js가 SVG를 직접 움직인다
export default function Planet() {
  const ref = useRef(null);
  useEffect(() => {
    const holder = ref.current;
    const cleanup = initPlanet(holder);
    return () => { cleanup(); holder.replaceChildren(); };
  }, []);
  return <div id="planet" ref={ref} role="img" aria-label={t('털 행성 둘레를 걷는 강아지와 고양이', 'A dog and a cat walking around a fur planet')} />;
}
