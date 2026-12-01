import { describe, it, expect, vi } from 'vitest';
import { Keypair, Transaction, SystemProgram } from '@solana/web3.js';
import { bytesToBase64 } from '@grape/core';
const mocks = vi.hoisted(() => ({ create: vi.fn(), close: vi.fn(), getAddress: vi.fn(), sign: vi.fn() }));
vi.mock('@ledgerhq/hw-transport-webhid', () => ({ default: { create: mocks.create } }));
vi.mock('@ledgerhq/hw-app-solana', () => ({ default: class {
  getAddress = mocks.getAddress;
  signTransaction = mocks.sign;
} }));
import { signLedgerSerializedTransactions } from '../src/ledger';

describe('Ledger approval session', () => {
  it('uses one transport for permission, account verification and the whole batch', async () => {
    const owner = Keypair.generate().publicKey;
    const tx = new Transaction({ feePayer: owner, recentBlockhash: '11111111111111111111111111111111' }).add(SystemProgram.transfer({ fromPubkey: owner, toPubkey: Keypair.generate().publicKey, lamports: 1 }));
    const original = bytesToBase64(tx.serialize({ requireAllSignatures: false }));
    mocks.create.mockResolvedValue({ close: mocks.close });
    mocks.getAddress.mockResolvedValue({ address: owner.toBase58() });
    mocks.sign.mockImplementation(async () => {
      expect(mocks.close).not.toHaveBeenCalled();
      return { signature: new Uint8Array(64).fill(1) };
    });
    expect(await signLedgerSerializedTransactions([original, original], owner.toBase58(), "44'/501'/0'/0'")).toHaveLength(2);
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.sign).toHaveBeenCalledTimes(2);
    expect(mocks.close).toHaveBeenCalledTimes(1);
  });
});
