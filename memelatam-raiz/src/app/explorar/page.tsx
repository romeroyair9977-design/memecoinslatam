import Link from 'next/link';

export const metadata = { title: 'Descubrir' };

const NETS: Record<string, { label: string; chain: string }> = { solana: { label: 'Solana', chain: 'solana' }, base: { label: 'Base', chain: 'base' }, bsc: { label: 'BSC', chain: 'bsc' }, eth: { label: 'Ethereum', chain: 'ethereum' } };
const AGES: Record<string, number> = { '5m': 5, '10m': 10, '1h': 60, '6h': 360, '24h': 1440, todas: Infinity };
const LIQ = ['0', '1000', '10000', '50000'];

interface Pool { id: string; attributes: { name: string; pool_created_at: string; base_token_price_usd: string; reserve_in_usd: string; fdv_usd: string | null; volume_usd: { h1: string }; price_change_percentage: { m5: string; h1: string } }; relationships: { base_token: { data: { id: string } } } }

const money = (n: number) => `$${Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)}`;

export default async function Explorar({ searchParams: q }: { searchParams: { red?: string; edad?: string; liq?: string; ver?: string } }) {
  const red = q.red && q.red in NETS ? q.red : 'solana';
  const edad = q.edad && q.edad in AGES ? q.edad : 'todas';
  const liq = LIQ.includes(q.liq ?? '') ? q.liq! : '0';
  const ver = q.ver === 'trending_pools' ? 'trending_pools' : 'new_pools';
  const pages = await Promise.all([1, 2, 3].map((p) =>
    fetch(`https://api.geckoterminal.com/api/v2/networks/${red}/${ver}?page=${p}`, { next: { revalidate: 30 } })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  const failed = pages.every((p) => !p);
  const now = Date.now();
  const rows = pages.flatMap((p) => (p?.data ?? []) as Pool[])
    .map((p) => ({ p, a: p.attributes, min: (now - Date.parse(p.attributes.pool_created_at)) / 60000 }))
    .filter((r) => r.min <= AGES[edad] && Number(r.a.reserve_in_usd) >= Number(liq));

  const chips = (key: 'red' | 'edad' | 'liq' | 'ver', current: string, options: [string, string][]) => (
    <div className="flex flex-wrap gap-1">
      {options.map(([v, label]) => (
        <Link key={v} href={{ pathname: '/explorar', query: { red, edad, liq, ver, [key]: v } }} className={`rounded-lg border px-3 py-1 text-sm ${current === v ? 'border-brand bg-brand text-bg' : 'border-line text-muted'}`}>{label}</Link>
      ))}
    </div>
  );
  const pct = (s: string) => <td className={`p-2 text-right ${Number(s) < 0 ? 'text-red-400' : 'text-emerald-400'}`}>{Number(s).toFixed(1)}%</td>;

  return (
    <main className="mx-auto max-w-6xl space-y-3 p-4">
      <h1 className="font-display text-2xl font-bold">Descubrir</h1>
      {chips('ver', ver, [['new_pools', 'Recién creadas'], ['trending_pools', 'En tendencia']])}
      {chips('red', red, Object.entries(NETS).map(([k, v]) => [k, v.label]))}
      {chips('edad', edad, Object.keys(AGES).map((k) => [k, k === 'todas' ? 'Cualquier edad' : `Hasta ${k}`]))}
      {chips('liq', liq, LIQ.map((v) => [v, v === '0' ? 'Cualquier liquidez' : `Liquidez ${money(Number(v))}+`]))}
      {failed ? <p className="text-red-400">No pudimos traer los tokens. Recarga en un minuto.</p> : !rows.length ? <p className="text-muted">No hay tokens con esos filtros ahora. Amplía la edad o baja la liquidez.</p> : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full whitespace-nowrap text-sm">
            <thead className="text-muted"><tr>{['Token', 'Edad', 'Precio', 'Valor total', 'Liquidez', 'Volumen 1h', '5 min', '1 h'].map((t, i) => <th key={t} className={`p-2 ${i ? 'text-right' : 'text-left'}`}>{t}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ p, a, min }) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="p-2 font-semibold"><Link className="hover:underline" href={`/token/${p.relationships.base_token.data.id.slice(red.length + 1)}?chain=${NETS[red].chain}`}>{a.name}</Link></td>
                  <td className="p-2 text-right">{min < 60 ? `${Math.floor(min)} min` : min < 1440 ? `${Math.floor(min / 60)} h` : `${Math.floor(min / 1440)} d`}</td>
                  <td className="p-2 text-right">${Number(a.base_token_price_usd).toPrecision(3)}</td>
                  <td className="p-2 text-right">{money(Number(a.fdv_usd ?? 0))}</td>
                  <td className="p-2 text-right">{money(Number(a.reserve_in_usd))}</td>
                  <td className="p-2 text-right">{money(Number(a.volume_usd.h1))}</td>
                  {pct(a.price_change_percentage.m5)}
                  {pct(a.price_change_percentage.h1)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">Datos de GeckoTerminal. Muestra hasta 60 tokens. Muchos tokens nuevos son estafas.</p>
    </main>
  );
}
