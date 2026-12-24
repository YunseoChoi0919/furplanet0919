// 언어 전환(한국어/영어). 화면 글자는 t('한국어', 'English')로 씀
import { useSyncExternalStore } from 'react';

const KEY = 'furLang';                 // public/fur.js도 같은 이름을 씀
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

// App에서 한 번 부르면, 언어가 바뀔 때 화면 전체가 다시 그려짐 (입력하던 내용은 유지)
const subscribe = notify => { listeners.add(notify); return () => listeners.delete(notify); };
export const useLang = () => useSyncExternalStore(subscribe, () => lang);
