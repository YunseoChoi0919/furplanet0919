import { t, toggleLang } from '../i18n.js';
import Particles from '../effects/Particles.jsx';
import StarDust from '../effects/StarDust.jsx';
import NavBar from './NavBar.jsx';

// 모든 화면의 공통 틀: 밤하늘 배경 + 떠다니는 입자 + 별가루
// 첫 화면이 아니면 우하단에 '처음으로' 버튼이 붙음
export default function Screen({ className = '', nav = true, active, children }) {
  return (
    <section className={`screen ${className}${className.includes('splash') ? '' : ' has-home'}`}>
      <Particles />
      {nav && <NavBar active={active} />}
      {children}
      {!className.includes('splash') && <a className="home" href="#">{t('처음으로', 'Home')}</a>}
      <button type="button" className="lang" onClick={toggleLang} aria-label={t('Switch to English', '한국어로 바꾸기')}>{t('EN', '한')}</button>
      <StarDust />
    </section>
  );
}
