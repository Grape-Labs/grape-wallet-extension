import { describe, expect, it, vi } from 'vitest';
import { Keypair, PublicKey, type Connection } from '@solana/web3.js';
import { getMetadataAccountDataSerializer } from '@metaplex-foundation/mpl-token-metadata';
import { buildBurnCollectibleTransaction, TOKEN_PROGRAM_ID } from './transfers';
const owner = Keypair.generate().publicKey, mint = Keypair.generate().publicKey, token = Keypair.generate().publicKey;
const meta = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');
const pda = (asset: PublicKey, ...seeds: Buffer[]) => PublicKey.findProgramAddressSync([Buffer.from('metadata'), meta.toBuffer(), asset.toBuffer(), ...seeds], meta)[0];
function fixture(standard: number | null = 0, wrongOwner = false) {
  const data = Buffer.alloc(165); mint.toBuffer().copy(data); (wrongOwner ? mint : owner).toBuffer().copy(data, 32); data.writeBigUInt64LE(1n, 64); data[108] = 1;
  const mintData = Buffer.alloc(82); mintData.writeBigUInt64LE(1n, 36); mintData[45] = 1;
  const collection = Keypair.generate().publicKey;
  const metadata = getMetadataAccountDataSerializer().serialize({ updateAuthority: owner.toBase58(), mint: mint.toBase58(), name: 'NFT', symbol: 'NFT', uri: '', sellerFeeBasisPoints: 0, creators: null, primarySaleHappened: false, isMutable: true, editionNonce: null, tokenStandard: standard, collection: { verified: true, key: collection.toBase58() }, uses: null, collectionDetails: null, programmableConfig: null } as any);
  const getAccountInfo = vi.fn(async (address: PublicKey) => {
    if (address.equals(token)) return { owner: TOKEN_PROGRAM_ID, data };
    if (address.equals(mint)) return { owner: TOKEN_PROGRAM_ID, data: mintData };
    if (address.equals(pda(mint))) return standard === null ? null : { owner: meta, data: Buffer.from(metadata) };
    if (address.equals(pda(mint, Buffer.from('edition')))) return { owner: meta, data: Buffer.from([6]) };
    return null;
  });
  return { collection, connection: { getAccountInfo, getLatestBlockhash: vi.fn(async () => ({ blockhash: mint.toBase58() })) } as unknown as Connection };
}
const input = { mint: mint.toBase58(), accountAddress: token.toBase58(), amount: '1', decimals: 0, programId: TOKEN_PROGRAM_ID.toBase58() };
describe('NFT burn and rent recovery', () => {
  it.each([0, 4])('uses Metaplex BurnV1 for standard %s with collection and optional token record', async standard => {
    const f = fixture(standard);
    const tx = await buildBurnCollectibleTransaction(f.connection, owner, input);
    expect(tx.instructions).toHaveLength(1);
    const ix = tx.instructions[0];
    expect(ix.programId).toEqual(meta);
    expect([...ix.data]).toEqual([41, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(ix.keys[1].pubkey).toEqual(pda(f.collection));
    expect(ix.keys[3].pubkey).toEqual(pda(mint, Buffer.from('edition')));
    expect(ix.keys[10].pubkey).toEqual(standard === 4 ? pda(mint, Buffer.from('token_record'), token.toBuffer()) : meta);
    expect(ix.keys[10].isWritable).toBe(standard === 4);
    expect(ix.keys.filter(k => k.isSigner).map(k => k.pubkey)).toEqual([owner]);
  });
  it('burns and closes the token account atomically without Metaplex metadata', async () => {
    const tx = await buildBurnCollectibleTransaction(fixture(null).connection, owner, input);
    expect(tx.instructions.map(ix => ix.data[0])).toEqual([15, 9]);
    expect(tx.instructions[1].keys[1].pubkey).toEqual(owner);
  });
  it('rejects a token owned by another wallet', async () => {
    await expect(buildBurnCollectibleTransaction(fixture(0, true).connection, owner, input)).rejects.toThrow('must own');
  });
  it('rejects printed editions instead of falling back to an incomplete SPL burn', async () => {
    await expect(buildBurnCollectibleTransaction(fixture(3).connection, owner, input)).rejects.toThrow('not supported');
  });
  it('rejects fractional and multiple-token requests', async () => {
    await expect(buildBurnCollectibleTransaction(fixture().connection, owner, { ...input, decimals: 1 })).rejects.toThrow('indivisible');
    await expect(buildBurnCollectibleTransaction(fixture().connection, owner, { ...input, amount: '2' })).rejects.toThrow('indivisible');
  });
});
