import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { PizzaArt, HERO } from '../Pizza.jsx';

function Card({ title, children }) {
  return (
    <main className="auth">
      <div className="side">
        <PizzaArt {...HERO} className="side-pizza" label="A freshly baked pizza" />
        <h2>Corner Slice</h2>
        <p>Fresh pizza, built your way.</p>
      </div>
      <div className="formwrap">
        <div className="card">
          <h1>{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

function useForm() {
  const [f, setF] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const on = k => e => setF({ ...f, [k]: e.target.value });
  return { f, on, msg, setMsg, err, setErr };
}

const Feedback = ({ msg, err }) => (
  <>{err && <p className="err" role="alert">{err}</p>}{msg && <p className="ok">{msg}</p>}</>
);

export function Login({ admin }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const { f, on, err, setErr } = useForm();
  const submit = async e => {
    e.preventDefault(); setErr('');
    try {
      login(await api(admin ? '/auth/admin/login' : '/auth/login', { method: 'POST', body: f }));
      nav(admin ? '/admin' : '/');
    } catch (x) { setErr(x.message); }
  };
  return (
    <Card title={admin ? 'Admin sign in' : 'Welcome back'}>
      <form onSubmit={submit}>
        <label>Email<input type="email" required onChange={on('email')} /></label>
        <label>Password<input type="password" required onChange={on('password')} /></label>
        <Feedback err={err} />
        <button className="btn">Sign in</button>
      </form>
      {!admin && <p className="links"><Link to="/forgot">Forgot password?</Link><Link to="/register">Create an account</Link></p>}
    </Card>
  );
}

export function Register() {
  const { f, on, msg, setMsg, err, setErr } = useForm();
  const submit = async e => {
    e.preventDefault(); setErr(''); setMsg('');
    try { setMsg((await api('/auth/register', { method: 'POST', body: f })).message); } catch (x) { setErr(x.message); }
  };
  return (
    <Card title="Create your account">
      <form onSubmit={submit}>
        <label>Name<input required onChange={on('name')} /></label>
        <label>Email<input type="email" required onChange={on('email')} /></label>
        <label>Password (6+ characters)<input type="password" minLength={6} required onChange={on('password')} /></label>
        <Feedback msg={msg} err={err} />
        <button className="btn">Create account</button>
      </form>
      <p className="links"><Link to="/login">I already have an account</Link></p>
    </Card>
  );
}

export function Verify() {
  const { token } = useParams();
  const [state, setState] = useState({ msg: 'Verifying your email…', ok: null });
  useEffect(() => {
    api('/auth/verify/' + token).then(d => setState({ msg: d.message, ok: true })).catch(e => setState({ msg: e.message, ok: false }));
  }, [token]);
  return (
    <Card title="Email verification">
      <p className={state.ok === false ? 'err' : 'ok'}>{state.msg}</p>
      <Link className="btn" to="/login">Go to sign in</Link>
    </Card>
  );
}

export function Forgot() {
  const { f, on, msg, setMsg, err, setErr } = useForm();
  const submit = async e => {
    e.preventDefault(); setErr(''); setMsg('');
    try { setMsg((await api('/auth/forgot', { method: 'POST', body: f })).message); } catch (x) { setErr(x.message); }
  };
  return (
    <Card title="Reset your password">
      <form onSubmit={submit}>
        <label>Email<input type="email" required onChange={on('email')} /></label>
        <Feedback msg={msg} err={err} />
        <button className="btn">Send reset link</button>
      </form>
      <p className="links"><Link to="/login">Back to sign in</Link></p>
    </Card>
  );
}

export function Reset() {
  const { token } = useParams();
  const nav = useNavigate();
  const { f, on, msg, setMsg, err, setErr } = useForm();
  const submit = async e => {
    e.preventDefault(); setErr('');
    try { setMsg((await api('/auth/reset/' + token, { method: 'POST', body: f })).message); setTimeout(() => nav('/login'), 1500); }
    catch (x) { setErr(x.message); }
  };
  return (
    <Card title="Choose a new password">
      <form onSubmit={submit}>
        <label>New password<input type="password" minLength={6} required onChange={on('password')} /></label>
        <Feedback msg={msg} err={err} />
        <button className="btn">Save password</button>
      </form>
    </Card>
  );
}
