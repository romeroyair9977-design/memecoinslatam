import { NextResponse } from 'next/server';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Quién tiene este token en la plataforma (cuentas demo). Solo para usuarios con sesión. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const sb = createServerSupabase();
  const user = sb ? (await sb.auth.getUser()).data.user : null;
  const db = createAdminSupabase();
  if (!user || !db) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
  const { data, error } = await db.from('demo_trades').select('user_id,side,qty,usd').eq('chain', q.get('chain') ?? '').eq('mint', q.get('mint') ?? '').order('created_at').limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const m = new Map<string, { qty: number; cost: number }>();
  for (const t of data ?? []) {
    const h = m.get(t.user_id) ?? { qty: 0, cost: 0 };
    const n = Number(t.qty);
    if (t.side === 'buy') { h.qty += n; h.cost += Number(t.usd); }
    else if (h.qty > 0) { h.cost -= (h.cost / h.qty) * n; h.qty -= n; }
    m.set(t.user_id, h);
  }
  const open = [...m].filter(([, h]) => h.qty > 1e-9).sort((a, b) => b[1].cost - a[1].cost);
  const top = open.slice(0, 50);
  const { data: people } = await db.from('profiles').select('id,username').in('id', top.map(([id]) => id));
  const names = new Map((people ?? []).map((p) => [p.id, p.username]));
  return NextResponse.json({ total: open.length, people: top.map(([id, h]) => ({ username: names.get(id) ?? 'usuario', invested: h.cost })) });
}
