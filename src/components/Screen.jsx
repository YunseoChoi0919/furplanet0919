import Particles from '../effects/Particles.jsx';
import StarDust from '../effects/StarDust.jsx';
import NavBar from './NavBar.jsx';
import { t, toggleLang } from '../i18n.js';

// 모든 화면이 공통으로 쓰는 틀
export default function Screen({ className = '', nav = true, active, children }) {
  const isSplash = className === 'splash';   // 첫 화면에는 '처음으로' 버튼이 없음

  return (
    <section className={`screen ${className}${isSplash ? '' : ' has-home'}`}>
      <Particles />
      {nav && <NavBar active={active} />}
      {children}
      {!isSplash && <a className="home" href="#">{t('처음으로', 'Home')}</a>}
      <button type="button" className="lang" onClick={toggleLang} aria-label={t('Switch to English', '한국어로 바꾸기')}>{t('EN', '한')}</button>
      <StarDust />
    </section>
  );
}
