'use client';

import { useCallback, useEffect, useState } from 'react';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';

const APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID ?? '';

export function WalletPanel({ email }: { email: string | null }) {
  if (!APP_ID) return <p className="rounded border border-line p-4">Falta configurar NEXT_PUBLIC_PRIVY_APP_ID.</p>;
  return (
    <PrivyProvider
      appId={APP_ID}
      config={{
        loginMethods: ['email', 'wallet'],
        embeddedWallets: { ethereum: { createOnLogin: 'users-without-wallets' }, solana: { createOnLogin: 'users-without-wallets' } },
        appearance: { theme: 'dark', accentColor: '#f6c445' },
      }}
    >
      <Inner email={email} />
    </PrivyProvider>
  );
}

type Addrs = { solana: string | null; evm: string | null };

function Inner({ email }: { email: string | null }) {
  const { ready, authenticated, login, logout, getAccessToken } = usePrivy();
  const [addrs, setAddrs] = useState<Addrs | null>(null);
  const [error, setError] = useState<string | null>(null);

  const link = useCallback(async () => {
    setError(null);
    const token = await getAccessToken();
    const r = await fetch('/api/wallet/link', { method: 'POST', headers: { authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(j.error ?? 'No pudimos activar tu wallet. Intenta de nuevo.');
    setAddrs({ solana: j.solana, evm: j.evm });
  }, [getAccessToken]);

  useEffect(() => { if (ready && authenticated) void link(); }, [ready, authenticated, link]);

  if (!ready) return <p className="text-muted">Cargando…</p>;

  if (!authenticated) {
    return (
      <div className="space-y-3 rounded border border-line p-4">
        <p>Activa tu wallet con tu correo{email ? <> (<b>{email}</b>)</> : null}. Te enviaremos un código.</p>
        <button className="rounded bg-accent px-4 py-2 font-semibold text-bg" onClick={() => login({ loginMethods: ['email'], ...(email ? { prefill: { type: 'email', value: email } } : {}) })}>
          Activar mi wallet
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded border border-line p-3 text-red-400">{error}</p>}
      {!addrs && !error && <p className="text-muted">Preparando tus direcciones…</p>}
      {addrs && (
        <>
          <Addr title="Solana" note="En Binance elige la red «Solana» y envía USDC." value={addrs.solana} />
          <Addr title="Base / Ethereum" note="En Binance elige «Base» (más barata) o «Ethereum (ERC20)» y envía USDC. La dirección es la misma." value={addrs.evm} />
          <p className="rounded border border-line p-3 text-sm text-muted">
            Antes de enviar una cantidad grande, haz un envío de prueba pequeño. Si te equivocas de red, el dinero puede perderse. Depositar es tu decisión y las memecoins pueden perder todo su valor.
          </p>
        </>
      )}
      <button className="text-sm text-muted underline" onClick={() => logout()}>Cerrar la wallet</button>
    </div>
  );
}

function Addr({ title, note, value }: { title: string; note: string; value: string | null }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="rounded border border-line p-4">
      <b>{title}</b>
      <p className="text-sm text-muted">{note}</p>
      {value ? (
        <div className="mt-2 flex items-center gap-2">
          <code className="break-all text-sm">{value}</code>
          <button className="shrink-0 rounded border border-line px-3 py-1 text-sm" onClick={() => { void navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? 'Copiada' : 'Copiar'}</button>
        </div>
      ) : <p className="mt-2 text-sm text-muted">Todavía no hay dirección en esta red.</p>}
    </div>
  );
}
