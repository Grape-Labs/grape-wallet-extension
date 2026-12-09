import { nftResourceUrl } from '../../shared/nft-resources';
export { nftResourceUrl } from '../../shared/nft-resources';
import { FOX_COLLECTIONS } from '../../shared/fox-missions';
import { FoxMissionPanel } from './FoxMissionPanel';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, Copy, Check, ExternalLink, Image as ImageIcon, SendHorizontal, Flame } from 'lucide-react';
import type { CollectibleItem, TokenDetailsResponse } from '../../shared/models';
import { sendRuntimeMessage } from '../../shared/chrome';
import type { NftMarketData } from '../../shared/tensor-types';
import './nft-detail.css';

export type NftJsonMetadata = { name?: string; symbol?: string; description?: string; imageUri?: string; externalUrl?: string; attributes?: { label: string; value: string }[] };
function BurnMarketContext({ mint, owner, network }: { mint: string; owner?: string; network: string }) {
  const [market, setMarket] = useState<NftMarketData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    setMarket(null); setLoading(true);
    if (network !== 'mainnet-beta' || !owner) { setLoading(false); return; }
    void sendRuntimeMessage<NftMarketData>({ type: 'wallet_tensor_market_data', mint, owner })
      .then(data => { if (!cancelled) setMarket(data); })
      .catch(() => { if (!cancelled) setMarket(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [mint, owner, network]);
  if (network !== 'mainnet-beta') return null;
  return <div className="nft-burn-market-context" role="status">
    {loading ? <p>Checking marketplace prices…</p> : <>
      <p>Magic Eden collection floor: <strong>{market?.floorPriceSol == null ? 'Unknown' : `${market.floorPriceSol.toLocaleString(undefined, { maximumFractionDigits: 9 })} SOL`}</strong>.</p>
      {market?.floorPriceSol === 0 ? <p>No positive collection floor is reported. If you no longer want this NFT, review burning it to reclaim eligible account rent. Check offers on Tensor or Magic Eden first; a zero floor does not establish that this NFT has no value.</p> : market?.floorPriceSol == null ? <p>No reliable floor price is available. Missing prices and absent listings do not mean zero value. You can still review burning an unwanted NFT to reclaim eligible rent.</p> : <p>A collection floor is an asking price, not a guaranteed sale. Compare current offers with rent recovery before burning.</p>}
      {market?.lastSale ? <p>Last indexed sale of this NFT: {market.lastSale.priceSol.toLocaleString(undefined, { maximumFractionDigits: 9 })} SOL. Historical sales do not guarantee current value.</p> : null}
    </>}
  </div>;
}
function AddressRow({ label, value, explorer }: { label: string; value?: string | null; explorer: (address: string) => string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  return <div className="nft-address-row"><span>{label}</span>{value ? <div><code title={value}>{value.length > 18 ? `${value.slice(0, 6)}…${value.slice(-6)}` : value}</code><button type="button" aria-label={`Copy ${label.toLowerCase()}`} title={copied ? 'Copied' : 'Copy full address'} onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setError(false); } catch { setError(true); } }}>{copied ? <Check size={15} /> : <Copy size={15} />}</button><a href={explorer(value)} target="_blank" rel="noopener noreferrer" aria-label={`View ${label.toLowerCase()} on explorer`} title="View on explorer"><ExternalLink size={15} /></a>{error ? <small role="alert">Copy unavailable</small> : null}</div> : <span className="muted">None</span>}</div>;
}
export function NftDetailView({ item, details, metadata, loading, network, onBack, onSend, canSend, explorer, marketplace, missions, onBurn, unlocked }: {
  item: CollectibleItem; details: TokenDetailsResponse; metadata: NftJsonMetadata | null; loading: boolean; network: string;
  onBurn: (password?: string) => Promise<void>; unlocked: boolean;
  onBack: () => void; onSend: () => void; canSend: boolean; explorer: (address: string) => string; marketplace: ReactNode; missions?: { owner: string; unlocked: boolean; watchOnly: boolean; onChanged: () => void };
}) {
  const [burnReview, setBurnReview] = useState(false);
  const [burnPhrase, setBurnPhrase] = useState('');
  const [password, setPassword] = useState('');
  const [burning, setBurning] = useState(false);
  const [burnError, setBurnError] = useState('');
  const hasFoxMissions = !!missions && network === 'mainnet-beta' && (FOX_COLLECTIONS as readonly string[]).includes(item.collectionId ?? '');
  const [missionLocksAsset, setMissionLocksAsset] = useState(hasFoxMissions);
  const name = metadata?.name || details.name || item.name || 'Collectible';
  const image = nftResourceUrl(metadata?.imageUri || item.imageUri || details.logoUri);
  const [failedImage, setFailedImage] = useState<string | undefined>();
  const site = nftResourceUrl(metadata?.externalUrl);
  const json = nftResourceUrl(details.metadataUri);
  return <div className="nft-detail-workspace nft-inspector">
    <header className="nft-navigation"><button type="button" onClick={onBack}><ArrowLeft size={18} />Back to collectibles</button><span>Solana · {network === 'mainnet-beta' ? 'Mainnet' : network}</span></header>
    <div className="nft-inspector-grid">
      <section className="nft-art-panel" aria-label="Collectible artwork">
        {image && image !== failedImage ? <a className="nft-art-link" href={image} target="_blank" rel="noopener noreferrer" aria-label="Open original artwork"><img src={image} alt={name} referrerPolicy="no-referrer" onError={() => setFailedImage(image)} /><span><ExternalLink size={15} />View original</span></a> : <div className="nft-art-placeholder"><ImageIcon size={42} /><span>Artwork unavailable</span></div>}
      </section>
      <div className="nft-overview">
        <section className="nft-overview-card"><span className="nft-eyebrow">Collectible</span><h1>{name}</h1><p className="nft-collection-name">{item.collectionName || item.collectionSymbol || details.symbol || 'Collection unavailable'}</p>
          <div className="nft-facts"><div><small>Owned</small><strong>{details.amount}</strong></div><div><small>Supply</small><strong>{details.supply ?? 'Unknown'}</strong></div><div><small>Creator royalty</small><strong>{details.sellerFeeBasisPoints == null ? 'Unknown' : `${details.sellerFeeBasisPoints / 100}%`}</strong></div></div>
          <div className="nft-main-actions"><button className="button primary" type="button" onClick={onSend} disabled={!canSend || missionLocksAsset}><SendHorizontal size={17} />Send collectible</button><a href={explorer(details.mint)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />Explorer</a></div>
          <BurnMarketContext mint={item.mint} owner={missions?.owner} network={network} />
          <button type="button" className="button secondary" disabled={!canSend || missionLocksAsset || burning || details.decimals !== 0 || details.amount !== '1'} onClick={() => { setBurnReview(true); setBurnError(''); }}><Flame size={17} />Burn collectible & reclaim rent</button>
          {burnReview ? <div className="nft-burn-review">
            <h2>Permanently burn {name}?</h2>
            <p>This destroys your collectible forever. Metaplex NFTs also close eligible metadata, edition and token-record accounts. Other supported NFTs close their token account. Reclaimed rent returns to your wallet, less the network fee. The mint account remains open. Printed editions, compressed and Core NFTs are not supported.</p>
            <label>Type BURN to confirm<input aria-label="Burn confirmation" value={burnPhrase} onChange={e => setBurnPhrase(e.target.value)} disabled={burning} /></label>
            {!unlocked ? <label>Wallet password<input type="password" autoComplete="off" value={password} onChange={e => setPassword(e.target.value)} disabled={burning} /></label> : null}
            {burnError ? <p role="alert">{burnError}</p> : null}
            <div className="nft-main-actions"><button type="button" className="button secondary" disabled={burning} onClick={() => { setBurnReview(false); setPassword(''); setBurnPhrase(''); }}>Cancel</button><button type="button" className="button secondary" disabled={burning || missionLocksAsset || burnPhrase !== 'BURN' || (!unlocked && !password)} onClick={async () => { setBurning(true); setBurnError(''); try { await onBurn(password || undefined); setPassword(''); } catch (error) { setBurnError(error instanceof Error ? error.message : 'Unable to burn collectible.'); } finally { setBurning(false); } }}>{burning ? 'Burning…' : 'Permanently burn collectible'}</button></div>
          </div> : null}
          {!canSend || missionLocksAsset ? <p className="nft-note">{missionLocksAsset ? 'Transfer and marketplace actions wait until this Fox is confirmed free of a mission lock.' : 'Sending is unavailable for this wallet or collectible.'}</p> : null}
        </section>
        <section className="nft-info-panel"><h2>About this collectible</h2>{loading ? <p className="muted" role="status">Loading metadata…</p> : <p>{metadata?.description || 'No description is available for this collectible.'}</p>}<div className="nft-resource-links">{site ? <a href={site} target="_blank" rel="noopener noreferrer">Project website <ExternalLink size={14} /></a> : null}{json ? <a href={json} target="_blank" rel="noopener noreferrer">Metadata JSON <ExternalLink size={14} /></a> : null}</div></section>
        {hasFoxMissions && missions ? <FoxMissionPanel mint={item.mint} {...missions} onLockChange={setMissionLocksAsset} /> : null}
        {!missionLocksAsset ? marketplace : null}
      </div>
      {metadata?.attributes?.length ? <section className="nft-info-panel nft-traits-panel"><h2>Traits <small>{metadata.attributes.length}</small></h2><div className="nft-trait-grid">{metadata.attributes.map((trait, index) => <div key={`${trait.label}:${index}`}><span>{trait.label}</span><strong>{trait.value}</strong></div>)}</div></section> : null}
      <section className="nft-info-panel nft-address-panel"><h2>Collectible details</h2><AddressRow label="Collection" value={item.collectionId} explorer={explorer} /><AddressRow label="Mint" value={details.mint} explorer={explorer} /><AddressRow label="Token account" value={details.accountAddress} explorer={explorer} /><AddressRow label="Metadata account" value={details.metadataPda} explorer={explorer} /></section>
      <details className="nft-info-panel nft-technical-panel"><summary>Technical details<span>Authorities and token data</span></summary><div><AddressRow label="Mint authority" value={details.mintAuthority} explorer={explorer} /><AddressRow label="Freeze authority" value={details.freezeAuthority} explorer={explorer} /><AddressRow label="Update authority" value={details.updateAuthority} explorer={explorer} /><div className="nft-address-row"><span>Decimals</span><strong>{details.decimals}</strong></div><div className="nft-address-row"><span>Mint initialized</span><strong>{details.mintInitialized == null ? 'Unknown' : details.mintInitialized ? 'Yes' : 'No'}</strong></div><div className="nft-address-row"><span>On-chain name</span><strong>{details.metadataName || details.name || 'Unavailable'}</strong></div><div className="nft-address-row"><span>On-chain symbol</span><strong>{details.metadataSymbol || details.symbol || 'Unavailable'}</strong></div></div></details>
    </div>
  </div>;
}
