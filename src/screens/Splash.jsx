import { go } from '../App.jsx';
import Planet from '../planet/Planet.jsx';
import Screen from '../components/Screen.jsx';
import Sprinkle from '../effects/Sprinkle.jsx';
import './Splash.css';

export default function Splash() {
  return (
    <Screen className="splash" nav={false}>
      <Sprinkle />
      <div className="center">
        <Planet />
        <div className="container">
          <h1>털뭉치 행성</h1>
          <p className="subtitle">쓰다듬고 싶은 날, 너의 행성으로!</p>
          <button className="primary full" onClick={() => go('login')}>시작하기</button>
        </div>
      </div>
    </Screen>
  );
}
