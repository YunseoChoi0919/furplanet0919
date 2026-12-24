import { useEffect, useSyncExternalStore } from 'react';
import { getUser } from './auth.js';
import { useLang } from './i18n.js';
import Splash from './screens/Splash.jsx';
import Login from './screens/Login.jsx';
import Signup from './screens/Signup.jsx';
import Gallery from './screens/Gallery.jsx';
import Create from './screens/Create.jsx';
import LoginDialog from './components/LoginDialog.jsx';

// 화면 전환: 주소의 #이름
const subscribe = cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb); };
const getHash = () => location.hash.slice(1);
export const go = name => { location.hash = name; };

export default function App() {
  useLang(); // 언어가 바뀌면 다시 그림
  const hash = useSyncExternalStore(subscribe, getHash);
  useEffect(() => { scrollTo(0, 0); }, [hash]);

  if (hash === 'login') return <Login />;
  if (hash === 'signup') return <Signup />;
  const editId = Number(hash.match(/^edit-(\d+)$/)?.[1]) || null; // #edit-번호 : 내 털뭉치 수정
  if (['gallery', 'my', 'create'].includes(hash) || editId) {
    // 갤러리는 아이디 없이도 구경 가능. 구경 중에 MY나 만들기를 누르면 갤러리 위에 팝업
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
