import './runtime-polyfills';

import { Buffer } from 'buffer';

import { getMetadataAccountDataSerializer, getBurnV1InstructionDataSerializer, TokenStandard } from '@metaplex-foundation/mpl-token-metadata';
import { RpcError } from '@grape/core';
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  SYSVAR_INSTRUCTIONS_PUBKEY,
  Transaction,
  TransactionInstruction,
  VersionedTransaction
} from '@solana/web3.js';

export const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
export const TOKEN_2022_PROGRAM_ID = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');
export const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');

const TOKEN_PROGRAM_IDS = new Set([TOKEN_PROGRAM_ID.toBase58(), TOKEN_2022_PROGRAM_ID.toBase58()]);
const TRANSFER_CHECKED_INSTRUCTION = 12;
const REVOKE_INSTRUCTION = 5;
const SET_AUTHORITY_INSTRUCTION = 6;
const CLOSE_ACCOUNT_INSTRUCTION = 9;
const BURN_CHECKED_INSTRUCTION = 15;

export const TOKEN_AUTHORITY_TYPES = {
  mintTokens: 0,
  freezeAccount: 1,
  accountOwner: 2,
  closeAccount: 3
} as const;

export type SolTransferInput = {
  recipient: string;
  amount: string;
};

export type SplTokenTransferInput = {
  recipient: string;
  amount: string;
  mint: string;
  decimals: number;
  programId: string;
  accountAddress?: string;
};

export type BurnSplTokenInput = {
  accountAddress: string;
  mint: string;
  amount: string;
  decimals: number;
  programId: string;
};

export type CloseTokenAccountInput = {
  accountAddress: string;
  mint: string;
  programId: string;
};

export async function estimateLegacyTransactionFee(connection: Connection, transaction: Transaction): Promise<number> {
  const fee = await connection.getFeeForMessage(transaction.compileMessage(), 'confirmed');
  if (fee.value === null) throw new Error('Network fee unavailable. Please try again.');
  return fee.value;
}

/** Simulate account creation instead of assuming the 165-byte legacy account size.
 * This includes Token-2022 extension rent and fails closed on unsupported hooks.
 */
export async function estimateTransferAccountRent(connection: Connection, transaction: Transaction, payer: PublicKey, feeLamports: number): Promise<number> {
  const balance = await connection.getBalanceAndContext(payer, 'confirmed');
  const simulation = await connection.simulateTransaction(new VersionedTransaction(transaction.compileMessage()), {
    sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed', minContextSlot: balance.context.slot,
    accounts: { encoding: 'base64', addresses: [payer.toBase58()] }
  });
  const postBalance = simulation.value.accounts?.[0]?.lamports;
  if (simulation.value.err || postBalance === undefined) throw new Error('Recipient account costs could not be simulated. Refresh and try again.');
  const rent = Math.max(0, balance.value - postBalance - feeLamports);
  if (!Number.isSafeInteger(rent)) throw new Error('Recipient account cost is invalid.');
  return rent;
}

export function parseDecimalAmount(value: string, decimals: number): bigint {
  const normalized = value.trim();
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) {
    throw new RpcError('INVALID_AMOUNT', 'Amount must be a positive decimal value.');
  }

  const [wholePart, fractionPart = ''] = normalized.split('.');
  if (fractionPart.length > decimals) {
    throw new RpcError('INVALID_AMOUNT', `Amount supports at most ${decimals} decimal places.`);
  }

  const whole = BigInt(wholePart || '0');
  const fraction = BigInt((fractionPart + '0'.repeat(decimals)).slice(0, decimals) || '0');
  const base = 10n ** BigInt(decimals);
  const amount = whole * base + fraction;

  if (amount <= 0n) {
    throw new RpcError('INVALID_AMOUNT', 'Amount must be greater than zero.');
  }

  return amount;
}

export function encodeTransferCheckedData(amount: bigint, decimals: number): Uint8Array {
  const data = new Uint8Array(10);
  data[0] = TRANSFER_CHECKED_INSTRUCTION;

  let remaining = amount;
  for (let index = 0; index < 8; index += 1) {
    data[index + 1] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }

  data[9] = decimals;
  return data;
}

export function encodeBurnCheckedData(amount: bigint, decimals: number): Uint8Array {
  const data = new Uint8Array(10);
  data[0] = BURN_CHECKED_INSTRUCTION;

  let remaining = amount;
  for (let index = 0; index < 8; index += 1) {
    data[index + 1] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }

  data[9] = decimals;
  return data;
}

export function getAssociatedTokenAddress(owner: PublicKey, mint: PublicKey, tokenProgramId: PublicKey): PublicKey {
  const [address] = PublicKey.findProgramAddressSync(
    [owner.toBytes(), tokenProgramId.toBytes(), mint.toBytes()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  return address;
}

export function createAssociatedTokenAccountInstruction(
  payer: PublicKey,
  associatedTokenAddress: PublicKey,
  owner: PublicKey,
  mint: PublicKey,
  tokenProgramId: PublicKey
) {
  return new TransactionInstruction({
    programId: ASSOCIATED_TOKEN_PROGRAM_ID,
    keys: [
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: associatedTokenAddress, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: false, isWritable: false },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: tokenProgramId, isSigner: false, isWritable: false },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false }
    ],
    data: Buffer.alloc(0)
  });
}

export function createTransferCheckedInstruction(
  sourceTokenAccount: PublicKey,
  mint: PublicKey,
  destinationTokenAccount: PublicKey,
  owner: PublicKey,
  amount: bigint,
  decimals: number,
  tokenProgramId: PublicKey
) {
  return new TransactionInstruction({
    programId: tokenProgramId,
    keys: [
      { pubkey: sourceTokenAccount, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: destinationTokenAccount, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false }
    ],
    data: Buffer.from(encodeTransferCheckedData(amount, decimals))
  });
}

export function createBurnCheckedInstruction(
  sourceTokenAccount: PublicKey,
  mint: PublicKey,
  owner: PublicKey,
  amount: bigint,
  decimals: number,
  tokenProgramId: PublicKey
) {
  return new TransactionInstruction({
    programId: tokenProgramId,
    keys: [
      { pubkey: sourceTokenAccount, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false }
    ],
    data: Buffer.from(encodeBurnCheckedData(amount, decimals))
  });
}

export function createRevokeInstruction(sourceTokenAccount: PublicKey, owner: PublicKey, tokenProgramId: PublicKey) {
  return new TransactionInstruction({
    programId: tokenProgramId,
    keys: [
      { pubkey: sourceTokenAccount, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false }
    ],
    data: Buffer.from([REVOKE_INSTRUCTION])
  });
}

export function createCloseAccountInstruction(
  sourceTokenAccount: PublicKey,
  destination: PublicKey,
  authority: PublicKey,
  tokenProgramId: PublicKey
) {
  return new TransactionInstruction({
    programId: tokenProgramId,
    keys: [
      { pubkey: sourceTokenAccount, isSigner: false, isWritable: true },
      { pubkey: destination, isSigner: false, isWritable: true },
      { pubkey: authority, isSigner: true, isWritable: false }
    ],
    data: Buffer.from([CLOSE_ACCOUNT_INSTRUCTION])
  });
}

export function createSetAuthorityInstruction(
  account: PublicKey,
  currentAuthority: PublicKey,
  tokenProgramId: PublicKey,
  authorityType: number,
  nextAuthority: PublicKey | null
) {
  const data = Buffer.alloc(nextAuthority ? 35 : 3);
  data[0] = SET_AUTHORITY_INSTRUCTION;
  data[1] = authorityType;
  data[2] = nextAuthority ? 1 : 0;
  if (nextAuthority) {
    data.set(nextAuthority.toBytes(), 3);
  }

  return new TransactionInstruction({
    programId: tokenProgramId,
    keys: [
      { pubkey: account, isSigner: false, isWritable: true },
      { pubkey: currentAuthority, isSigner: true, isWritable: false }
    ],
    data
  });
}

export async function buildSolTransferTransaction(
  connection: Connection,
  sender: PublicKey,
  input: SolTransferInput
): Promise<Transaction> {
  const recipient = new PublicKey(input.recipient);
  const lamports = parseDecimalAmount(input.amount, 9);
  const { blockhash } = await connection.getLatestBlockhash('confirmed');

  return new Transaction({
    feePayer: sender,
    recentBlockhash: blockhash
  }).add(
    SystemProgram.transfer({
      fromPubkey: sender,
      toPubkey: recipient,
      lamports: Number(lamports)
    })
  );
}

export async function buildSplTokenTransferTransaction(
  connection: Connection,
  owner: PublicKey,
  input: SplTokenTransferInput
): Promise<Transaction> {
  const tokenProgramId = new PublicKey(input.programId);
  if (!TOKEN_PROGRAM_IDS.has(tokenProgramId.toBase58())) {
    throw new RpcError('UNSUPPORTED_TOKEN_PROGRAM', 'Unsupported token program.');
  }

  const mint = new PublicKey(input.mint);
  const recipient = new PublicKey(input.recipient);
  const sourceAta = input.accountAddress
    ? new PublicKey(input.accountAddress)
    : getAssociatedTokenAddress(owner, mint, tokenProgramId);
  const destinationAta = getAssociatedTokenAddress(recipient, mint, tokenProgramId);
  const amount = parseDecimalAmount(input.amount, input.decimals);
  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const transaction = new Transaction({
    feePayer: owner,
    recentBlockhash: blockhash
  });

  const [sourceInfo, destinationInfo] = await Promise.all([
    connection.getAccountInfo(sourceAta, 'confirmed'),
    connection.getAccountInfo(destinationAta, 'confirmed')
  ]);

  if (!sourceInfo) {
    throw new RpcError('TOKEN_ACCOUNT_MISSING', 'No token account exists for this mint on the active account.');
  }

  if (!destinationInfo) {
    transaction.add(
      createAssociatedTokenAccountInstruction(owner, destinationAta, recipient, mint, tokenProgramId)
    );
  }

  transaction.add(
    createTransferCheckedInstruction(sourceAta, mint, destinationAta, owner, amount, input.decimals, tokenProgramId)
  );

  return transaction;
}

export async function buildBurnSplTokenTransaction(
  connection: Connection,
  owner: PublicKey,
  input: BurnSplTokenInput
): Promise<Transaction> {
  const tokenProgramId = new PublicKey(input.programId);
  if (!TOKEN_PROGRAM_IDS.has(tokenProgramId.toBase58())) {
    throw new RpcError('UNSUPPORTED_TOKEN_PROGRAM', 'Unsupported token program.');
  }

  const amount = parseDecimalAmount(input.amount, input.decimals);
  const mint = new PublicKey(input.mint);
  const accountAddress = new PublicKey(input.accountAddress);
  const { blockhash } = await connection.getLatestBlockhash('confirmed');

  return new Transaction({
    feePayer: owner,
    recentBlockhash: blockhash
  }).add(createBurnCheckedInstruction(accountAddress, mint, owner, amount, input.decimals, tokenProgramId));
}

export async function buildCloseTokenAccountTransaction(
  connection: Connection,
  owner: PublicKey,
  input: CloseTokenAccountInput
): Promise<Transaction> {
  const tokenProgramId = new PublicKey(input.programId);
  if (!TOKEN_PROGRAM_IDS.has(tokenProgramId.toBase58())) {
    throw new RpcError('UNSUPPORTED_TOKEN_PROGRAM', 'Unsupported token program.');
  }

  const accountAddress = new PublicKey(input.accountAddress);
  const { blockhash } = await connection.getLatestBlockhash('confirmed');

  return new Transaction({
    feePayer: owner,
    recentBlockhash: blockhash
  }).add(createCloseAccountInstruction(accountAddress, owner, owner, tokenProgramId));
}

export async function signAndSendTransaction(transaction: Transaction, keypair: Keypair, connection: Connection): Promise<string> {
  transaction.sign(keypair);
  return connection.sendRawTransaction(transaction.serialize());
}

/** Burn one owned NFT and reclaim every account the applicable protocol can close. */
export async function buildBurnCollectibleTransaction(connection: Connection, owner: PublicKey, input: BurnSplTokenInput): Promise<Transaction> {
  const program = new PublicKey(input.programId);
  if (!TOKEN_PROGRAM_IDS.has(program.toBase58()) || input.decimals !== 0 || input.amount !== '1') {
    throw new Error('NFT burning requires one indivisible SPL token.');
  }
  const mint = new PublicKey(input.mint), token = new PublicKey(input.accountAddress);
  const metaProgram = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');
  const pda = (asset: PublicKey, ...seeds: Buffer[]) => PublicKey.findProgramAddressSync([Buffer.from('metadata'), metaProgram.toBuffer(), asset.toBuffer(), ...seeds], metaProgram)[0];
  const metadataAddress = pda(mint);
  const [tokenInfo, mintInfo, metadataInfo] = await Promise.all([
    connection.getAccountInfo(token, 'confirmed'), connection.getAccountInfo(mint, 'confirmed'), connection.getAccountInfo(metadataAddress, 'confirmed')
  ]);
  if (!tokenInfo || !tokenInfo.owner.equals(program) || tokenInfo.data.length < 165 ||
      !new PublicKey(tokenInfo.data.subarray(0, 32)).equals(mint) || !new PublicKey(tokenInfo.data.subarray(32, 64)).equals(owner) ||
      tokenInfo.data.readBigUInt64LE(64) !== 1n || !mintInfo || !mintInfo.owner.equals(program) || mintInfo.data.length < 82 ||
      mintInfo.data[44] !== 0 || mintInfo.data.readBigUInt64LE(36) !== 1n) throw new Error('This wallet must own the complete NFT balance. Refresh and try again.');
  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const transaction = new Transaction({ feePayer: owner, recentBlockhash: blockhash });
  if (!metadataInfo) {
    return transaction.add(createBurnCheckedInstruction(token, mint, owner, 1n, 0, program), createCloseAccountInstruction(token, owner, owner, program));
  }
  if (!metadataInfo.owner.equals(metaProgram) || !program.equals(TOKEN_PROGRAM_ID)) throw new Error('Unsupported NFT metadata or token program.');
  const [metadata] = getMetadataAccountDataSerializer().deserialize(metadataInfo.data);
  if (metadata.mint !== mint.toBase58()) throw new Error('NFT metadata mint mismatch.');
  const standard = metadata.tokenStandard.__option === 'Some' ? metadata.tokenStandard.value : TokenStandard.NonFungible;
  if (standard !== TokenStandard.NonFungible && standard !== TokenStandard.ProgrammableNonFungible) {
    throw new Error('Burning this NFT standard (including printed editions) is not supported yet.');
  }
  const edition = pda(mint, Buffer.from('edition'));
  const editionInfo = await connection.getAccountInfo(edition, 'confirmed');
  if (!editionInfo || !editionInfo.owner.equals(metaProgram) || ![2, 6].includes(editionInfo.data[0])) throw new Error('A supported master edition is required to burn this NFT.');
  const collection = metadata.collection.__option === 'Some' && metadata.collection.value.verified ? pda(new PublicKey(metadata.collection.value.key)) : null;
  const record = standard === TokenStandard.ProgrammableNonFungible ? pda(mint, Buffer.from('token_record'), token.toBuffer()) : null;
  const key = (pubkey: PublicKey | null, isWritable = true, isSigner = false) => ({ pubkey: pubkey ?? metaProgram, isWritable: pubkey ? isWritable : false, isSigner });
  // Optional account slots must use the metadata program as their sentinel.
  return transaction.add(new TransactionInstruction({ programId: metaProgram,
    keys: [key(owner, true, true), key(collection), key(metadataAddress), key(edition), key(mint), key(token), key(null), key(null), key(null), key(null), key(record), key(SystemProgram.programId, false), key(SYSVAR_INSTRUCTIONS_PUBKEY, false), key(program, false)],
    data: Buffer.from(getBurnV1InstructionDataSerializer().serialize({ amount: 1n }))
  }));
}
