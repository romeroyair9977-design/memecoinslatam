'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LESSONS } from '@/lib/academia';

const KEY = 'memelatam:academia:v1';

export function AcademiaClient() {
  const [done, setDone] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(LESSONS[0].id);
  const [picked, setPicked] = useState<Record<string, number>>({});

  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* sin guardado */ } }, []);
  const mark = (id: string) => {
    const next = Array.from(new Set([...done, id]));
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* modo privado */ }
  };
  const pct = Math.round((done.length / LESSONS.length) * 100);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-line bg-panel p-4" role="status">
        <p className="text-sm text-muted">Tu progreso</p>
        <div className="mt-1 h-2 overflow-hidden rounded bg-line"><div className="h-full bg-brand" style={{ width: `${pct}%` }} /></div>
        <p className="mt-1 text-sm">{done.length} de {LESSONS.length} lecciones {pct === 100 && <>· <Link className="text-brand underline" href="/demo">Ahora practica en demo</Link></>}</p>
      </div>
      {LESSONS.map((l) => {
        const isOpen = open === l.id; const sel = picked[l.id]; const ok = sel === l.quiz.correct;
        return (
          <section key={l.id} className="rounded-xl border border-line bg-panel">
            <button className="flex w-full items-center justify-between gap-3 p-4 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.id)}>
              <span className="font-display font-bold">{l.title}</span>
              <span className="shrink-0 text-xs text-muted">{done.includes(l.id) ? '✓ completada' : `${l.minutes} min`}</span>
            </button>
            {isOpen && (
              <div className="space-y-3 border-t border-line p-4">
                {l.body.map((t, i) => <p key={i} className="text-sm leading-relaxed">{t}</p>)}
                <div className="rounded-lg border border-line p-3">
                  <p className="text-sm font-semibold">{l.quiz.q}</p>
                  <div className="mt-2 space-y-1">
                    {l.quiz.options.map((o, i) => (
                      <button key={i} onClick={() => { setPicked((p) => ({ ...p, [l.id]: i })); if (i === l.quiz.correct) mark(l.id); }}
                        className={`block w-full rounded border px-3 py-2 text-left text-sm ${sel === i ? (i === l.quiz.correct ? 'border-emerald-400' : 'border-red-400') : 'border-line hover:border-brand/60'}`}>{o}</button>
                    ))}
                  </div>
                  {sel != null && <p className="mt-2 text-sm" role="status">{ok ? '¡Correcto! ' : 'No exactamente. '}{l.quiz.why}</p>}
                </div>
              </div>
            )}
          </section>
        );
      })}
      <p className="text-xs text-muted">Contenido educativo general, no es asesoría financiera, legal ni tributaria.</p>
    </div>
  );
}
