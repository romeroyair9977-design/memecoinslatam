import Link from 'next/link';
import { createServerSupabase } from '@/lib/supabase/server';
import { FollowUserButton } from '@/components/profile/ProfileClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tesis' };

interface Row { id: string; user_id: string; stance: string; body: string; created_at: string; author: { username: string } | null; token: { symbol: string | null; chain: string; address: string } | null }

export default async function Tesis({ searchParams }: { searchParams: { ver?: string } }) {
  const sb = createServerSupabase();
  if (!sb) return <main className="p-4">Supabase no está configurado.</main>;
  const me = (await sb.auth.getUser()).data.user?.id ?? null;
  const following = new Set<string>(me ? ((await sb.from('follows').select('followed_id').eq('follower_id', me)).data ?? []).map((f) => f.followed_id as string) : []);
  const mine = searchParams.ver === 'siguiendo';
  let query = sb.from('theses').select('id,user_id,stance,body,created_at,author:profiles!theses_user_id_fkey(username),token:tokens(symbol,chain,address)').order('created_at', { ascending: false }).limit(50);
  if (mine) query = query.in('user_id', [...following]);
  const { data, error } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <h1 className="font-display text-2xl font-bold">Tesis</h1>
      <nav className="flex gap-4 text-sm">
        <Link href="/tesis" className={mine ? 'text-muted' : 'font-bold text-brand'}>Todas</Link>
        <Link href="/tesis?ver=siguiendo" className={mine ? 'font-bold text-brand' : 'text-muted'}>Personas que sigo</Link>
      </nav>
      {error && <p className="text-red-400">No pudimos cargar las tesis: {error.message}</p>}
      {!error && !rows.length && <p className="text-muted">{mine ? 'Sigue a alguien desde «Todas» para ver aquí sus tesis.' : 'Aún no hay tesis. Publica la primera desde la página de un token.'}</p>}
      {rows.map((t) => (
        <article key={t.id} className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm">
              {t.author && <Link className="font-semibold hover:underline" href={`/perfil/${t.author.username}`}>@{t.author.username}</Link>}{' '}
              <span className="text-muted">{t.stance} sobre </span>
              {t.token && <Link className="text-brand hover:underline" href={`/token/${t.token.address}?chain=${t.token.chain}`}>${t.token.symbol}</Link>}
            </p>
            {me && me !== t.user_id && <FollowUserButton key={`${t.user_id}:${following.has(t.user_id)}`} targetId={t.user_id} meId={me} initiallyFollowing={following.has(t.user_id)} />}
          </div>
          <p className="mt-2">{t.body}</p>
          <p className="mt-1 text-xs text-muted">{new Date(t.created_at).toLocaleString('es-CO', { timeZone: 'America/Bogota' })}</p>
        </article>
      ))}
    </main>
  );
}
