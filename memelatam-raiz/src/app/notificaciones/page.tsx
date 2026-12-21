import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notificaciones' };

export default async function Notificaciones() {
  const sb = createServerSupabase();
  const user = sb ? (await sb.auth.getUser()).data.user : null;
  if (!sb || !user) redirect('/login?next=/notificaciones');
  const { data } = await sb.from('notifications').select('id,type,payload,read_at,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
  await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null);
  return (
    <main className="mx-auto max-w-2xl space-y-2 p-4">
      <h1 className="font-display text-2xl font-bold">Notificaciones</h1>
      {!data?.length && <p className="text-muted">Aún no tienes avisos. Sigue a alguien en <Link className="text-brand underline" href="/tesis">Tesis</Link> para enterarte cuando publique.</p>}
      {data?.map((n) => {
        const p = (n.payload ?? {}) as Record<string, string>;
        const text = n.type === 'follow' ? 'empezó a seguirte' : n.type === 'thesis' ? `publicó una tesis sobre $${p.symbol ?? 'un token'}` : 'reaccionó a tu mensaje';
        const href = n.type === 'thesis' && p.address ? `/token/${p.address}?chain=${p.chain}` : `/perfil/${p.username}`;
        return (
          <Link key={n.id} href={href} className={`block rounded-xl border p-3 ${n.read_at ? 'border-line' : 'border-brand/60 bg-panel'}`}>
            <b>@{p.username ?? 'alguien'}</b> {text}
            <span className="block text-xs text-muted">{new Date(n.created_at).toLocaleString('es-CO', { timeZone: 'America/Bogota' })}</span>
          </Link>
        );
      })}
    </main>
  );
}
