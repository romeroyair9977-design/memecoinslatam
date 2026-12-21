import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { USDC_MINT, rpc } from '@/lib/solana';

export const dynamic = 'force-dynamic';

type TokenAccounts = { value: { account: { data: { parsed: { info: { tokenAmount: { uiAmount: number | null } } } } } }[] };

/** Saldos de la wallet de Solana del usuario logueado. Solo lee SU dirección (no acepta direcciones de la URL). */
export async function GET() {
  const sb = createServerSupabase();
  if (!sb) return NextResponse.json({ error: 'Supabase no configurado' }, { status: 500 });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
  const { data: w } = await sb.from('user_wallets').select('solana_address').eq('user_id', auth.user.id).maybeSingle();
  const address = w?.solana_address;
  if (!address) return NextResponse.json({ address: null, sol: 0, usdc: 0, solUsd: null });
  try {
    const [bal, tok, px] = await Promise.all([
      rpc<{ value: number }>('getBalance', [address]),
      rpc<TokenAccounts>('getTokenAccountsByOwner', [address, { mint: USDC_MINT }, { encoding: 'jsonParsed' }]),
      fetch('https://api.dexscreener.com/latest/dex/tokens/So11111111111111111111111111111111111111112', { next: { revalidate: 30 } })
        .then((r) => r.json()).catch(() => null),
    ]);
    const usdc = tok.value.reduce((s, a) => s + (a.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0);
    const solUsd = Number(px?.pairs?.[0]?.priceUsd) || null;
    return NextResponse.json({ address, sol: bal.value / 1e9, usdc, solUsd });
  } catch {
    return NextResponse.json({ error: 'No pudimos leer tus saldos. Intenta de nuevo.' }, { status: 502 });
  }
}
