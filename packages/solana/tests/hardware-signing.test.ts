import { describe, it, expect } from 'vitest';
import { Keypair, SystemProgram, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { bytesToBase64 } from '@grape/core';
import { verifyHardwareSignedTransaction } from '../src/signing';

function transaction(version: 'legacy' | 'v0') {
  const signer = Keypair.generate(), cosigner = Keypair.generate();
  const message = new TransactionMessage({ payerKey: signer.publicKey, recentBlockhash: '11111111111111111111111111111111', instructions: [
    SystemProgram.transfer({ fromPubkey: cosigner.publicKey, toPubkey: signer.publicKey, lamports: 1 })
  ] });
  const tx = new VersionedTransaction(version === 'legacy' ? message.compileToLegacyMessage() : message.compileToV0Message());
  tx.sign([cosigner]);
  const original = bytesToBase64(tx.serialize());
  tx.sign([signer]);
  return { signer, tx, original };
}
describe('hardware transaction verification', () => {
  it.each(['legacy', 'v0'] as const)('accepts a valid %s signature and preserves the co-signature', version => {
    const { signer, tx, original } = transaction(version);
    expect(() => verifyHardwareSignedTransaction(original, bytesToBase64(tx.serialize()), signer.publicKey.toBase58())).not.toThrow();
    tx.signatures[1] = new Uint8Array(64);
    expect(() => verifyHardwareSignedTransaction(original, bytesToBase64(tx.serialize()), signer.publicKey.toBase58())).toThrow('existing transaction signature');
  });
  it('rejects altered messages and missing device signatures', () => {
    const { signer, tx, original } = transaction('v0');
    expect(() => verifyHardwareSignedTransaction(original, original, signer.publicKey.toBase58())).toThrow('signature is invalid');
    tx.message.recentBlockhash = Keypair.generate().publicKey.toBase58();
    expect(() => verifyHardwareSignedTransaction(original, bytesToBase64(tx.serialize()), signer.publicKey.toBase58())).toThrow('different transaction message');
  });
});
