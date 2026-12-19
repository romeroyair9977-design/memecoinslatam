import Link from 'next/link';
import { createServerSupabase } from '@/lib/supabase/server';
import { WalletPanel } from '@/components/wallet/WalletPanel';

export const metadata = { title: 'Mi wallet' };
export const dynamic = 'force-dynamic';

export default async function WalletPage() {
  const sb = createServerSupabase();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  const email = data.user?.email ?? null;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-display text-3xl font-bold">Mi wallet</h1>
      <p className="text-muted">Tu wallet vive dentro de MemeLatam, pero las llaves son tuyas. Desde aquí recibes tu depósito de Binance.</p>
      {data.user ? <WalletPanel email={email} /> : (
        <p>Para activar tu wallet primero <Link className="underline" href="/login?next=/wallet">inicia sesión</Link>.</p>
      )}
    </div>
  );
}
