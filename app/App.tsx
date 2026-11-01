'use client';
import { useCallback, useEffect, useState } from 'react';

type MenuItem = { id: number; name: string; desc: string; price: number; color: string; emoji: string };
type Opt = { label: string; delta: number };
type Cfg = {
  menu: MenuItem[]; sizes: Opt[]; milks: Opt[]; sweets: string[]; shotPrice: number;
  outlets: { id: string; name: string; city: string }[]; levels: string[]; xpPerLevel: number;
  drop: { menuId: number; endsAt: number };
};
type Line = { item: MenuItem; size: number; milk: number; sweet: number; shot: boolean };
type Order = { id: string; status: string; total: number; pickupCode: string };
type Me = { phone: string; xp: number; streak: number; level: number };
type Sheet = '' | 'custom' | 'bag' | 'login' | 'track';

const AURAS = [
  ['Deadline Demon', 'Double shot, no mercy. You run on spite and cold brew.'],
  ['Soft Launch', 'Oat latte, slow morning. Your vibe is a candle.'],
  ['Main Character', 'Pistachio Kesar Cloud, obviously. Everyone clocks your order.'],
  ['Chai Council', 'Spanish latte and a long story. You are the group chat.'],
];
const QUIZ = ['3am deadline grind', 'Sunday reset', 'Main character energy', 'Gossip with the squad'];
const STEPS = ['Order received', 'Brewing your drink', 'Ready for pickup'];
const rs = (n: number) => '₹' + n;

export default function App() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [tab, setTab] = useState<'home' | 'menu' | 'you'>('home');
  const [outlet, setOutlet] = useState(0);
  const [cart, setCart] = useState<Line[]>([]);
  const [cur, setCur] = useState<Line | null>(null);
  const [sheet, setSheet] = useState<Sheet>('');
  const [me, setMe] = useState<Me | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState('');
  const [aura, setAura] = useState<number | null>(null);
  const [left, setLeft] = useState('--:--:--');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ phone: '', otp: '' });
  const [wob, setWob] = useState(false);

  const say = (t: string) => { setToast(t); setTimeout(() => setToast(''), 2200); };
  const price = (l: Line) => l.item.price + cfg!.sizes[l.size].delta + cfg!.milks[l.milk].delta + (l.shot ? cfg!.shotPrice : 0);
  const total = cart.reduce((a, l) => a + price(l), 0);

  const loadMe = useCallback(async (phone: string) => {
    const r = await fetch('/api/me?phone=' + phone);
    if (r.ok) setMe(await r.json());
  }, []);

  useEffect(() => {
    fetch('/api/menu').then((r) => r.json()).then(setCfg);
    const p = localStorage.getItem('sip_phone');
    if (p) loadMe(p);
  }, [loadMe]);

  useEffect(() => {
    if (!cfg) return;
    const f = (n: number) => String(n).padStart(2, '0');
    const t = () => {
      const s = Math.max(0, Math.floor((cfg.drop.endsAt - Date.now()) / 1000));
      setLeft(`${f(Math.floor(s / 3600))}:${f(Math.floor((s % 3600) / 60))}:${f(s % 60)}`);
    };
    t();
    const i = setInterval(t, 1000);
    return () => clearInterval(i);
  }, [cfg]);

  // Poll the order while the tracker is open.
  useEffect(() => {
    if (sheet !== 'track' || !order || order.status === 'picked_up') return;
    const i = setInterval(async () => {
      const r = await fetch('/api/orders/' + order.id);
      if (!r.ok) return;
      const o: Order = await r.json();
      if (o.status === 'ready' && order.status !== 'ready') { say('Ready! XP added ⚡'); if (me) loadMe(me.phone); }
      setOrder(o);
    }, 1500);
    return () => clearInterval(i);
  }, [sheet, order, me, loadMe]);

  if (!cfg) return <div id="app"><p>Brewing…</p></div>;

  const addDrink = (id: number) => {
    const item = cfg.menu.find((m) => m.id === id)!;
    setCur({ item, size: 1, milk: 0, sweet: 2, shot: false });
    setSheet('custom');
  };

  const login = async () => {
    setErr('');
    const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    localStorage.setItem('sip_phone', d.phone);
    setMe(d);
    setSheet('bag');
  };

  const pay = async () => {
    if (!me) return setSheet('login');
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: me.phone, outletId: cfg.outlets[outlet].id,
          items: cart.map((l) => ({ menuId: l.item.id, size: l.size, milk: l.milk, sweet: l.sweet, shot: l.shot })),
        }),
      });
      const o = await r.json();
      if (!r.ok) throw new Error(o.error);
      // MOCK UPI: the real app opens a UPI intent and waits for the gateway webhook.
      const p = await fetch(`/api/orders/${o.id}/pay`, { method: 'POST' });
      setOrder(await p.json());
      setCart([]);
      setSheet('track');
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  const card = (m: MenuItem) => (
    <button key={m.id} className={`card c-${m.color}`} onClick={() => addDrink(m.id)}>
      <div><div className="em">{m.emoji}</div><h3>{m.name}</h3><small>{m.desc}</small></div>
      <div className="pr"><span>{rs(m.price)}</span><span className="plus">+</span></div>
    </button>
  );

  const lvlName = me ? cfg.levels[me.level] : cfg.levels[0];
  const xp = me?.xp ?? 0;
  const maxed = me ? me.level >= cfg.levels.length - 1 : false;
  const drop = cfg.menu.find((m) => m.id === cfg.drop.menuId)!;
  const stepIdx = order ? (order.status === 'paid' ? 0 : order.status === 'brewing' ? 1 : 2) : 0;
  const qr = (order?.pickupCode ?? 'XXXX').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7);

  return (
    <>
      <div id="app">
        {tab === 'home' && (<>
          <div className="top"><div className="logo disp">Sip Society<i>.</i></div><div className="chip">⚡ {xp} XP</div></div>
          <div className="hero">
            <h1>Caffeine,<br /><span className="band">but make it</span><br />unhinged.</h1>
            <button className={`cup${wob ? ' w' : ''}`} aria-label="Wobble the cup" onClick={() => { setWob(false); setTimeout(() => setWob(true), 10); }}>
              <span className="s" /><span className="l" /><span className="b">Sip Society</span>
            </button>
          </div>
          <div className="mq"><div>{'cold brew szn ✦ no queue ✦ pay with UPI ✦ pickup in 4 min ✦ new drop every Friday ✦ '.repeat(2)}</div></div>
          <div className="card drop"><h2>{drop.name}</h2><p>Limited drop. Gone when the clock hits zero.</p><div className="tm">{left}</div><button className="btn" onClick={() => addDrink(drop.id)}>Grab the drop</button></div>
          <h2 className="sec">Pick your spot</h2>
          <div className="pills">{cfg.outlets.map((o, i) => <button key={o.id} className={`pill${i === outlet ? ' on' : ''}`} onClick={() => setOutlet(i)}>{o.name}, {o.city}</button>)}</div>
          <h2 className="sec">Crowd favourites</h2>
          <div className="grid">{cfg.menu.slice(0, 4).map(card)}</div>
        </>)}

        {tab === 'menu' && (<>
          <div className="top"><div className="logo disp">menu</div><div className="chip">pickup in ~4 min</div></div>
          <div className="grid">{cfg.menu.map(card)}</div>
        </>)}

        {tab === 'you' && (<>
          <div className="top"><div className="logo disp">you</div><div className="chip">🔥 {me?.streak ?? 0} day streak</div></div>
          <div className="card" style={{ background: 'var(--g)' }}>
            <h2 style={{ fontSize: 32 }}>{lvlName}</h2>
            <p style={{ margin: '4px 0 12px', fontWeight: 600 }}>{maxed ? 'Max level. Touch grass.' : `${cfg.xpPerLevel - (xp % cfg.xpPerLevel)} XP to the next level`}</p>
            <div className="bar"><i style={{ width: (maxed ? 100 : (xp % cfg.xpPerLevel) / (cfg.xpPerLevel / 100)) + '%' }} /></div>
          </div>
          {!me && <p style={{ color: 'var(--mut)' }}>Log in at checkout to start earning XP.</p>}
          <h2 className="sec">This week</h2>
          <div className="dots">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <b key={i} className={i < (me?.streak ?? 0) ? 'on' : ''}>{d}</b>)}</div>
          <p style={{ color: 'var(--mut)' }}>Order daily to keep the streak. Day 7 unlocks a free drink.</p>
          <h2 className="sec">Squad</h2>
          <div className="card" style={{ background: 'var(--p)' }}><b>Invite 3 friends, get a free cold brew each.</b><br />
            <button className="btn" style={{ marginTop: 10 }} onClick={() => { navigator.clipboard?.writeText(location.origin + '/?ref=' + (me?.phone.slice(-4) ?? 'guest')); say('Invite link copied'); }}>Copy invite link</button>
          </div>
          <div className="card q" style={{ marginTop: 22 }}>
            {aura === null ? (<><h2>What’s your coffee aura?</h2><p>Pick the vibe that hits.</p>
              {QUIZ.map((q, i) => <button key={q} className="btn" onClick={() => setAura(i)}>{q}</button>)}</>)
              : (<><h2>{AURAS[aura][0]}</h2><p>{AURAS[aura][1]}</p><button className="btn" onClick={() => setAura(null)}>Retake</button></>)}
          </div>
        </>)}
      </div>

      {cart.length > 0 && !sheet && (
        <div className="cartbar" role="button" tabIndex={0} onClick={() => setSheet('bag')} onKeyDown={(e) => e.key === 'Enter' && setSheet('bag')}>
          <span>{cart.length} in bag</span><span>View bag · {rs(total)}</span>
        </div>
      )}
      <nav className="tabs"><div>{(['home', 'menu', 'you'] as const).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); window.scrollTo(0, 0); }}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div></nav>

      {sheet && (
        <div className="ov" onClick={(e) => e.target === e.currentTarget && sheet !== 'track' && (setSheet(''), setErr(''))}>
          <div className="sheet">
            {sheet === 'custom' && cur && (<>
              <button className="x" aria-label="Close" onClick={() => setSheet('')}>✕</button>
              <h2>{cur.item.emoji} {cur.item.name}</h2><div style={{ color: 'var(--mut)' }}>{cur.item.desc}</div>
              <div className="lbl">Size</div><div className="row">{cfg.sizes.map((s, i) => <button key={s.label} className={`pill${cur.size === i ? ' on' : ''}`} onClick={() => setCur({ ...cur, size: i })}>{s.label}{s.delta ? ` +${rs(s.delta)}` : ''}</button>)}</div>
              <div className="lbl">Milk</div><div className="row">{cfg.milks.map((s, i) => <button key={s.label} className={`pill${cur.milk === i ? ' on' : ''}`} onClick={() => setCur({ ...cur, milk: i })}>{s.label}{s.delta ? ` +${rs(s.delta)}` : ''}</button>)}</div>
              <div className="lbl">Sweetness</div><div className="row">{cfg.sweets.map((s, i) => <button key={s} className={`pill${cur.sweet === i ? ' on' : ''}`} onClick={() => setCur({ ...cur, sweet: i })}>{s}</button>)}</div>
              <div className="lbl">Extra</div><div className="row"><button className={`pill${cur.shot ? ' on' : ''}`} onClick={() => setCur({ ...cur, shot: !cur.shot })}>Extra shot +{rs(cfg.shotPrice)}</button></div>
              <button className="btn big" style={{ marginTop: 20 }} onClick={() => { setCart([...cart, cur]); setSheet(''); say('Added. Good taste.'); }}>Add to bag · {rs(price(cur))}</button>
            </>)}

            {sheet === 'bag' && (<>
              <button className="x" aria-label="Close" onClick={() => { setSheet(''); setErr(''); }}>✕</button>
              <h2>Your bag</h2><div style={{ color: 'var(--mut)' }}>Pickup from {cfg.outlets[outlet].name}, {cfg.outlets[outlet].city}</div>
              {cart.length === 0 && <p>Your bag is empty. Pick a drink from the menu.</p>}
              {cart.map((l, i) => (
                <div className="line" key={i}>
                  <div><b>{l.item.name}</b><div style={{ color: 'var(--mut)', fontSize: 14 }}>{cfg.sizes[l.size].label}, {cfg.milks[l.milk].label}, {cfg.sweets[l.sweet]} sweet{l.shot ? ', extra shot' : ''}</div></div>
                  <div>{rs(price(l))}<br /><button className="rm" onClick={() => { const n = cart.filter((_, j) => j !== i); setCart(n); if (!n.length) setSheet(''); }}>Remove</button></div>
                </div>
              ))}
              {cart.length > 0 && (<>
                <div className="line"><b>Total (GST incl.)</b><b>{rs(total)}</b></div>
                {err && <p className="err">{err}</p>}
                <button className="btn big" disabled={busy} style={{ marginTop: 16 }} onClick={pay}>{me ? `Pay ${rs(total)} with UPI` : 'Log in to pay'}</button>
              </>)}
            </>)}

            {sheet === 'login' && (<>
              <button className="x" aria-label="Close" onClick={() => setSheet('bag')}>✕</button>
              <h2>Join the society</h2><div style={{ color: 'var(--mut)' }}>Demo mode: any 10 digit mobile number, OTP is 1234.</div>
              <input className="in" inputMode="numeric" maxLength={10} placeholder="Mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} />
              <input className="in" inputMode="numeric" maxLength={4} placeholder="OTP" value={form.otp} onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, '') })} />
              {err && <p className="err">{err}</p>}
              <button className="btn big" style={{ marginTop: 16 }} onClick={login}>Verify and continue</button>
            </>)}

            {sheet === 'track' && order && (<>
              <h2>{stepIdx < 2 ? 'On it.' : 'Come grab it!'}</h2>
              <div style={{ color: 'var(--mut)' }}>{cfg.outlets[outlet].name} · Paid {rs(order.total)} · {order.id}</div>
              <ul className="steps">{STEPS.map((s, j) => <li key={s} className={j <= stepIdx ? 'on' : ''}>{j < stepIdx ? '✓ ' : ''}{s}</li>)}</ul>
              {stepIdx === 2 && (<>
                <div className="qr">{Array.from({ length: 81 }, (_, k) => <i key={k} className={((qr >> (k % 24)) + k * 7) % 3 === 0 ? 'f' : ''} />)}</div>
                <div className="code">{order.pickupCode}</div>
                <p style={{ textAlign: 'center' }}>Show this at the pickup shelf.</p>
                <button className="btn big" onClick={() => { setSheet(''); setOrder(null); }}>Done</button>
              </>)}
            </>)}
          </div>
        </div>
      )}
      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </>
  );
}
