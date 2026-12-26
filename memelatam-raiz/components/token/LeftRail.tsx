'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const TABS: [string, string][] = [['nuevas', 'Nuevas'], ['tendencia', 'Tendencia'], ['volumen', 'Volumen'], ['traders', 'Traders']];
interface Row { name: string; href: string; sub: string; up: boolean }

export function LeftRail() {
  const [tab, setTab] = useState('nuevas');
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let live = true;
    setRows(null);
    const load = () => fetch(`/api/rail?tab=${tab}`).then((r) => r.json()).then((j) => live && setRows(j.rows)).catch(() => {});
    void load();
    const t = setInterval(load, 30000);
    return () => { live = false; clearInterval(t); };
  }, [tab]);
  return (
    <section className="rounded-xl border border-line bg-panel p-3 xl:sticky xl:top-20">
      <div className="flex flex-wrap gap-1">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`rounded-md px-2 py-1 text-xs font-bold ${tab === k ? 'bg-brand text-bg' : 'text-muted'}`}>{l}</button>)}
      </div>
      <ol className="mt-2 max-h-[70vh] space-y-1 overflow-y-auto">
        {rows == null && <li className="text-sm text-muted">Cargando…</li>}
        {rows?.length === 0 && <li className="text-sm text-muted">{tab === 'traders' ? 'Aún nadie ha cerrado operaciones.' : 'Sin datos ahora.'}</li>}
        {rows?.map((r, i) => (
          <li key={r.href}><Link href={r.href} className="flex justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-panel2"><span className="truncate"><span className="text-muted">{i + 1}.</span> {r.name}</span><span className={r.up ? 'text-emerald-400' : 'text-red-400'}>{r.sub}</span></Link></li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">{tab === 'traders' ? 'Ganancia realizada en demo.' : 'Solana · GeckoTerminal.'}</p>
    </section>
  );
}
