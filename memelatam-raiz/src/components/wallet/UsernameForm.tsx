'use client';

import { useState, useTransition } from 'react';
import { updateUsername } from '@/app/actions/profile';

export function UsernameForm({ current }: { current: string }) {
  const [v, setV] = useState(current);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form className="rounded border border-line p-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await updateUsername(v); setMsg(r.ok ? 'Guardado.' : r.error); }); }}>
      <label className="block text-sm text-muted" htmlFor="apodo">Tu apodo público (así te verán en tesis y rankings)</label>
      <div className="mt-2 flex gap-2">
        <input id="apodo" value={v} onChange={(e) => setV(e.target.value)} maxLength={20} className="flex-1 rounded border border-line bg-transparent px-3 py-2" />
        <button disabled={pending} className="rounded bg-accent px-4 py-2 font-semibold text-bg disabled:opacity-60">Guardar</button>
      </div>
      {msg && <p className="mt-2 text-sm" role="status">{msg}</p>}
    </form>
  );
}
