import Particles from '../effects/Particles.jsx';
import StarDust from '../effects/StarDust.jsx';
import NavBar from './NavBar.jsx';

// 모든 화면의 공통 틀: 밤하늘 배경 + 떠다니는 입자 + 별가루
export default function Screen({ className = '', nav = true, active, children }) {
  return (
    <section className={`screen ${className}`}>
      <Particles />
      {nav && <NavBar active={active} />}
      {children}
      <StarDust />
    </section>
  );
}
