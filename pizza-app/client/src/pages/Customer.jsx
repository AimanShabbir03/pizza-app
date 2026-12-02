import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, connectSocket, rupees } from '../api.js';
import { useAuth } from '../auth.jsx';
import { PizzaArt, CRUST, SAUCE, CHEESE, EMOJI, HERO } from '../Pizza.jsx';

const STEPS = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

function Tracker({ status }) {
  const i = STEPS.indexOf(status);
  return (
    <ol className="track" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, k) => <li key={s} className={k < i ? 'done' : k === i ? 'now' : ''}>{s}</li>)}
    </ol>
  );
}

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Shows a real photo if the file exists in client/public/pizzas, otherwise the drawn pizza
function Photo({ src, alt, className, fallback }) {
  const [bad, setBad] = useState(false);
  return bad ? fallback : <img src={src} alt={alt} className={className} onError={() => setBad(true)} />;
}

const unitPrice = p => [p.base, p.sauce, p.cheese, ...p.veggies].reduce((s, i) => s + i.price, 0);
const part = (o, c) => o.ingredients.find(i => i.category === c);

export function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [pizzas, setPizzas] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api('/inventory/pizzas').then(setPizzas);
    api('/orders/mine').then(setOrders);
    const s = connectSocket(); // live status updates
    s.on('order:update', ({ id, status }) => setOrders(o => o.map(x => (x._id === id ? { ...x, status } : x))));
    return () => s.disconnect();
  }, []);

  const order = p => nav('/summary', { state: { name: p.name, base: p.base, sauce: p.sauce, cheese: p.cheese, veggies: p.veggies } });

  return (
    <>
      <section className="hero">
        <div>
          <p className="hello">Hi {user.name}</p>
          <h1>Hot, cheesy and made your way.</h1>
          <p className="lead">Pick a favourite or build your own pizza, pay online and follow it from the kitchen to your door.</p>
          <div className="cta">
            <a className="btn light" href="#menu">See the menu</a>
            <Link className="btn outline" to="/build">Build your own</Link>
          </div>
        </div>
        <Photo src="/pizzas/hero.jpg" alt="Fresh pizza" className="hero-photo"
          fallback={<PizzaArt {...HERO} className="hero-pizza" label="A pizza with tomato, mushroom, capsicum and olives" />} />
      </section>

      <section id="menu">
        <h2>Our pizzas</h2>
        <div className="grid">
          {pizzas.map(p => (
            <article className="tile" key={p._id}>
              <div className="pic">
                <Photo src={p.image || `/pizzas/${slug(p.name)}.jpg`} alt={p.name} className="photo" fallback={<PizzaArt {...p} label={p.name} />} />
              </div>
              <div className="body">
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <div className="row">
                  <strong className="price">{rupees(unitPrice(p))}</strong>
                  <button className="btn small" onClick={() => order(p)}>Order now</button>
                </div>
              </div>
            </article>
          ))}
          <article className="tile build">
            <div className="body">
              <h3>Build your own</h3>
              <p>Choose the base, sauce, cheese and vegetables. Watch your pizza take shape as you pick.</p>
              <Link className="btn light small" to="/build">Start building</Link>
            </div>
          </article>
        </div>
      </section>

      <section>
        <h2>Your orders</h2>
        {!orders.length && <p className="muted">No orders yet. Pick a pizza above and it will show up here.</p>}
        {orders.map(o => (
          <article className="order" key={o._id}>
            <PizzaArt className="mini" base={part(o, 'base')} sauce={part(o, 'sauce')} cheese={part(o, 'cheese')} veggies={o.ingredients.filter(i => i.category === 'veggie')} label={o.name} />
            <div className="info">
              <div className="row"><strong>{o.name} × {o.quantity}</strong><span className="price">{rupees(o.total)}</span></div>
              <p className="muted">{o.ingredients.map(i => i.name).join(', ')}</p>
              <Tracker status={o.status} />
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

const BUILD = [
  { key: 'base', title: 'Choose your base', short: 'Base' },
  { key: 'sauce', title: 'Pick a sauce', short: 'Sauce' },
  { key: 'cheese', title: 'Choose a cheese', short: 'Cheese' },
  { key: 'veggie', title: 'Add vegetables (pick one or more)', short: 'Vegetables' },
];

const swatch = i => i.category === 'veggie'
  ? <span className="emo" aria-hidden="true">{EMOJI[i.name] || '🥬'}</span>
  : <span className="dot" aria-hidden="true" style={{ background: ({ base: CRUST, sauce: SAUCE, cheese: CHEESE })[i.category][i.name] || '#ddd' }} />;

export function Builder() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState({ base: null, sauce: null, cheese: null, veggie: [] });
  useEffect(() => { api('/inventory/public').then(setItems); }, []);

  const { key, title } = BUILD[step];
  const multi = key === 'veggie';
  const isSel = i => (multi ? sel.veggie.some(v => v._id === i._id) : sel[key]?._id === i._id);
  const pick = i => setSel(s => multi
    ? { ...s, veggie: isSel(i) ? s.veggie.filter(v => v._id !== i._id) : [...s.veggie, i] }
    : { ...s, [key]: i });
  const ready = multi ? sel.veggie.length > 0 : !!sel[key];
  const unit = [sel.base, sel.sauce, sel.cheese, ...sel.veggie].filter(Boolean).reduce((s, i) => s + i.price, 0);
  const next = () => step < 3
    ? setStep(step + 1)
    : nav('/summary', { state: { name: 'Custom pizza', base: sel.base, sauce: sel.sauce, cheese: sel.cheese, veggies: sel.veggie } });

  return (
    <>
      <h1>Build your pizza</h1>
      <div className="builder">
        <div>
          <ol className="steps">
            {BUILD.map((b, k) => <li key={b.key} className={k < step ? 'done' : k === step ? 'now' : ''}>{b.short}</li>)}
          </ol>
          <h2 className="step-title">{title}</h2>
          <div className="opts">
            {items.filter(i => i.category === key).map(i => (
              <button key={i._id} disabled={!i.inStock} aria-pressed={isSel(i)} className={'opt' + (isSel(i) ? ' sel' : '')} onClick={() => pick(i)}>
                {swatch(i)}
                <span className="t"><span>{i.name}</span><small>{i.inStock ? '+ ' + rupees(i.price) : 'Sold out'}</small></span>
              </button>
            ))}
          </div>
          <div className="row actions">
            <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
            <button className="btn" disabled={!ready} onClick={next}>{step < 3 ? 'Next' : 'Review order'}</button>
          </div>
        </div>
        <aside className="preview">
          <PizzaArt base={sel.base} sauce={sel.sauce} cheese={sel.cheese} veggies={sel.veggie} label="Your pizza so far" />
          <p className="muted">Your pizza so far</p>
          <strong className="price">{rupees(unit)}</strong>
        </aside>
      </div>
    </>
  );
}

export function Summary() {
  const { state } = useLocation();
  const { user } = useAuth();
  const nav = useNavigate();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [demo, setDemo] = useState(null);
  if (!state) return <Navigate to="/" replace />;

  const unit = unitPrice(state);
  const pay = async () => {
    setBusy(true); setErr('');
    try {
      const d = await api('/orders/checkout', { method: 'POST', body: {
        name: state.name, base: state.base._id, sauce: state.sauce._id, cheese: state.cheese._id,
        veggies: state.veggies.map(v => v._id), quantity: qty,
      } });
      if (d.demo) { setDemo(d); return; } // demo payment popup
      const rz = new window.Razorpay({
        key: d.key, amount: d.amount, currency: 'INR', order_id: d.razorpayOrderId,
        name: 'Corner Slice', description: `${state.name} × ${qty}`,
        prefill: { name: user.name, email: user.email }, theme: { color: '#E8461E' },
        handler: async r => {
          try { await api('/orders/verify', { method: 'POST', body: { orderId: d.orderId, ...r } }); nav('/', { replace: true }); }
          catch (x) { setErr(x.message); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', () => { setErr('Payment failed. Try again.'); setBusy(false); });
      rz.open();
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  const demoSuccess = async () => {
    try { await api('/orders/verify', { method: 'POST', body: { orderId: demo.orderId, demo: true } }); nav('/', { replace: true }); }
    catch (x) { setErr(x.message); setBusy(false); setDemo(null); }
  };
  const demoFail = () => { setDemo(null); setBusy(false); setErr('Payment failed. Try again.'); };

  return (
    <>
      <h1>Order summary</h1>
      <div className="summary">
        <PizzaArt {...state} className="sum-pizza" label={state.name} />
        <div className="card wide">
          <h2>{state.name}</h2>
          <table>
            <tbody>
              {[state.base, state.sauce, state.cheese, ...state.veggies].map(i => (
                <tr key={i._id}><td>{i.name} <span className="muted">({i.category === 'veggie' ? 'vegetable' : i.category})</span></td><td className="num">{rupees(i.price)}</td></tr>
              ))}
              <tr><td><strong>Price per pizza</strong></td><td className="num"><strong>{rupees(unit)}</strong></td></tr>
            </tbody>
          </table>
          <div className="row">
            <span>Quantity</span>
            <span className="qty">
              <button className="btn ghost small" disabled={qty <= 1} onClick={() => setQty(qty - 1)} aria-label="Fewer">−</button>
              <b>{qty}</b>
              <button className="btn ghost small" disabled={qty >= 10} onClick={() => setQty(qty + 1)} aria-label="More">+</button>
            </span>
          </div>
          <h2 className="total">Total {rupees(unit * qty)}</h2>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn block" disabled={busy} onClick={pay}>{busy ? 'Opening payment…' : `Pay ${rupees(unit * qty)}`}</button>
        </div>
      </div>
      {demo && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Demo payment">
          <div className="card">
            <h2>Demo payment</h2>
            <p className="muted">This is a practice payment. No real money is used.</p>
            <p><strong>{rupees(demo.amount / 100)}</strong> for {state.name} × {qty}</p>
            <div className="row actions">
              <button className="btn ghost" onClick={demoFail}>Fail</button>
              <button className="btn" onClick={demoSuccess}>Success</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
