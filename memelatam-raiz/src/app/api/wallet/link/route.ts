import { NextResponse } from 'next/server';
import { PrivyClient } from '@privy-io/node';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Vincula la wallet integrada de Privy con el usuario logueado (Supabase).
 * No confiamos en lo que manda el navegador: verificamos el token de Privy y leemos las direcciones desde Privy.
 */
export async function POST(req: Request) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  const appSecret = process.env.PRIVY_APP_SECRET;
  if (!appId || !appSecret) return NextResponse.json({ error: 'Privy no está configurado' }, { status: 500 });

  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ error: 'Falta el token' }, { status: 401 });

  const sb = createServerSupabase();
  if (!sb) return NextResponse.json({ error: 'Supabase no está configurado' }, { status: 500 });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Inicia sesión primero' }, { status: 401 });

  try {
    const privy = new PrivyClient({ appId, appSecret });
    const claims = await privy.utils().auth().verifyAccessToken(token);
    const pu = await privy.users()._get(claims.user_id);

    const wallets = pu.linked_accounts.filter(
      (a): a is Extract<typeof a, { type: 'wallet' }> => a.type === 'wallet' && (a as { wallet_client_type?: string }).wallet_client_type === 'privy',
    );
    const solana = wallets.find((w) => w.chain_type === 'solana')?.address ?? null;
    const evm = wallets.find((w) => w.chain_type === 'ethereum')?.address ?? null;

    const admin = createAdminSupabase();
    if (!admin) return NextResponse.json({ error: 'Servidor sin service_role' }, { status: 500 });
    const { error } = await admin.from('user_wallets').upsert(
      { user_id: auth.user.id, privy_user_id: claims.user_id, solana_address: solana, evm_address: evm },
      { onConflict: 'user_id' },
    );
    if (error) return NextResponse.json({ error: 'No se pudo guardar' }, { status: 500 });
    return NextResponse.json({ ok: true, solana, evm });
  } catch {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
  }
}
