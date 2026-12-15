'use client';
import { useCallback, useEffect, useState } from 'react';

type MenuItem = { id: number; name: string; desc: string; price: number; color: string; emoji: string; temp: 'iced' | 'hot'; kick: number; dairyFree: boolean; tag?: string };
type Opt = { label: string; delta: number };
type Cfg = {
  menu: MenuItem[]; sizes: Opt[]; milks: Opt[]; sweets: string[]; shotPrice: number;
  outlets: { id: string; name: string; city: string; vibe: string }[]; levels: string[]; xpPerLevel: number;
  drop: { menuId: number; endsAt: number };
};
type Line = { item: MenuItem; size: number; milk: number; sweet: number; shot: boolean };
type Order = { id: string; status: string; total: number; pickupCode: string; outletId: string; items: { name: string }[] };
type Me = { phone: string; xp: number; streak: number; level: number; lastOrderDay: string };
type Sheet = '' | 'custom' | 'bag' | 'login' | 'track' | 'outlet';

const AURAS = [
  ['Deadline Demon', 'Double shot, no mercy. You run on spite and cold brew.'],
  ['Soft Launch', 'Oat latte, slow morning. Your vibe is a candle.'],
  ['Main Character', 'Pistachio Kesar Cloud, obviously. Everyone clocks your order.'],
  ['Chai Council', 'Spanish latte and a long story. You are the group chat.'],
];
const QUIZ = ['3am deadline grind', 'Sunday reset', 'Main character energy', 'Gossip with the squad'];
const STEPS = ['Received', 'Brewing', 'Ready'];
const CONFETTI = ['var(--g)', 'var(--y)', 'var(--p)', 'var(--k)'];
const rs = (n: number) => '₹' + n;
const FILTERS: [string, string, (m: MenuItem) => boolean][] = [
  ['all', 'All', () => true],
  ['iced', '🧊 Iced', (m) => m.temp === 'iced'],
  ['hot', '☕ Hot', (m) => m.temp === 'hot'],
  ['df', '🌱 Dairy-free', (m) => m.dairyFree],
  ['strong', '⚡ Strong', (m) => m.kick === 3],
  ['cheap', 'Under ₹350', (m) => m.price < 350],
];
const SIZE_SCALE = [0.82, 1, 1.16];
const TABS = [['home', '🏠', 'Home'], ['menu', '☕', 'Menu'], ['you', '😎', 'You']] as const;
const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Up late?' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Night owl mode';
};
const dayKey = (d: Date) => d.toISOString().slice(0, 10);
/** Monday to Sunday of this week, each flagged if it falls inside the current streak. */
function streakWeek(streak: number, last: string) {
  const now = new Date();
  const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const hit = new Set<string>();
  if (last) for (let i = 0; i < streak; i++) { const d = new Date(last + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - i); hit.add(dayKey(d)); }
  return ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const k = dayKey(d);
    return { l, on: hit.has(k), today: k === dayKey(now) };
  });
}

const Kick = ({ n }: { n: number }) => (
  <span className="kick" aria-label={`Caffeine ${n} of 3`}>{[1, 2, 3].map((k) => <i key={k} className={k <= n ? 'on' : ''} />)}</span>
);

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
  const [filter, setFilter] = useState('all');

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
    const o = Number(localStorage.getItem('sip_outlet'));
    if (o > 0) setOutlet(o);
    try { const b = JSON.parse(localStorage.getItem('sip_bag') ?? '[]'); if (Array.isArray(b)) setCart(b); } catch { /* ignore a bad saved bag */ }
  }, [loadMe]);

  useEffect(() => { localStorage.setItem('sip_bag', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('sip_outlet', String(outlet)); }, [outlet]);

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

  // Poll the live order, even when the tracker is closed, so the ready moment is never missed.
  useEffect(() => {
    if (!order || order.status === 'picked_up') return;
    const i = setInterval(async () => {
      const r = await fetch('/api/orders/' + order.id);
      if (!r.ok) return;
      const o: Order = await r.json();
      if (o.status === 'ready' && order.status !== 'ready') { say('Ready! XP added ⚡'); if (me) loadMe(me.phone); }
      setOrder(o);
    }, 1500);
    return () => clearInterval(i);
  }, [order, me, loadMe]);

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
      {m.tag && <span className="tag">{m.tag}</span>}
      <div><div className="em">{m.emoji}</div><h3>{m.name}</h3><small>{m.desc}</small></div>
      <div className="meta"><span className="veg" title="Vegetarian" aria-label="Vegetarian" /><span>{m.temp === 'iced' ? 'Iced' : 'Hot'}</span><Kick n={m.kick} /></div>
      <div className="pr"><span>{rs(m.price)}</span><span className="plus">+</span></div>
    </button>
  );
  const shown = cfg.menu.filter(FILTERS.find((f) => f[0] === filter)![2]);

  const lvlName = me ? cfg.levels[me.level] : cfg.levels[0];
  const xp = me?.xp ?? 0;
  const maxed = me ? me.level >= cfg.levels.length - 1 : false;
  const drop = cfg.menu.find((m) => m.id === cfg.drop.menuId)!;
  const stepIdx = order ? (order.status === 'paid' ? 0 : order.status === 'brewing' ? 1 : 2) : 0;
  const orderOutlet = cfg.outlets.find((o) => o.id === order?.outletId) ?? cfg.outlets[outlet];
  const share = async () => {
    const t = `Just grabbed my ${order?.items[0]?.name ?? 'coffee'} at Sip Society ☕ Caffeine, but make it unhinged.`;
    if (navigator.share) { try { await navigator.share({ text: t, url: location.origin }); } catch { /* share sheet closed */ } }
    else { await navigator.clipboard?.writeText(`${t} ${location.origin}`); say('Copied. Go flex it.'); }
  };
  const qr = (order?.pickupCode ?? 'XXXX').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7);

  return (
    <>
      <div id="app">
        {order && sheet !== 'track' && (
          <button className={`live${stepIdx === 2 ? ' rdy' : ''}`} onClick={() => setSheet('track')}>
            <span className="pulse" aria-hidden="true" />
            <span>{stepIdx === 2 ? `Ready! Code ${order.pickupCode}` : stepIdx === 1 ? 'Brewing your order' : 'Order received'}</span>
            <span className="chg">View</span>
          </button>
        )}
        {tab === 'home' && (<>
          <div className="top"><div className="logo disp">Sip Society<i>.</i></div><div className="chip">⚡ {xp} XP</div></div>
          <div className="greet">{greeting()}, {lvlName} 👋</div>
          <button className="where" onClick={() => setSheet('outlet')} aria-label="Change pickup outlet">
            <span>📍</span><span><b>{cfg.outlets[outlet].name}</b>, {cfg.outlets[outlet].city}</span><span className="chg">Change</span>
          </button>
          <div className="hero">
            <h1>Caffeine,<br /><span className="band">but make it</span><br />unhinged.</h1>
            <button className={`cup${wob ? ' w' : ''}`} aria-label="Wobble the cup" onClick={() => { setWob(false); setTimeout(() => setWob(true), 10); }}>
              <span className="s" /><span className="l" /><span className="b">Sip Society</span>
            </button>
          </div>
          <div className="mq"><div>{'cold brew szn ✦ no queue ✦ pay with UPI ✦ pickup in 4 min ✦ new drop every Friday ✦ '.repeat(2)}</div></div>
          <div className="card drop"><h2>{drop.name}</h2><p>Limited drop. Gone when the clock hits zero.</p><div className="tm">{left}</div><button className="btn" onClick={() => addDrink(drop.id)}>Grab the drop</button></div>
          <h2 className="sec">Crowd favourites</h2>
          <div className="grid">{cfg.menu.slice(0, 4).map(card)}</div>
        </>)}

        {tab === 'menu' && (<>
          <div className="top"><div className="logo disp">menu</div><div className="chip">pickup in ~4 min</div></div>
          <div className="pills filt">{FILTERS.map(([k, lb]) => <button key={k} className={`pill${filter === k ? ' on' : ''}`} onClick={() => setFilter(k)}>{lb}</button>)}</div>
          {shown.length ? <div className="grid">{shown.map(card)}</div> : <p style={{ color: 'var(--mut)' }}>Nothing here yet. Try another filter.</p>}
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
          <div className="dots">{streakWeek(me?.streak ?? 0, me?.lastOrderDay ?? '').map((d, i) => <b key={i} className={`${d.on ? 'on' : ''}${d.today ? ' today' : ''}`}>{d.on ? '🔥' : d.l}</b>)}</div>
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
          <span className="cnt"><i>{cart.length}</i> in bag</span><span>View bag · {rs(total)}</span>
        </div>
      )}
      <nav className="tabs"><div>{TABS.map(([t, ic, lb]) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); window.scrollTo(0, 0); }}><span className="ic" aria-hidden="true">{ic}</span>{lb}</button>)}</div></nav>

      {sheet && (
        <div className="ov" onClick={(e) => e.target === e.currentTarget && sheet !== 'track' && (setSheet(''), setErr(''))}>
          <div className="sheet">
            {sheet === 'custom' && cur && (<>
              <button className="x" aria-label="Close" onClick={() => setSheet('')}>✕</button>
              <div className="chead">
                <div className={`mcup c-${cur.item.color}`} style={{ transform: `scale(${SIZE_SCALE[cur.size]})` }} aria-hidden="true">
                  <span className="l" /><span className="b">{cur.item.emoji}</span>
                </div>
                <div><h2>{cur.item.name}</h2><div style={{ color: 'var(--mut)' }}>{cur.item.desc}</div>
                  <div className="meta on-bg"><span className="veg" aria-label="Vegetarian" /><span>{cur.item.temp === 'iced' ? 'Iced' : 'Hot'}</span><Kick n={cur.item.kick} /></div></div>
              </div>
              <div className="lbl">Size</div><div className="seg">{cfg.sizes.map((s, i) => <button key={s.label} className={cur.size === i ? 'on' : ''} onClick={() => setCur({ ...cur, size: i })}>{s.label}<small>{s.delta ? `+${rs(s.delta)}` : 'Base'}</small></button>)}</div>
              <div className="lbl">Milk</div><div className="seg">{cfg.milks.map((s, i) => <button key={s.label} className={cur.milk === i ? 'on' : ''} onClick={() => setCur({ ...cur, milk: i })}>{s.label}<small>{s.delta ? `+${rs(s.delta)}` : 'Base'}</small></button>)}</div>
              <div className="lbl">Sweetness</div><div className="seg">{cfg.sweets.map((s, i) => <button key={s} className={cur.sweet === i ? 'on' : ''} onClick={() => setCur({ ...cur, sweet: i })}>{['🙅', '🤏', '🍯'][i]} {s}</button>)}</div>
              <div className="lbl">Extra</div><div className="row"><button className={`pill${cur.shot ? ' on' : ''}`} onClick={() => setCur({ ...cur, shot: !cur.shot })}>⚡ Extra shot +{rs(cfg.shotPrice)}</button></div>
              <div className="sticky">
                <button className="btn big" onClick={() => { setCart([...cart, cur]); setSheet(''); say('Added. Good taste.'); }}>Add to bag · {rs(price(cur))} <span className="xpb">+{Math.round(price(cur) / 10)} XP</span></button>
              </div>
            </>)}

            {sheet === 'outlet' && (<>
              <button className="x" aria-label="Close" onClick={() => setSheet('')}>✕</button>
              <h2>Pick your spot</h2><div style={{ color: 'var(--mut)' }}>Order now, grab it off the shelf. No queue.</div>
              <div className="olist">{cfg.outlets.map((o, i) => (
                <button key={o.id} className={`orow${i === outlet ? ' on' : ''}`} onClick={() => { setOutlet(i); setSheet(''); say(`Pickup set to ${o.name}`); }}>
                  <span><b>{o.name}</b><small>{o.city} · {o.vibe}</small></span><span className="tick">{i === outlet ? '✓' : ''}</span>
                </button>
              ))}</div>
            </>)}

            {sheet === 'bag' && (<>
              <button className="x" aria-label="Close" onClick={() => { setSheet(''); setErr(''); }}>✕</button>
              <h2>Your bag</h2><div style={{ color: 'var(--mut)' }}>Pickup from {cfg.outlets[outlet].name}, {cfg.outlets[outlet].city} · <button className="rm" onClick={() => setSheet('outlet')}>Change</button></div>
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
              {stepIdx === 2 && <div className="confetti" aria-hidden="true">{Array.from({ length: 30 }, (_, k) => <i key={k} style={{ left: `${(k * 37) % 100}%`, animationDelay: `${(k % 7) * 0.09}s`, background: CONFETTI[k % 4] }} />)}</div>}
              <h2>{stepIdx === 0 ? 'Got it. On it.' : stepIdx === 1 ? 'Brewing magic…' : 'Come grab it!'}</h2>
              <div style={{ color: 'var(--mut)' }}>{orderOutlet.name}, {orderOutlet.city} · Paid {rs(order.total)}</div>
              <div className="ptrack">
                <div className="pbar"><i style={{ width: `${stepIdx * 50}%` }} /></div>
                {STEPS.map((st, j) => (
                  <div key={st} className={`pnode${j <= stepIdx ? ' on' : ''}${j === stepIdx && stepIdx < 2 ? ' now' : ''}`}>
                    <b>{j < stepIdx || stepIdx === 2 ? '✓' : j + 1}</b><span>{st}</span>
                  </div>
                ))}
              </div>
              {stepIdx < 2 ? (<>
                <div className={`brew${stepIdx === 1 ? ' go' : ''}`} aria-hidden="true">
                  <span className="steam"><i /><i /><i /></span><span className="glass"><span className="liq" /></span>
                </div>
                <p className="eta">{stepIdx === 0 ? 'Barista is on it · about 4 min' : 'Almost there · about 2 min'}</p>
                <p style={{ textAlign: 'center', color: 'var(--mut)', margin: '4px 0 14px' }}>We will ping you here when it is ready. Feel free to wander.</p>
                <button className="btn big" onClick={() => setSheet('')}>Keep browsing</button>
              </>) : (<>
                <div className="pcode">
                  <small>Your pickup code</small>
                  <div className="code">{order.pickupCode}</div>
                  <div className="qr">{Array.from({ length: 81 }, (_, k) => <i key={k} className={((qr >> (k % 24)) + k * 7) % 3 === 0 ? 'f' : ''} />)}</div>
                  <small>Show this at the pickup shelf</small>
                </div>
                <div className="row" style={{ marginTop: 18 }}>
                  <button className="btn" style={{ flex: 1 }} onClick={share}>Flex it</button>
                  <button className="btn big" style={{ flex: 2 }} onClick={() => { setSheet(''); setOrder(null); }}>Got it</button>
                </div>
              </>)}
            </>)}
          </div>
        </div>
      )}
      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </>
  );
}
