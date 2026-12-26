import { useState } from 'react';

// 배경에 떠다니는 동그란 먼지들
const COUNT = 28;
const COLORS = ['#fff6ec', '#d9a596', '#b3a9c4', '#a3bdb2'];
const rand = (a, b) => a + Math.random() * (b - a);

const makeParticle = () => {
  const size = 2 + Math.random() ** 2 * 7;   // 2~9px, 작은 게 더 많음
  const duration = rand(9, 20);
  return {
    left: `${rand(0, 100)}%`,
    top: `${rand(0, 100)}%`,
    width: size,
    height: size,
    background: COLORS[Math.floor(Math.random() * COLORS.length)],
    filter: size > 6 ? 'blur(1px)' : 'none',
    '--alpha': rand(0.12, 0.45),
    '--dx': `${rand(-35, 35)}px`,
    '--dy': `${rand(-55, 25)}px`,
    animationDuration: `${duration}s`,
    animationDelay: `${-rand(0, duration)}s`,   // 시작 시점을 다르게
  };
};

export default function Particles() {
  const [particles] = useState(() => Array.from({ length: COUNT }, makeParticle));
  return (
    <div className="particles" aria-hidden="true">
      {particles.map((style, i) => <span key={i} style={style} />)}
    </div>
  );
}
