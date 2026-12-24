import Particles from '../effects/Particles.jsx';
import StarDust from '../effects/StarDust.jsx';

// 모든 화면의 공통 틀: 밤하늘 배경 + 떠다니는 입자 + 별가루
export default function Screen({ className = '', children }) {
  return (
    <section className={`screen ${className}`}>
      <Particles />
      {children}
      <StarDust />
    </section>
  );
}
