'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Portfolio } from '@/lib/demo';

const usd = (n: number) => `US$ ${n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function MyPositions() {
  const [pf, setPf] = useState<Portfolio | null>(null);
  useEffect(() => {
    const load = () => { if (!document.hidden) fetch('/api/demo/portfolio', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => j && setPf(j)).catch(() => {}); };
    load();
    const t = setInterval(load, 10000);
    window.addEventListener('ml:balance', load);
    return () => { clearInterval(t); window.removeEventListener('ml:balance', load); };
  }, []);
  if (!pf) return null;
  return (
    <section className="rounded-xl border border-line bg-panel p-3">
      <h2 className="font-bold">Mis operaciones</h2>
      {!pf.positions.length && <p className="text-sm text-muted">Aún no tienes posiciones.</p>}
      <ul className="mt-1 space-y-1">
        {pf.positions.map((p) => (
          <li key={p.chain + p.mint}>
            <Link href={`/token/${p.mint}?chain=${p.chain}`} className="flex justify-between rounded-md px-2 py-1.5 text-sm hover:bg-panel2">
              <span>{p.symbol} <span className="text-muted">{p.value != null ? usd(p.value) : '—'}</span></span>
              {p.pnl != null && <b className={p.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>{p.pnl >= 0 ? '+' : ''}{usd(p.pnl)}</b>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
