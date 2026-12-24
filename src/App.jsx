import { useEffect, useState, useSyncExternalStore } from 'react';
import { getUser } from './auth.js';
import Splash from './screens/Splash.jsx';
import Login from './screens/Login.jsx';
import Signup from './screens/Signup.jsx';
import Gallery from './screens/Gallery.jsx';
import Create from './screens/Create.jsx';

// 화면 전환: 주소의 #이름
const subscribe = cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb); };
const getHash = () => location.hash.slice(1);
export const go = name => { location.hash = name; };

export default function App() {
  const hash = useSyncExternalStore(subscribe, getHash);
  const [onlyMine, setOnlyMine] = useState(false);
  useEffect(() => { scrollTo(0, 0); }, [hash]);

  if (hash === 'login') return <Login />;
  if (hash === 'signup') return <Signup />;
  if (hash === 'gallery' && getUser()) return <Gallery onlyMine={onlyMine} onToggle={() => setOnlyMine(v => !v)} />;
  if (hash === 'create' && getUser()) return <Create />;
  return <Splash />;
}
