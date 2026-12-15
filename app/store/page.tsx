'use client';
import { useEffect, useRef, useState } from 'react';

type Item = { name: string; opts: { size: number; milk: number; sweet: number; shot: boolean } };
type Order = { id: string; status: string; total: number; pickupCode: string; items: Item[]; paidAt?: number };
type Cfg = { outlets: { id: string; name: string; city: string }[]; sizes: { label: string }[]; milks: { label: string }[]; sweets: string[] };

const NEXT: Record<string, [string, string]> = {
  paid: ['brewing', 'Start brewing'],
  brewing: ['ready', 'Mark ready'],
  ready: ['picked_up', 'Picked up'],
};
const COLS = [
  { status: 'paid', title: 'New', hint: 'Paid, waiting for a barista' },
  { status: 'brewing', title: 'Brewing', hint: 'On the bar right now' },
  { status: 'ready', title: 'Ready', hint: 'On the shelf, waiting for pickup' },
];
const LATE_MS = 5 * 60 * 1000;

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Short two-note chime through Web Audio, so no sound file is needed. */
function chime(ctx: AudioContext) {
  [880, 1320].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.18 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + i * 0.18);
    o.stop(ctx.currentTime + i * 0.18 + 0.32);
  });
}

// Store tablet board. Production: add staff login and stock toggles (README, v2).
export default function Store() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [outlet, setOutlet] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [now, setNow] = useState(Date.now());
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [sound, setSound] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => { fetch('/api/menu').then((r) => r.json()).then((c: Cfg) => { setCfg(c); setOutlet(c.outlets[0].id); }); }, []);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  useEffect(() => {
    if (!outlet) return;
    seen.current = null;
    const load = () => fetch('/api/orders?outlet=' + outlet).then((r) => r.json()).then((os: Order[]) => {
      const ids = os.map((o) => o.id);
      if (seen.current) {
        const added = ids.filter((id) => !seen.current!.has(id));
        if (added.length) {
          setFresh(new Set(added));
          setTimeout(() => setFresh(new Set()), 2500);
          if (audio.current) chime(audio.current);
        }
      }
      seen.current = new Set(ids);
      setOrders(os);
    });
    load();
    const i = setInterval(load, 2000);
    return () => clearInterval(i);
  }, [outlet]);

  const toggleSound = () => {
    if (sound) { setSound(false); audio.current?.close(); audio.current = null; return; }
    audio.current = new AudioContext();
    chime(audio.current);
    setSound(true);
  };

  const move = async (id: string, status: string) => {
    const r = await fetch('/api/orders/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    if (!r.ok) return;
    const o: Order = await r.json();
    setOrders((os) => (status === 'picked_up' ? os.filter((x) => x.id !== id) : os.map((x) => (x.id === id ? o : x))));
  };

  if (!cfg) return <div id="app"><p>Loading…</p></div>;
  const late = orders.filter((o) => o.status !== 'ready' && o.paidAt && now - o.paidAt > LATE_MS).length;

  return (
    <div className="board-wrap">
      <div className="top">
        <div className="logo disp">store<i>.</i></div>
        <div className="row">
          <div className="chip">{orders.length} live</div>
          {late > 0 && <div className="chip late">{late} over 5 min</div>}
          <button className={`pill${sound ? ' on' : ''}`} onClick={toggleSound}>{sound ? '🔔 Sound on' : '🔕 Turn sound on'}</button>
        </div>
      </div>
      <div className="pills">{cfg.outlets.map((o) => <button key={o.id} className={`pill${o.id === outlet ? ' on' : ''}`} onClick={() => setOutlet(o.id)}>{o.name}, {o.city}</button>)}</div>

      <div className="board">
        {COLS.map((c) => {
          const list = orders.filter((o) => o.status === c.status);
          return (
            <section key={c.status} className={`col col-${c.status}`}>
              <header><h2>{c.title}</h2><span className="n">{list.length}</span></header>
              <small className="hint">{c.hint}</small>
              {list.length === 0 && <p className="empty">Nothing here.</p>}
              {list.map((o) => {
                const age = o.paidAt ? now - o.paidAt : 0;
                const isLate = o.status !== 'ready' && age > LATE_MS;
                return (
                  <div key={o.id} className={`card tk${isLate ? ' is-late' : ''}${fresh.has(o.id) ? ' is-new' : ''}`}>
                    <div className="tk-top"><span className="tk-code">{o.pickupCode}</span><span className="tk-age">{mmss(age)}</span></div>
                    {o.items.map((it, i) => (
                      <div key={i} className="tk-item">
                        <b>{it.name}</b>
                        <span>{cfg.sizes[it.opts.size].label} · {cfg.milks[it.opts.milk].label} · {cfg.sweets[it.opts.sweet]} sweet{it.opts.shot ? ' · extra shot' : ''}</span>
                      </div>
                    ))}
                    <div className="tk-foot"><span>{o.id} · ₹{o.total}</span>
                      {NEXT[o.status] && <button className="btn big" onClick={() => move(o.id, NEXT[o.status][0])}>{NEXT[o.status][1]}</button>}
                    </div>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}
