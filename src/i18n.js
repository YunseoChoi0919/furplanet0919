// 한/영 전환. 화면에 보이는 글자는 t('한국어', 'English')로 쓴다
import { useSyncExternalStore } from 'react';

const KEY = 'furLang';   // public/fur.js에서도 같은 키를 씀
let lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'ko';
document.documentElement.lang = lang;
const listeners = new Set();

export const t = (ko, en) => (lang === 'en' ? en : ko);

export function toggleLang() {
  lang = lang === 'en' ? 'ko' : 'en';
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  listeners.forEach(notify => notify());
}

// App에서 부르면 언어를 바꿀 때 화면이 다시 그려짐
const subscribe = notify => { listeners.add(notify); return () => listeners.delete(notify); };
export const useLang = () => useSyncExternalStore(subscribe, () => lang);
