import { useEffect, useState } from 'react';
import { api, connectSocket, rupees } from '../api.js';

const CATS = { base: 'Pizza bases', sauce: 'Sauces', cheese: 'Cheeses', veggie: 'Vegetables' };

function Row({ item, onSaved }) {
  const [stock, setStock] = useState(item.stock);
  const [threshold, setThreshold] = useState(item.threshold);
  const [msg, setMsg] = useState('');
  const low = item.stock < item.threshold;
  const save = async () => {
    try { onSaved(await api('/inventory/' + item._id, { method: 'PATCH', body: { stock, threshold } })); setMsg('Saved'); }
    catch (e) { setMsg(e.message); }
    setTimeout(() => setMsg(''), 2000);
  };
  return (
    <tr className={low ? 'low' : ''}>
      <td>{item.name} {low && <span className="badge">Low</span>}</td>
      <td className="num">{item.stock}</td>
      <td><input type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} aria-label={`New stock for ${item.name}`} /></td>
      <td><input type="number" min="0" value={threshold} onChange={e => setThreshold(e.target.value)} aria-label={`Alert threshold for ${item.name}`} /></td>
      <td><button className="btn small" onClick={save}>Save</button> <span className="muted">{msg}</span></td>
    </tr>
  );
}

export function Inventory() {
  const [items, setItems] = useState([]);
  useEffect(() => { api('/inventory').then(setItems); }, []);
  const replace = u => setItems(list => list.map(i => (i._id === u._id ? u : i)));
  return (
    <>
      <h1>Inventory</h1>
      <p className="muted">An email goes to the admin when stock drops below the alert threshold.</p>
      {Object.entries(CATS).map(([cat, label]) => (
        <section key={cat}>
          <h2>{label}</h2>
          <div className="scroll">
            <table>
              <thead><tr><th>Item</th><th className="num">In stock</th><th>Set stock</th><th>Alert below</th><th></th></tr></thead>
              <tbody>{items.filter(i => i.category === cat).map(i => <Row key={i._id + i.stock + i.threshold} item={i} onSaved={replace} />)}</tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export function Orders() {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    api('/orders').then(setOrders);
    const s = connectSocket();
    s.on('order:new', o => setOrders(list => [o, ...list.filter(x => x._id !== o._id)]));
    return () => s.disconnect();
  }, []);
  const setStatus = async (id, status) => {
    const u = await api(`/orders/${id}/status`, { method: 'PATCH', body: { status } });
    setOrders(list => list.map(o => (o._id === id ? u : o)));
  };
  return (
    <>
      <h1>Orders</h1>
      {!orders.length && <p className="muted">No paid orders yet. New orders appear here as they come in.</p>}
      <div className="scroll">
        {!!orders.length && (
          <table>
            <thead><tr><th>Customer</th><th>Pizza</th><th className="num">Total</th><th>Placed</th><th>Status</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o._id}>
                  <td>{o.user?.name}<br /><span className="muted">{o.user?.email}</span></td>
                  <td>{o.name} × {o.quantity}<br /><span className="muted">{o.ingredients.map(i => i.name).join(', ')}</span></td>
                  <td className="num">{rupees(o.total)}</td>
                  <td>{new Date(o.createdAt).toLocaleString()}</td>
                  <td>
                    <select value={o.status} onChange={e => setStatus(o._id, e.target.value)} aria-label="Order status">
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
