import { createAdminSupabase } from '@/lib/supabase/server';
import { getTokenByAddress, getTokensBatch, pickPrimaryPair } from '@/lib/services/dexscreener';

export const DEMO_START = 1000;
const FEE = 0.01;

type Trade = { chain: string; mint: string; symbol: string | null; side: 'buy' | 'sell'; price_usd: number; qty: number; usd: number; fee_usd: number; created_at: string };
export type Position = { chain: string; mint: string; symbol: string; qty: number; avgCost: number; price: number | null; value: number | null; pnl: number | null };
export type Portfolio = { cash: number; positions: Position[]; equity: number; trades: Trade[] };

async function ensureAccount(userId: string) {
  const db = createAdminSupabase();
  if (!db) throw new Error('Servidor sin service_role');
  const up = await db.from('demo_accounts').upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });
  const { data, error } = await db.from('demo_accounts').select('cash_usd').eq('user_id', userId).single();
  if (up.error || error || !data) {
    console.error('demo_accounts', up.error ?? error);
    throw new Error(`Cuenta demo: ${(up.error ?? error)?.message ?? 'sin datos'}`);
  }
  return { db, cash: Number(data.cash_usd) };
}

function holdings(trades: Trade[]) {
  const m = new Map<string, { chain: string; mint: string; symbol: string; qty: number; cost: number }>();
  for (const t of [...trades].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const k = `${t.chain}:${t.mint}`;
    const h = m.get(k) ?? { chain: t.chain, mint: t.mint, symbol: t.symbol ?? '?', qty: 0, cost: 0 };
    if (t.side === 'buy') { h.qty += Number(t.qty); h.cost += Number(t.usd); }
    else { const avg = h.qty > 0 ? h.cost / h.qty : 0; h.cost -= avg * Number(t.qty); h.qty -= Number(t.qty); }
    m.set(k, h);
  }
  return [...m.values()].filter((h) => h.qty > 1e-12);
}

export async function getPortfolio(userId: string): Promise<Portfolio> {
  const { db, cash } = await ensureAccount(userId);
  const { data } = await db.from('demo_trades').select('chain,mint,symbol,side,price_usd,qty,usd,fee_usd,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(500);
  const trades = (data ?? []) as Trade[];
  const hs = holdings(trades);
  const prices = new Map<string, number>();
  const byChain = new Map<string, string[]>();
  hs.forEach((h) => byChain.set(h.chain, [...(byChain.get(h.chain) ?? []), h.mint]));
  for (const [chain, mints] of byChain) {
    for (let i = 0; i < mints.length; i += 30) {
      const pairs = await getTokensBatch(chain, mints.slice(i, i + 30)).catch(() => []);
      const best = new Map<string, { p: number; l: number }>();
      pairs.forEach((p) => { const k = p.baseToken.address; const cur = best.get(k); if (!cur || p.liquidityUsd > cur.l) best.set(k, { p: p.priceUsd, l: p.liquidityUsd }); });
      best.forEach((v, k) => prices.set(`${chain}:${k}`, v.p));
    }
  }
  const positions: Position[] = hs.map((h) => {
    const price = prices.get(`${h.chain}:${h.mint}`) ?? null;
    const value = price != null ? price * h.qty : null;
    return { chain: h.chain, mint: h.mint, symbol: h.symbol, qty: h.qty, avgCost: h.qty ? h.cost / h.qty : 0, price, value, pnl: value != null ? value - h.cost : null };
  });
  const equity = cash + positions.reduce((s, p) => s + (p.value ?? 0), 0);
  return { cash, positions, equity, trades: trades.slice(0, 30) };
}

export async function executeTrade(userId: string, a: { chain: string; mint: string; side: 'buy' | 'sell'; usd?: number; pct?: number }) {
  const { db, cash } = await ensureAccount(userId);
  const pair = pickPrimaryPair((await getTokenByAddress(a.mint, { fresh: true })).filter((p) => p.chainId === a.chain));
  if (!pair || !(pair.priceUsd > 0)) return { ok: false as const, error: 'No encontramos precio para este token ahora mismo.' };
  if (pair.liquidityUsd < 1000) return { ok: false as const, error: 'Liquidez demasiado baja: en la vida real sería casi imposible vender este token.' };
  const symbol = pair.baseToken.symbol;
  let newCash: number; let row: Omit<Trade, 'created_at'>;
  if (a.side === 'buy') {
    const usd = Number(a.usd);
    if (!(usd >= 1)) return { ok: false as const, error: 'Monto mínimo: US$ 1.' };
    if (usd > cash + 1e-9) return { ok: false as const, error: 'No tienes tanto saldo demo.' };
    const impact = Math.min(0.6, (2 * usd) / pair.liquidityUsd);
    const fee = usd * FEE; const execPrice = pair.priceUsd * (1 + impact);
    newCash = cash - usd;
    row = { chain: a.chain, mint: a.mint, symbol, side: 'buy', price_usd: execPrice, qty: (usd - fee) / execPrice, usd, fee_usd: fee };
  } else {
    const { data } = await db.from('demo_trades').select('chain,mint,symbol,side,price_usd,qty,usd,fee_usd,created_at').eq('user_id', userId).eq('mint', a.mint).eq('chain', a.chain);
    const held = holdings((data ?? []) as Trade[])[0]?.qty ?? 0;
    const pct = Math.min(1, Math.max(0, Number(a.pct)));
    const qty = held * pct;
    if (!(qty > 0)) return { ok: false as const, error: 'No tienes este token en tu portafolio demo.' };
    const gross0 = qty * pair.priceUsd;
    const impact = Math.min(0.6, (2 * gross0) / pair.liquidityUsd);
    const execPrice = pair.priceUsd * (1 - impact); const gross = qty * execPrice; const fee = gross * FEE;
    newCash = cash + gross - fee;
    row = { chain: a.chain, mint: a.mint, symbol, side: 'sell', price_usd: execPrice, qty, usd: gross, fee_usd: fee };
  }
  const { data: upd, error: updError } = await db.from('demo_accounts').update({ cash_usd: newCash }).eq('user_id', userId).eq('cash_usd', cash).select('user_id');
  if (updError) return { ok: false as const, error: `No se pudo actualizar el saldo demo: ${updError.message}` };
  if (!upd?.length) return { ok: false as const, error: 'Se movió tu saldo mientras operabas. Intenta de nuevo.' };
  const { error } = await db.from('demo_trades').insert({ user_id: userId, ...row });
  if (error) { await db.from('demo_accounts').update({ cash_usd: cash }).eq('user_id', userId); return { ok: false as const, error: 'No se pudo registrar la operación.' }; }
  return { ok: true as const, side: row.side, symbol, price: row.price_usd, usd: row.usd };
}

export async function resetDemo(userId: string) {
  const { db } = await ensureAccount(userId);
  await db.from('demo_trades').delete().eq('user_id', userId);
  const { data } = await db.from('demo_accounts').select('resets').eq('user_id', userId).single();
  await db.from('demo_accounts').update({ cash_usd: DEMO_START, resets: Number(data?.resets ?? 0) + 1 }).eq('user_id', userId);
}
