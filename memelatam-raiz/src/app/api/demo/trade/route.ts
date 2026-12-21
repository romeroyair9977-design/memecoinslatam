import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { executeTrade } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const sb = createServerSupabase();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!data.user) return NextResponse.json({ ok: false, error: 'Inicia sesión para practicar.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!['buy', 'sell'].includes(b.side) || typeof b.mint !== 'string' || typeof b.chain !== 'string' || b.mint.length > 80 || b.chain.length > 30)
    return NextResponse.json({ ok: false, error: 'Datos inválidos.' }, { status: 400 });
  try {
    const r = await executeTrade(data.user.id, { chain: b.chain, mint: b.mint, side: b.side, usd: b.usd, pct: b.pct });
    return NextResponse.json(r, { status: r.ok ? 200 : 400 });
  } catch (e) {
    console.error('demo trade', e);
    return NextResponse.json({ ok: false, error: e instanceof Error && e.message.startsWith('Cuenta demo') ? e.message : 'Error del servidor. Intenta de nuevo.' }, { status: 500 });
  }
}
