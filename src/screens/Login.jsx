import { useState } from 'react';
import Screen from '../components/Screen.jsx';
import { go } from '../App.jsx';
import { login } from '../auth.js';

export default function Login() {
  const [id, setId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setMessage(await login(id.trim()));
    setBusy(false);
  };
  return (
    <Screen nav={false}>
      <div className="center">
        <img className="mini-planet" src="images/fur-ball.png" alt="" />
        <h2 className="need-login">내 털뭉치를 만들려면<br />로그인이 필요해요.</h2>
        <form className="stack row" onSubmit={submit}>
          <input value={id} onChange={e => setId(e.target.value)} placeholder="아이디 입력" autoComplete="off" required />
          <button className="primary" type="submit" disabled={busy}>GO!</button>
        </form>
        {message && <p className="message" role="alert">{message}</p>}
        <div className="links">
          <button className="link" onClick={() => go('gallery')}>로그인 없이 구경하기</button>
          <button className="link" onClick={() => go('signup')}>아이디 만들기</button>
        </div>
      </div>
    </Screen>
  );
}
