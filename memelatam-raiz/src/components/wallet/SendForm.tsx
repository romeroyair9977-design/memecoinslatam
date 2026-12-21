'use client';

import { useState } from 'react';
import { useSignAndSendTransaction, useWallets } from '@privy-io/react-auth/solana';
import {
  address, appendTransactionMessageInstructions, compileTransaction, createNoopSigner, createTransactionMessage,
  getTransactionEncoder, pipe, setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';
import {
  TOKEN_PROGRAM_ADDRESS, findAssociatedTokenPda, getCreateAssociatedTokenIdempotentInstruction, getTransferCheckedInstruction,
} from '@solana-program/token';
import { SOL_ADDRESS_RE, USDC_MINT } from '@/lib/solana';

type Asset = 'USDC' | 'SOL';

export function SendForm({ from, sol, usdc, onDone }: { from: string; sol: number; usdc: number; onDone: () => void }) {
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const [asset, setAsset] = useState<Asset>('USDC');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const max = asset === 'USDC' ? usdc : Math.max(0, sol - 0.001);

  async function send() {
    setMsg(null);
    const n = Number(amount);
    if (!SOL_ADDRESS_RE.test(to.trim())) return setMsg('La dirección no parece de Solana. En Binance elige la red «Solana».');
    if (to.trim() === from) return setMsg('No puedes enviarte a tu propia dirección.');
    if (!(n > 0) || n > max) return setMsg(`Monto inválido. Disponible: ${max.toFixed(asset === 'USDC' ? 2 : 4)} ${asset}.`);
    if (!window.confirm(`Enviar ${n} ${asset} a\n${to.trim()}\n\nEsta operación no se puede deshacer. ¿Confirmas?`)) return;
    const wallet = wallets.find((w) => w.address === from);
    if (!wallet) return setMsg('No encontramos tu wallet. Recarga la página.');
    setBusy(true);
    try {
      const bh = await fetch('/api/solana/blockhash').then((r) => r.json());
      if (!bh.blockhash) throw new Error('Sin conexión con Solana');
      const payer = createNoopSigner(address(from));
      const dest = address(to.trim());
      const instructions =
        asset === 'SOL'
          ? [getTransferSolInstruction({ source: payer, destination: dest, amount: BigInt(Math.round(n * 1e9)) })]
          : await (async () => {
              const mint = address(USDC_MINT);
              const [src] = await findAssociatedTokenPda({ owner: address(from), mint, tokenProgram: TOKEN_PROGRAM_ADDRESS });
              const [dst] = await findAssociatedTokenPda({ owner: dest, mint, tokenProgram: TOKEN_PROGRAM_ADDRESS });
              return [
                getCreateAssociatedTokenIdempotentInstruction({ payer, ata: dst, owner: dest, mint }),
                getTransferCheckedInstruction({ source: src, mint, destination: dst, authority: payer, amount: BigInt(Math.round(n * 1e6)), decimals: 6 }),
              ];
            })();
      const msgTx = pipe(
        createTransactionMessage({ version: 0 }),
        (m) => setTransactionMessageFeePayerSigner(payer, m),
        (m) => setTransactionMessageLifetimeUsingBlockhash({ blockhash: bh.blockhash, lastValidBlockHeight: BigInt(bh.lastValidBlockHeight) }, m),
        (m) => appendTransactionMessageInstructions(instructions, m),
      );
      const bytes = new Uint8Array(getTransactionEncoder().encode(compileTransaction(msgTx)));
      await signAndSendTransaction({ transaction: bytes, wallet, chain: 'solana:mainnet' });
      setMsg('Enviado. Puede tardar unos segundos en verse en el destino.');
      setAmount('');
      setTimeout(onDone, 4000);
    } catch (e) {
      setMsg('No se pudo enviar. Revisa que tengas un poco de SOL para la comisión de red (unos 0,003 SOL).');
      console.error(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded border border-line p-4">
      <b>Enviar o retirar</b>
      <p className="text-sm text-muted">Para retirar a Binance, copia ahí tu dirección de depósito de <b>{asset}</b> en la red <b>Solana</b> y pégala abajo. También sirve para enviar a otra wallet.</p>
      <div className="flex gap-2">
        {(['USDC', 'SOL'] as const).map((a) => (
          <button key={a} onClick={() => setAsset(a)} className={`rounded border px-3 py-1 ${asset === a ? 'border-accent text-accent' : 'border-line'}`}>{a}</button>
        ))}
      </div>
      <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Dirección de destino (Solana)" className="w-full rounded border border-line bg-transparent px-3 py-2" />
      <div className="flex gap-2">
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder={`Monto en ${asset}`} className="flex-1 rounded border border-line bg-transparent px-3 py-2" />
        <button className="rounded border border-line px-3" onClick={() => setAmount(String(max))}>Máx.</button>
      </div>
      <button disabled={busy} onClick={send} className="w-full rounded bg-accent px-4 py-2 font-semibold text-bg disabled:opacity-60">{busy ? 'Enviando…' : 'Enviar'}</button>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </div>
  );
}
