import { useEffect, useSyncExternalStore } from 'react';
import { getUser } from './auth.js';
import { useLang } from './i18n.js';
import Splash from './screens/Splash.jsx';
import Login from './screens/Login.jsx';
import Signup from './screens/Signup.jsx';
import Gallery from './screens/Gallery.jsx';
import Create from './screens/Create.jsx';
import LoginDialog from './components/LoginDialog.jsx';

// 주소 뒤의 #이름으로 화면을 바꿈
const subscribe = cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb); };
const getHash = () => location.hash.slice(1);
export const go = name => { location.hash = name; };

export default function App() {
  useLang();
  const hash = useSyncExternalStore(subscribe, getHash);
  useEffect(() => { scrollTo(0, 0); }, [hash]);

  if (hash === 'login') return <Login />;
  if (hash === 'signup') return <Signup />;
  // #edit-12 처럼 뒤에 번호가 붙으면 수정 화면
  const editId = hash.startsWith('edit-') ? Number(hash.slice(5)) || null : null;
  if (['gallery', 'my', 'create'].includes(hash) || editId) {
    // 갤러리는 로그인 없이 볼 수 있음. MY나 만들기는 로그인하라는 팝업을 띄움
    const blocked = hash !== 'gallery' && !getUser();
    if (hash === 'create' && !blocked) return <Create key="new" />;
    if (editId && !blocked) return <Create key={editId} editId={editId} />;
    const mine = hash === 'my' && !blocked;
    return (
      <>
        <Gallery key={mine ? 'my' : 'gallery'} onlyMine={mine} />
        {blocked && <LoginDialog />}
      </>
    );
  }
  return <Splash />;
}
