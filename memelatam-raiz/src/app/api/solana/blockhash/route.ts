import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { rpc } from '@/lib/solana';

export const dynamic = 'force-dynamic';

/** Blockhash reciente para armar transacciones. Solo para usuarios logueados (así la llave de Helius no se gasta con bots). */
export async function GET() {
  const sb = createServerSupabase();
  const { data: auth } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!auth.user) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
  try {
    const r = await rpc<{ value: { blockhash: string; lastValidBlockHeight: number } }>('getLatestBlockhash', [{ commitment: 'finalized' }]);
    return NextResponse.json(r.value);
  } catch {
    return NextResponse.json({ error: 'Sin conexión con Solana' }, { status: 502 });
  }
}
