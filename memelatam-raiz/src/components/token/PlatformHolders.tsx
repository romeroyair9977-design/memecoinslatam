'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Data { total: number; people: { username: string; invested: number }[] }

export function PlatformHolders({ chain, address }: { chain: string; address: string }) {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    const load = () => fetch(`/api/demo/holders?chain=${chain}&mint=${address}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((j) => j && setData(j)).catch(() => {});
    void load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [chain, address]);
  if (!data) return null;
  return (
    <section className="rounded-xl border border-line bg-panel p-4">
      <h2 className="font-display text-lg font-bold">En MemeLatam: {data.total} {data.total === 1 ? 'persona' : 'personas'} en este token (demo)</h2>
      {!data.total && <p className="text-sm text-muted">Sé la primera persona en entrar.</p>}
      <ul className="mt-2 flex flex-wrap gap-2">
        {data.people.map((p) => (
          <li key={p.username}><Link href={`/perfil/${p.username}`} className="block rounded-lg border border-line px-3 py-1 text-sm">@{p.username} <span className="text-muted">US$ {p.invested.toFixed(0)}</span></Link></li>
        ))}
      </ul>
    </section>
  );
}
