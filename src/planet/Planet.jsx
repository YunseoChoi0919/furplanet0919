import { useEffect, useRef } from 'react';
import { initPlanet } from './planetScene.js';
import { t } from '../i18n.js';

// 첫 화면의 털 행성. 움직이는 부분은 planetScene.js
export default function Planet() {
  const ref = useRef(null);
  useEffect(() => {
    const holder = ref.current;
    const cleanup = initPlanet(holder);
    return () => { cleanup(); holder.replaceChildren(); };
  }, []);
  return <div id="planet" ref={ref} role="img" aria-label={t('털 행성 둘레를 걷는 강아지와 고양이', 'A dog and a cat walking around a fur planet')} />;
}
