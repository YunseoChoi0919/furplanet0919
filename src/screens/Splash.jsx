import { useState } from 'react';
import { go } from '../App.jsx';
import LetterDialog from '../components/LetterDialog.jsx';
import Planet from '../planet/Planet.jsx';
import Screen from '../components/Screen.jsx';
import Sprinkle from '../effects/Sprinkle.jsx';
import './Splash.css';
import { getUser } from '../auth.js';
import { t } from '../i18n.js';

export default function Splash() {
  const [letterOpen, setLetterOpen] = useState(false);

  return (
    <Screen className="splash" nav={false}>
      <Sprinkle />
      <button type="button" className="letter-button" aria-label={t('편지 열기', 'Open letter')} onClick={() => setLetterOpen(true)}>
        <img src="images/love-letter.svg" alt="" />
      </button>
      {letterOpen && <LetterDialog onClose={() => setLetterOpen(false)} />}
      <div className="center">
        <Planet />
        <div className="container">
          <h1>{t('털뭉치 행성', 'Fur Planet')}</h1>
          <p className="subtitle">{t('쓰다듬고 싶은 날, 털뭉치 행성으로!', 'A little planet for the fur you miss')}</p>
          <button className="primary full" onClick={() => go(getUser() ? 'gallery' : 'login')}>{t('시작하기', 'Start')}</button>
        </div>
      </div>
    </Screen>
  );
}
