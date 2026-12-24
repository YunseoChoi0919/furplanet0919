import { t } from '../i18n.js';
import { useState } from 'react';
// 상단 메뉴. 현재 화면의 버튼 뒤에 빛이 번진다
const ITEMS = [['gallery', 'Galaxy'], ['my', 'MY'], ['create', ['털뭉치 행성 만들기', 'New Planet']]];

export default function NavBar({ active }) {
  // 메뉴가 새로 그려져도 위성이 처음으로 돌아가지 않게, 시계를 기준으로 궤도(4초) 위의 위치를 정함
  const [orbit] = useState(() => `-${Date.now() % 4000}ms`);
  return (
    <nav className="topbar" style={{ '--orbit': orbit }}>
      {ITEMS.map(([name, label]) => (
        <a key={name} href={`#${name}`} className={[name === 'create' && 'make', active === name && 'on'].filter(Boolean).join(' ')} aria-current={active === name ? 'page' : undefined}>{Array.isArray(label) ? t(...label) : label}</a>
      ))}
    </nav>
  );
}
