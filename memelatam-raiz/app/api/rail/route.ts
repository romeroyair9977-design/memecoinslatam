import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Datos del panel izquierdo: nuevas, tendencia, volumen y mejores traders de la plataforma. */
export async function GET(req: Request) {
  const tab = new URL(req.url).searchParams.get('tab') ?? 'nuevas';
  if (tab === 'traders') {
    const db = createAdminSupabase();
    if (!db) return NextResponse.json({ rows: [] });
    const { data } = await db.from('demo_trades').select('user_id,chain,mint,side,qty,usd').order('created_at').limit(10000);
    const pos = new Map<string, { qty: number; cost: number }>();
    const pnl = new Map<string, number>();
    for (const t of data ?? []) {
      const k = `${t.user_id}|${t.chain}|${t.mint}`;
      const h = pos.get(k) ?? { qty: 0, cost: 0 };
      if (t.side === 'buy') { h.qty += Number(t.qty); h.cost += Number(t.usd); }
      else if (h.qty > 0) { const c = (h.cost / h.qty) * Number(t.qty); pnl.set(t.user_id, (pnl.get(t.user_id) ?? 0) + Number(t.usd) - c); h.cost -= c; h.qty -= Number(t.qty); }
      pos.set(k, h);
    }
    const top = [...pnl].sort((a, b) => b[1] - a[1]).slice(0, 10);
    const { data: ps } = await db.from('profiles').select('id,username').in('id', top.map(([id]) => id));
    const n = new Map((ps ?? []).map((p) => [p.id, p.username]));
    return NextResponse.json({ rows: top.map(([id, v]) => ({ name: `@${n.get(id) ?? 'usuario'}`, href: `/perfil/${n.get(id)}`, sub: `${v >= 0 ? '+' : ''}US$ ${v.toFixed(2)}`, up: v >= 0 })) });
  }
  const kind = tab === 'nuevas' ? 'new_pools' : 'trending_pools';
  const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/${kind}`, { next: { revalidate: 30 } }).catch(() => null);
  const j = r?.ok ? await r.json() : { data: [] };
  type P = { attributes: { name: string; volume_usd: { h24: string }; price_change_percentage: { h1: string } }; relationships: { base_token: { data: { id: string } } } };
  let list = (j.data ?? []) as P[];
  if (tab === 'volumen') list = [...list].sort((a, b) => Number(b.attributes.volume_usd.h24) - Number(a.attributes.volume_usd.h24));
  return NextResponse.json({ rows: list.slice(0, 15).map((p) => {
    const c = Number(p.attributes.price_change_percentage.h1);
    return { name: p.attributes.name.split(' / ')[0], href: `/token/${p.relationships.base_token.data.id.slice(7)}?chain=solana`, sub: tab === 'volumen' ? `Vol. 24h $${Intl.NumberFormat('en', { notation: 'compact' }).format(Number(p.attributes.volume_usd.h24))}` : `${c >= 0 ? '+' : ''}${c.toFixed(1)}% 1h`, up: c >= 0 };
  }) });
}
