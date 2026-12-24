import { useState } from 'react';
import Screen from '../components/Screen.jsx';
import { go } from '../App.jsx';
import { signup } from '../auth.js';

export default function Signup() {
  const [id, setId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setMessage(await signup(id.trim()));
    setBusy(false);
  };
  return (
    <Screen nav={false}>
      <div className="center">
        <img className="mini-planet rolling" src="images/fur-ball.png" alt="" />
        <h2>아이디 만들기</h2>
        <form className="stack row" onSubmit={submit}>
          <input value={id} onChange={e => setId(e.target.value)} placeholder="사용할 아이디" autoComplete="off" required />
          <button className="primary" type="submit" disabled={busy}>GO!</button>
        </form>
        {message && <p className="message" role="alert">{message}</p>}
        <button className="link" onClick={() => go('login')}>← 이전으로</button>
      </div>
    </Screen>
  );
}
