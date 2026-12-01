import './runtime-polyfills';

import { base64ToBytes, bytesToBase64 } from '@grape/core';
import { Buffer } from 'buffer';
import { Connection, Keypair, Transaction, VersionedTransaction } from '@solana/web3.js';
import nacl from 'tweetnacl';
import { assertSafeSolanaMessage } from './privacySigning';

export type ParsedSerializableTransaction =
  | { kind: 'legacy'; transaction: Transaction }
  | { kind: 'versioned'; transaction: VersionedTransaction };

export function parseSerializedTransaction(serialized: string): ParsedSerializableTransaction {
  const bytes = base64ToBytes(serialized);

  try {
    return {
      kind: 'versioned',
      transaction: VersionedTransaction.deserialize(bytes)
    };
  } catch {
    return {
      kind: 'legacy',
      transaction: Transaction.from(bytes)
    };
  }
}

export function serializeSignedTransaction(parsed: ParsedSerializableTransaction): string {
  if (parsed.kind === 'versioned') {
    return bytesToBase64(parsed.transaction.serialize());
  }

  return bytesToBase64(
    parsed.transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false
    })
  );
}

export function signSerializedTransaction(serialized: string, keypair: Keypair): string {
  const parsed = parseSerializedTransaction(serialized);
  if (parsed.kind === 'versioned') {
    parsed.transaction.sign([keypair]);
  } else {
    parsed.transaction.partialSign(keypair);
  }

  return serializeSignedTransaction(parsed);
}

export function signSerializedTransactions(serializedTransactions: string[], keypair: Keypair): string[] {
  return serializedTransactions.map((serialized) => signSerializedTransaction(serialized, keypair));
}

export function signMessageBytes(message: Uint8Array, keypair: Keypair): Uint8Array {
  assertSafeSolanaMessage(message);
  return nacl.sign.detached(message, keypair.secretKey);
}

export async function signAndSendSerializedTransaction(
  serialized: string,
  keypair: Keypair,
  rpcEndpoint: string
): Promise<string> {
  const signed = signSerializedTransaction(serialized, keypair);
  const connection = new Connection(rpcEndpoint, 'confirmed');
  return connection.sendRawTransaction(base64ToBytes(signed));
}

/** Validate the device result against the reviewed message, retaining every existing co-signature. */
export function verifyHardwareSignedTransaction(original: string, signed: string, publicKey: string): void {
  const before = VersionedTransaction.deserialize(base64ToBytes(original));
  const after = VersionedTransaction.deserialize(base64ToBytes(signed));
  const message = before.message.serialize();
  if (!Buffer.from(message).equals(Buffer.from(after.message.serialize()))) throw new Error('Ledger returned a different transaction message.');
  const signerIndex = before.message.staticAccountKeys.slice(0, before.message.header.numRequiredSignatures).findIndex(key => key.toBase58() === publicKey);
  if (signerIndex < 0 || !nacl.sign.detached.verify(message, after.signatures[signerIndex], before.message.staticAccountKeys[signerIndex].toBytes())) throw new Error('Ledger transaction signature is invalid.');
  before.signatures.forEach((signature, index) => {
    if (index !== signerIndex && !Buffer.from(signature).equals(Buffer.from(after.signatures[index]))) throw new Error('Ledger changed an existing transaction signature.');
  });
}
