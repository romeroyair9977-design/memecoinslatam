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
    window.dispatchEvent(new Event('ml:prefs'));
  }

  return (
    <div className="flex items-center gap-2">
      <div className="rounded-xl border border-line bg-panel px-2 py-1">
        <div className="flex gap-1" role="group" aria-label="Tipo de cuenta">
          {(['real', 'demo'] as const).map((m) => (
            <button key={m} onClick={() => change(m)} aria-pressed={mode === m} className={`rounded-md px-2 text-xs font-bold ${mode === m ? (m === 'real' ? 'bg-emerald-400 text-bg' : 'bg-sky-400 text-bg') : 'text-muted'}`}>{m === 'real' ? 'Real' : 'Demo'}</button>
          ))}
        </div>
        <p className="whitespace-nowrap text-center text-base font-extrabold">{value == null ? '—' : hide ? '••••' : fmt(value)}</p>
      </div>
      <Link href={mode === 'demo' ? '/demo' : '/wallet'} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-extrabold text-bg hover:bg-emerald-300">
        {mode === 'demo' ? 'Practicar' : 'Depositar'}
      </Link>
    </div>
  );
}
