'use client';

import { useCallback, useEffect, useState } from 'react';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';
import { useExportWallet } from '@privy-io/react-auth/solana';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { SendForm } from './SendForm';

const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const WSS = RPC.replace(/^http/, 'ws');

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
        solana: { rpcs: { 'solana:mainnet': { rpc: createSolanaRpc(RPC), rpcSubscriptions: createSolanaRpcSubscriptions(WSS) } } },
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
  const [bal, setBal] = useState<{ sol: number; usdc: number; solUsd: number | null } | null>(null);
  const { exportWallet } = useExportWallet();

  const loadBal = useCallback(async () => {
    const r = await fetch('/api/wallet/balances', { cache: 'no-store' });
    const j = await r.json().catch(() => null);
    if (r.ok && j) setBal({ sol: j.sol, usdc: j.usdc, solUsd: j.solUsd });
  }, []);

  const link = useCallback(async () => {
    setError(null);
    const token = await getAccessToken();
    const r = await fetch('/api/wallet/link', { method: 'POST', headers: { authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(j.error ?? 'No pudimos activar tu wallet. Intenta de nuevo.');
    setAddrs({ solana: j.solana, evm: j.evm });
    void loadBal();
  }, [getAccessToken, loadBal]);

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
          <div className="rounded border border-line p-4">
            <b>Tu saldo</b>
            <p className="mt-1 text-2xl font-bold">{bal ? `${bal.usdc.toFixed(2)} USDC` : '…'}</p>
            <p className="text-sm text-muted">{bal ? `${bal.sol.toFixed(4)} SOL${bal.solUsd ? ` (≈ US$ ${(bal.sol * bal.solUsd).toFixed(2)})` : ''}` : ''} · necesitas un poco de SOL (≈ 0,01) para las comisiones de red.</p>
            <button className="mt-2 text-sm underline" onClick={() => void loadBal()}>Actualizar saldo</button>
          </div>
          <Addr title="Depositar (Solana)" note="Desde Binance, otro exchange o cualquier wallet: elige la red «Solana» y envía USDC (y un poco de SOL para comisiones). Solo esta red." value={addrs.solana} />
          {addrs.solana && bal && <SendForm from={addrs.solana} sol={bal.sol} usdc={bal.usdc} onDone={() => void loadBal()} />}
          <div className="rounded border border-line p-4 text-sm text-muted">
            <b className="text-text">Base y Ethereum: próximamente.</b> No envíes fondos por esas redes todavía: aún no podemos operarlos desde aquí.
          </div>
          <div className="rounded border border-line p-4 text-sm">
            <b>Tus llaves son tuyas.</b> Puedes exportarlas a Phantom u otra wallet cuando quieras.
            <button className="mt-2 block underline" onClick={() => addrs.solana && void exportWallet({ address: addrs.solana })}>Exportar mi clave privada</button>
          </div>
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
