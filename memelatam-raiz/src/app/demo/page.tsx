import { DemoPortfolio } from '@/components/demo/DemoPortfolio';

export const metadata = { title: 'Practicar con saldo demo' };

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-display text-3xl font-bold">Practicar con saldo demo</h1>
      <p className="text-muted">Empieza con US$ 1.000 virtuales. Compra y vende memecoins reales con precios en vivo, sin arriesgar un peso. Cuando entiendas cómo se mueve el mercado, pasa a lo real con cabeza fría.</p>
      <DemoPortfolio />
    </div>
  );
}
