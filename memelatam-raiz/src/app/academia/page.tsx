import { AcademiaClient } from '@/components/academia/AcademiaClient';

export const metadata = { title: 'Academia MemeLatam' };

export default function AcademiaPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-display text-3xl font-bold">Academia</h1>
      <p className="text-muted">Seis lecciones cortas para entender las memecoins antes de arriesgar un peso. Cada una termina con una pregunta; cuando termines, practica con saldo demo.</p>
      <AcademiaClient />
    </div>
  );
}
