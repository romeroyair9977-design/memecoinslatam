'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type Mode = 'real' | 'demo';
const fmt = (n: number) => `US$ ${n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Saldo de la barra, con cambio entre cuenta Real (USDC) y Demo. */
export function HeaderBalance() {
  const [mode, setMode] = useState<Mode>('real');
  const [value, setValue] = useState<number | null>(null);

  const [hide, setHide] = useState(false);

  useEffect(() => {
    try { setHide(localStorage.getItem('ml:hide') === '1'); } catch {}
    try { if (localStorage.getItem('ml:mode') === 'demo') setMode('demo'); } catch {}
  }, []);

  useEffect(() => {
    let live = true;
    setValue(null);
    const load = async () => {
      if (document.hidden) return;
      const r = await fetch(mode === 'demo' ? '/api/demo/portfolio' : '/api/wallet/balances', { cache: 'no-store' }).catch(() => null);
      const j = r?.ok ? await r.json().catch(() => null) : null;
      if (live && j) setValue(mode === 'demo' ? j.equity : j.usdc);
    };
    void load();
    const t = setInterval(load, 30000);
    window.addEventListener('ml:balance', load);
    return () => { live = false; clearInterval(t); window.removeEventListener('ml:balance', load); };
  }, [mode]);

  useEffect(() => {
    const f = () => { try { setHide(localStorage.getItem('ml:hide') === '1'); setMode(localStorage.getItem('ml:mode') === 'demo' ? 'demo' : 'real'); } catch {} };
    window.addEventListener('ml:prefs', f);
    return () => window.removeEventListener('ml:prefs', f);
  }, []);

  function change(m: Mode) {
    setMode(m);
    try { localStorage.setItem('ml:mode', m); } catch {}
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="rounded-lg border border-line px-2 py-0.5 text-right leading-tight">
        <p className="whitespace-nowrap text-sm font-bold">{value == null ? '—' : hide ? '••••' : fmt(value)}</p>
        <select value={mode} onChange={(e) => change(e.target.value as Mode)} aria-label="Tipo de cuenta" className="bg-panel text-xs text-muted">
          <option value="real">Cuenta real</option>
          <option value="demo">Cuenta demo</option>
        </select>
      </div>
      <Link href={mode === 'demo' ? '/demo' : '/wallet'} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-bg hover:bg-brand-dim">
        {mode === 'demo' ? 'Practicar' : 'Depositar'}
      </Link>
    </div>
  );
}
