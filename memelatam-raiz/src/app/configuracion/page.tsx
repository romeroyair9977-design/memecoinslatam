import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import { EditProfile } from '@/components/profile/ProfileClient';
import { Preferencias } from './Preferencias';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Configuración' };

export default async function Configuracion() {
  const sb = createServerSupabase();
  const user = sb ? (await sb.auth.getUser()).data.user : null;
  if (!sb || !user) redirect('/login?next=/configuracion');
  const { data } = await sb.from('profiles').select('username,bio').eq('id', user.id).single();
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="font-display text-2xl font-bold">Configuración</h1>
      <Preferencias />
      {data && <EditProfile userId={user.id} username={data.username} bio={data.bio} />}
    </main>
  );
}
