'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Portfolio } from '@/lib/demo';

const usd = (n: number | null) => (n == null ? '—' : `US$ ${n.toLocaleString('es', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`);

export function DemoPortfolio() {
  const [pf, setPf] = useState<Portfolio | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = async () => {
    const r = await fetch('/api/demo/portfolio', { cache: 'no-store' });
    if (r.status === 401) return setErr('login');
    if (!r.ok) return setErr('No pudimos cargar tu portafolio.');
    setPf(await r.json());
  };
  useEffect(() => { void load(); }, []);

  if (err === 'login') return <p>Para practicar, <Link className="text-brand underline" href="/login?next=/demo">inicia sesión</Link>.</p>;
  if (err) return <p className="text-red-400">{err}</p>;
  if (!pf) return <p className="text-muted">Cargando…</p>;
  const pnl = pf.equity - 1000;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-panel p-4">
        <p className="text-sm text-muted">Valor total demo</p>
        <p className="text-3xl font-bold">{usd(pf.equity)} <span className={`text-base ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pnl >= 0 ? '+' : ''}{usd(pnl)}</span></p>
        <p className="text-sm text-muted">Disponible: {usd(pf.cash)}</p>
        <button className="mt-2 text-sm underline" onClick={async () => { if (confirm('¿Reiniciar tu portafolio demo a US$ 1.000?')) { await fetch('/api/demo/reset', { method: 'POST' }); await load(); } }}>Reiniciar demo</button>
      </div>
      <div className="rounded-xl border border-line bg-panel p-4">
        <h2 className="font-display text-lg font-bold">Posiciones</h2>
        {pf.positions.length === 0 ? <p className="text-sm text-muted">Aún no tienes posiciones. Busca un token en <Link className="text-brand underline" href="/scan">Descubrir</Link> y compra con saldo demo.</p> : (
          <ul className="divide-y divide-line">
            {pf.positions.map((p) => (
              <li key={`${p.chain}:${p.mint}`} className="flex items-center justify-between gap-3 py-2">
                <Link className="font-semibold hover:underline" href={`/token/${p.mint}?chain=${p.chain}`}>{p.symbol}</Link>
                <span className="text-sm text-muted">{p.qty.toPrecision(4)} · {usd(p.value)}</span>
                <span className={p.pnl != null && p.pnl < 0 ? 'text-red-400' : 'text-emerald-400'}>{p.pnl != null ? `${p.pnl >= 0 ? '+' : ''}${usd(p.pnl)}` : '—'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded-xl border border-line bg-panel p-4">
        <h2 className="font-display text-lg font-bold">Últimas operaciones</h2>
        {pf.trades.length === 0 ? <p className="text-sm text-muted">Sin operaciones todavía.</p> : (
          <ul className="divide-y divide-line text-sm">
            {pf.trades.map((t, i) => (
              <li key={i} className="flex justify-between gap-3 py-2"><span>{t.side === 'buy' ? 'Compra' : 'Venta'} {t.symbol}</span><span className="text-muted">{usd(Number(t.usd))} · {new Date(t.created_at).toLocaleString('es')}</span></li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-xs text-muted">Todo es simulado. No es dinero real ni se puede retirar. No es asesoría financiera.</p>
    </div>
  );
}
