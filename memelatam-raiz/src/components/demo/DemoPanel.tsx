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

  const load = useCallback(async () => {
    const r = await fetch('/api/demo/portfolio', { cache: 'no-store' });
    if (r.ok) setPf(await r.json());
  }, []);
  useEffect(() => { if (loggedIn) void load(); }, [loggedIn, load]);

  async function trade(body: { side: 'buy' | 'sell'; usd?: number; pct?: number }) {
    setBusy(true); setMsg(null);
    const r = await fetch('/api/demo/trade', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chain, mint: address, ...body }) });
    const j = await r.json().catch(() => ({}));
    setMsg(j.ok ? `${body.side === 'buy' ? 'Compra' : 'Venta'} demo ejecutada a ${j.price?.toPrecision(4)} por unidad.` : j.error ?? 'No se pudo operar.');
    setBusy(false);
    await load();
  }

  const mine = pf?.positions.find((p) => p.mint === address && p.chain === chain);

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
          <p className="mt-1 text-sm text-muted">Saldo demo: <b className="text-ink">{pf ? usd(pf.cash) : '…'}</b>{mine && <> · Tienes {mine.qty.toPrecision(4)} {symbol} ({mine.value != null ? usd(mine.value) : '—'}{mine.pnl != null && <span className={mine.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}> {mine.pnl >= 0 ? '+' : ''}{usd(mine.pnl)}</span>})</>}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[10, 50, 100, 250].map((v) => (
              <button key={v} disabled={busy} onClick={() => trade({ side: 'buy', usd: v })} className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-50">Comprar ${v}</button>
            ))}
            <input value={custom} onChange={(e) => setCustom(e.target.value)} inputMode="decimal" placeholder="Otro monto" aria-label="Otro monto en dólares" className="w-28 rounded-lg border border-line bg-transparent px-2 py-1.5 text-sm" />
            <button disabled={busy || !(Number(custom) >= 1)} onClick={() => trade({ side: 'buy', usd: Number(custom) })} className="rounded-lg border border-line px-3 py-1.5 text-sm disabled:opacity-50">Comprar</button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {[0.25, 0.5, 1].map((p) => (
              <button key={p} disabled={busy || !mine} onClick={() => trade({ side: 'sell', pct: p })} className="rounded-lg bg-red-500/20 px-3 py-1.5 text-sm font-semibold text-red-300 hover:bg-red-500/30 disabled:opacity-40">Vender {p * 100}%</button>
            ))}
            <Link href="/demo" className="ml-auto self-center text-sm text-brand underline">Mi portafolio demo</Link>
          </div>
          {msg && <p className="mt-2 text-sm" role="status">{msg}</p>}
        </>
      )}
      <p className="mt-3 text-xs text-muted">Simulamos comisión (1%) y deslizamiento según la liquidez del token. En la vida real el precio puede ser peor y muchos tokens no se pueden vender. Esto no es asesoría financiera.</p>
    </section>
  );
}
