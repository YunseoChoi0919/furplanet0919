import { useState } from 'react';
import { t } from '../i18n.js';

export default function NavBar({ active }) {
  // 화면을 옮길 때마다 위성이 처음 자리로 돌아가서, 현재 시간으로 위치를 맞춰줌 (한 바퀴 4초)
  const [orbit] = useState(() => `-${Date.now() % 4000}ms`);

  const link = (name, label, extra = '') => {
    const isOn = active === name;
    return (
      <a href={`#${name}`} className={`${extra} ${isOn ? 'on' : ''}`.trim()} aria-current={isOn ? 'page' : undefined}>
        {label}
      </a>
    );
  };

  return (
    <nav className="topbar" style={{ '--orbit': orbit }}>
      {link('gallery', 'Galaxy')}
      {link('my', 'MY')}
      {link('create', t('털뭉치 행성 만들기', 'New Planet'), 'make')}
    </nav>
  );
}
