'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { Portfolio } from '@/lib/demo';

const usd = (n: number) => `US$ ${n.toLocaleString('es', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;

export function DemoPanel({ chain, address, symbol, loggedIn }: { chain: string; address: string; symbol: string; loggedIn: boolean }) {
  const [pf, setPf] = useState<Portfolio | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState('');
  const [tp, setTp] = useState('');
  const [sl, setSl] = useState('');
  const key = `ml:tpsl:${chain}:${address}`;
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(key) ?? '{}'); setTp(v.tp ?? ''); setSl(v.sl ?? ''); } catch {} }, [key]);
  const saveTpSl = (a: string, b: string) => { setTp(a); setSl(b); try { localStorage.setItem(key, JSON.stringify({ tp: a, sl: b })); } catch {} };
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');

  const load = useCallback(async () => {
    const r = await fetch('/api/demo/portfolio', { cache: 'no-store' });
    if (r.ok) setPf(await r.json());
  }, []);
  useEffect(() => {
    if (!loggedIn) return;
    void load();
    const t = setInterval(() => { if (!document.hidden) void load(); }, 10000);
    return () => clearInterval(t);
  }, [loggedIn, load]);

  async function trade(body: { side: 'buy' | 'sell'; usd?: number; pct?: number }) {
    setBusy(true); setMsg(null);
    const r = await fetch('/api/demo/trade', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chain, mint: address, ...body }) });
    const j = await r.json().catch(() => ({}));
    setMsg(j.ok ? `${body.side === 'buy' ? 'Compra' : 'Venta'} demo ejecutada a ${j.price?.toPrecision(4)} por unidad.` : j.error ?? 'No se pudo operar.');
    setBusy(false);
    await load();
    window.dispatchEvent(new Event('ml:balance'));
  }

  const mine = pf?.positions.find((p) => p.mint === address && p.chain === chain);
  const pctNow = mine && mine.pnl != null ? (mine.pnl / (mine.qty * mine.avgCost)) * 100 : null;
  useEffect(() => {
    if (pctNow == null || busy) return;
    if ((Number(tp) > 0 && pctNow >= Number(tp)) || (Number(sl) > 0 && pctNow <= -Number(sl))) {
      saveTpSl('', '');
      void trade({ side: 'sell', pct: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pctNow]);

  return (
    <section className="rounded-xl border border-brand/40 bg-panel p-4" aria-label="Practicar con saldo demo">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold">Practicar con saldo demo</h2>
        <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-bg">DEMO · no es dinero real</span>
      </div>
      {!loggedIn ? (
        <p className="mt-2 text-sm text-muted">Entra para recibir US$ 1.000 virtuales y practicar con este token. <Link className="text-brand underline" href={`/login?next=${encodeURIComponent(`/token/${address}?chain=${chain}`)}`}>Iniciar sesión</Link></p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">Saldo demo: <b className="text-ink">{pf ? usd(pf.cash) : '…'}</b></p>
          {mine && (
            <div className="mt-3 rounded-lg border border-line p-3" aria-label="Tu operación abierta">
              <p className="text-sm text-muted">Metiste {usd(mine.qty * mine.avgCost)} en {symbol}. Ahora vale <b className="text-ink">{mine.value != null ? usd(mine.value) : '—'}</b></p>
              {mine.pnl != null && (
                <p className={`text-2xl font-bold ${mine.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {mine.pnl >= 0 ? 'Ganas +' : 'Pierdes '}{usd(Math.abs(mine.pnl))} ({((mine.pnl / (mine.qty * mine.avgCost)) * 100).toFixed(1)}%)
                </p>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <label className="text-emerald-300">Take profit (+%)<input value={tp} onChange={(e) => saveTpSl(e.target.value, sl)} inputMode="decimal" placeholder="ej. 50" className="mt-1 w-full rounded border border-line bg-transparent px-2 py-1 text-sm text-ink" /></label>
                <label className="text-red-300">Stop loss (−%)<input value={sl} onChange={(e) => saveTpSl(tp, e.target.value)} inputMode="decimal" placeholder="ej. 20" className="mt-1 w-full rounded border border-line bg-transparent px-2 py-1 text-sm text-ink" /></label>
                <div className="col-span-2 flex flex-wrap gap-1">{['25', '50', '100'].map((v) => <button key={v} onClick={() => saveTpSl(v, sl)} className="rounded border border-line px-2 py-0.5">TP +{v}%</button>)}{['10', '25', '50'].map((v) => <button key={v} onClick={() => saveTpSl(tp, v)} className="rounded border border-line px-2 py-0.5">SL −{v}%</button>)}{(tp || sl) && <button onClick={() => saveTpSl('', '')} className="rounded border border-line px-2 py-0.5 text-muted">Quitar TP/SL</button>}</div>
                <p className="col-span-2 text-muted">Vende todo solo mientras esta página esté abierta.</p>
              </div>
              <p className="mt-1 text-xs text-muted">Estimado antes de la comisión y el deslizamiento de venta. Se actualiza cada 10 segundos.</p>
            </div>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(['buy', 'sell'] as const).map((k) => (
              <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`rounded-lg py-2 font-bold ${tab !== k ? 'border border-line text-muted' : k === 'buy' ? 'bg-emerald-400 text-bg' : 'bg-red-400 text-bg'}`}>{k === 'buy' ? 'Compra' : 'Venta'}</button>
            ))}
          </div>
          {tab === 'buy' ? (
            <div className="mt-3 space-y-2">
              <input value={custom} onChange={(e) => setCustom(e.target.value)} inputMode="decimal" placeholder="$0" aria-label="Cantidad en dólares" className="w-full rounded-lg border border-line bg-transparent px-3 py-3 text-2xl font-bold" />
              <div className="grid grid-cols-4 gap-2">
                {[10, 100, 500, 1000].map((v) => (
                  <button key={v} onClick={() => setCustom(String(v))} className="rounded-lg border border-line py-1.5 text-sm font-bold">${v}</button>
                ))}
              </div>
              <button disabled={busy || !(Number(custom) >= 1)} onClick={() => trade({ side: 'buy', usd: Number(custom) })} className="w-full rounded-lg bg-emerald-400 py-3 font-extrabold text-bg disabled:opacity-40">Comprar {symbol}</button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-muted">{mine ? '¿Cuánto quieres retirar de tu posición?' : 'Todavía no tienes este token.'}</p>
              <div className="grid grid-cols-3 gap-2">
                {[0.1, 0.25, 0.5].map((v) => (
                  <button key={v} disabled={busy || !mine} onClick={() => trade({ side: 'sell', pct: v })} className="rounded-lg bg-red-500/20 py-2 font-bold text-red-300 disabled:opacity-40">{Math.round(v * 100)}%</button>
                ))}
              </div>
              <button disabled={busy || !mine} onClick={() => trade({ side: 'sell', pct: 1 })} className="w-full rounded-lg bg-red-400 py-3 font-extrabold text-bg disabled:opacity-40">Retirar todo (100%)</button>
            </div>
          )}
          <Link href="/demo" className="mt-3 block text-sm text-brand underline">Mi portafolio demo</Link>
          {msg && <p className="mt-2 text-sm" role="status">{msg}</p>}
        </>
      )}
      <p className="mt-3 text-xs text-muted">Simulamos comisión (1%) y deslizamiento según la liquidez del token. En la vida real el precio puede ser peor y muchos tokens no se pueden vender. Esto no es asesoría financiera.</p>
    </section>
  );
}
