// 상단 메뉴. 현재 화면의 버튼 뒤에 빛이 번진다
const ITEMS = [['gallery', '갤러리'], ['my', 'MY'], ['create', '털뭉치 만들기']];

export default function NavBar({ active }) {
  return (
    <nav className="topbar">
      {ITEMS.map(([name, label]) => (
        <a key={name} href={`#${name}`} className={[name === 'create' && 'make', active === name && 'on'].filter(Boolean).join(' ')} aria-current={active === name ? 'page' : undefined}>{label}</a>
      ))}
    </nav>
  );
}
