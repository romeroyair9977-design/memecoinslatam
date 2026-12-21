'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Zap } from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabase/client';
import { LATAM } from '@/lib/latam';
import { NotificationsBell } from '@/components/latam/NotificationsBell';
import { HeaderBalance } from './HeaderBalance';
import { useUser } from './UserProvider';

/** Sesión del header: balance de $LATAM, notificaciones, perfil y salir. */
export function UserMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready, refresh } = useUser();

  if (!ready) return <div className="h-8 w-16" aria-hidden />;
  if (!user) {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname || '/')}`} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-bg hover:bg-brand-dim">
        Entrar
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Link
        href={`/perfil/${user.username}`}
        title="Tu balance de $LATAM"
        className="flex items-center gap-1 rounded-lg border border-brand/40 bg-brand/10 px-2.5 py-1.5 text-sm font-medium text-brand hover:bg-brand/20"
      >
        <Zap className="h-3.5 w-3.5" aria-hidden />
        <span aria-label={`${user.points_balance} ${LATAM.symbol}`}>{user.points_balance.toLocaleString('es')}</span>
        <span className="hidden text-xs font-normal sm:inline">{LATAM.symbol}</span>
      </Link>
      <HeaderBalance />
      <NotificationsBell />
      <details className="relative" key={pathname}>
        <summary className="max-w-[9rem] cursor-pointer list-none truncate rounded-lg border border-line px-3 py-1.5 text-sm hover:border-brand/60">@{user.username}</summary>
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-line bg-panel p-1 shadow-lg">
          {[[`/perfil/${user.username}`, 'Tu perfil'], ['/configuracion', 'Configuración'], ['/notificaciones', 'Notificaciones'], ['/wallet', 'Mi wallet'], ['/demo', 'Portafolio demo'], ['/tesis', 'Tesis']].map(([href, label]) => (
            <Link key={href} href={href} className="block rounded-md px-3 py-2 text-sm hover:bg-panel2">{label}</Link>
          ))}
          <button
            onClick={async () => { await getBrowserSupabase()?.auth.signOut(); await refresh(); router.refresh(); }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-300 hover:bg-panel2"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
          </button>
        </div>
      </details>
    </div>
  );
}
