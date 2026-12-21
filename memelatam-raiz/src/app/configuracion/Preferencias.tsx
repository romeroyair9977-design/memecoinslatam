'use client';

import { useEffect, useState } from 'react';

export function Preferencias() {
  const [mode, setMode] = useState('real');
  const [hide, setHide] = useState(false);
  useEffect(() => {
    try { setMode(localStorage.getItem('ml:mode') ?? 'real'); setHide(localStorage.getItem('ml:hide') === '1'); } catch {}
  }, []);
  function save(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch {}
    window.dispatchEvent(new Event('ml:prefs'));
  }
  return (
    <div className="space-y-3 rounded-xl border border-line bg-panel p-4">
      <label className="flex items-center justify-between gap-3">Cuenta activa
        <select className="rounded border border-line bg-panel px-2 py-1" value={mode} onChange={(e) => { setMode(e.target.value); save('ml:mode', e.target.value); }}>
          <option value="real">Real</option><option value="demo">Demo</option>
        </select>
      </label>
      <label className="flex items-center justify-between gap-3">Ocultar saldos
        <input type="checkbox" checked={hide} onChange={(e) => { setHide(e.target.checked); save('ml:hide', e.target.checked ? '1' : '0'); }} />
      </label>
    </div>
  );
}
