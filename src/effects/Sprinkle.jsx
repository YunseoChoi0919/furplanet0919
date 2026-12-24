import { useState } from 'react';

// 옅게 흩뿌려져 둥실둥실 떠 있는 별가루
const COUNT = 60;
const OPACITY = 0.45; // 가장 진한 별의 진하기 (0~1)
const COLORS = ['#fff6ec', '#d9a596', '#b3a9c4'];
const rand = (a, b) => a + Math.random() * (b - a);

const makeDust = () => {
  const size = 2 + Math.random() ** 2 * 6;
  const duration = rand(3, 7); // 한 번 떠올랐다 내려오는 절반 시간(초)
  return {
    left: `${rand(0, 100)}%`,
    top: `${rand(0, 100)}%`,
    width: size,
    height: size,
    background: COLORS[Math.floor(Math.random() * COLORS.length)],
    '--alpha': rand(0.3, 1) * OPACITY,
    '--sway': `${rand(-18, 18)}px`,
    '--lift': `${rand(8, 28) * (Math.random() < 0.5 ? -1 : 1)}px`,
    '--spin': `${rand(-60, 60)}deg`,
    animationDuration: `${duration}s`,
    animationDelay: `${-rand(0, duration * 2)}s`,
  };
};

export default function Sprinkle() {
  const [dust] = useState(() => Array.from({ length: COUNT }, makeDust));
  return (
    <div className="sprinkle" aria-hidden="true">
      {dust.map((style, i) => <span key={i} style={style} />)}
    </div>
  );
}
