'use client';
import { useEffect, useState } from 'react';

type Item = { name: string; opts: { size: number; milk: number; sweet: number; shot: boolean } };
type Order = { id: string; status: string; total: number; pickupCode: string; items: Item[] };
type Cfg = { outlets: { id: string; name: string; city: string }[]; sizes: { label: string }[]; milks: { label: string }[]; sweets: string[] };

const NEXT: Record<string, [string, string]> = {
  paid: ['brewing', 'Start brewing'],
  brewing: ['ready', 'Mark ready'],
  ready: ['picked_up', 'Picked up'],
};

// Store tablet view. Production: add staff login, sound alert on new orders, and stock toggles.
export default function Store() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [outlet, setOutlet] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => { fetch('/api/menu').then((r) => r.json()).then((c: Cfg) => { setCfg(c); setOutlet(c.outlets[0].id); }); }, []);
  useEffect(() => {
    if (!outlet) return;
    const load = () => fetch('/api/orders?outlet=' + outlet).then((r) => r.json()).then(setOrders);
    load();
    const i = setInterval(load, 2000);
    return () => clearInterval(i);
  }, [outlet]);

  const move = async (id: string, status: string) => {
    await fetch('/api/orders/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    setOrders((os) => os.filter((o) => o.id !== id || status !== 'picked_up'));
  };

  if (!cfg) return <div id="app"><p>Loading…</p></div>;
  return (
    <div id="app">
      <div className="top"><div className="logo disp">store<i>.</i></div><div className="chip">{orders.length} live</div></div>
      <div className="pills">{cfg.outlets.map((o) => <button key={o.id} className={`pill${o.id === outlet ? ' on' : ''}`} onClick={() => setOutlet(o.id)}>{o.name}, {o.city}</button>)}</div>
      <h2 className="sec">Order queue</h2>
      {orders.length === 0 && <p style={{ color: 'var(--mut)' }}>No live orders. Place one from the customer app.</p>}
      {orders.map((o) => (
        <div key={o.id} className="card qcard">
          <h3>{o.id} · code {o.pickupCode}</h3>
          {o.items.map((it, i) => (
            <div key={i}>{it.name}, {cfg.sizes[it.opts.size].label}, {cfg.milks[it.opts.milk].label}, {cfg.sweets[it.opts.sweet]} sweet{it.opts.shot ? ', extra shot' : ''}</div>
          ))}
          <div style={{ margin: '8px 0', fontWeight: 600 }}>Status: {o.status} · ₹{o.total}</div>
          {NEXT[o.status] && <button className="btn" onClick={() => move(o.id, NEXT[o.status][0])}>{NEXT[o.status][1]}</button>}
        </div>
      ))}
    </div>
  );
}
