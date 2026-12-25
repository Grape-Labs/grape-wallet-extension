# Grape Wallet 0.5.332 — Christmas update 🎄

**December 24, 2026** · Changes since 0.5.322. The attached ZIP contains the browser extension. Expo preview builds are available for [Android APK](https://expo.dev/accounts/collabxdao/projects/grape-wallet-mobile/builds/d14e6e59-0b7e-4fc4-aa14-3335bad35727) and [iOS IPA](https://expo.dev/accounts/collabxdao/projects/grape-wallet-mobile/builds/3fc107b9-aee4-4305-88cb-d22fa3f45c9f). The iOS preview requires a registered device.

## Highlights

- Sign supported Solana transactions with Ledger in the approval window.
- Check the network and wallet address alongside the QR code on Receive.
- Review eligible Solana collectibles before permanently burning them and reclaiming rent.
- Start a device transfer directly from the setup screen on mobile.

## SUI support is ending in the extension

Existing SUI wallet profiles are retained. If your wallets are hidden, show them again in wallet settings. Check your balances and keep the original device until you’ve moved your assets to a wallet that supports SUI.

## Extension

- **Approvals.** Reject remains available while the preview loads. Approval waits for the preview. Supported Ledger transactions are signed in the approval window before the result returns to the requesting app.
- **Receive.** The QR code now uses dark pixels on a white background with a wider border. Switching addresses hides the old code immediately. If generation fails, the address remains available to copy.
- **Collectibles.** Open a supported NFT and choose **Burn collectible & reclaim rent**. Review the item and type **BURN** to enable confirmation. Burning permanently destroys the collectible. Eligible accounts return rent, less the network fee. Printed editions, compressed NFTs and Core NFTs are excluded.
- **Setup.** The initial import choice is now visibly selected and announced to assistive technology. Removed the placeholder for unavailable wallet approval setup.

## Android and iOS

- Choose **Move from another device** to open QR transfer and pairing directly. On Android, Back returns to the setup choices.
- Pull down on Home to refresh balances or on Activity to refresh history. If the Activity request fails, previously loaded entries stay visible with a retry option.
- Receive now adapts the QR size to narrow displays, supports selecting the address and includes the chain name when sharing.
- Review supported Famous Fox mission consumables before deployment. Pending signed transactions disable additional mission actions.

---

# Grape Wallet 0.5.322 — development update

**Updated December 1, 2026.** This entry covers extension and mobile changes since 0.5.312, including the latest mobile reset flow. Mobile changes require a separate app build; they have not been published as a new native release.

## Highlights

- Bridge **USDC → USDC** through LI.FI in the extension and mobile app, with Ethereum as the preferred destination.
- Review estimated staking returns in SOL and USD, and compare projected returns in the extension.
- Add supported consumable powerups to Famous Fox missions in the extension.
- Start over from the mobile lock screen if you have forgotten your app password or passcode.

## USDC bridging — extension and mobile

- Added a USDC asset selector using Circle-issued token addresses. Supported sources are Solana, Ethereum and Monad; available destination routes depend on LI.FI.
- USDC routes request USDC on both chains. Quotes are checked against the selected asset, wallet and networks before review and execution, preventing a native SOL → ETH quote from being used for a USDC selection.
- Fixed background message forwarding that dropped the extension's selected bridge asset.
- Ethereum is the preferred destination when supported. When Ethereum is the source, the default is Solana.
- Added exact-amount ERC-20 approval handling where required. Mobile fee review accounts for approval and bridge gas separately from the USDC amount, with a **Max USDC** shortcut and corrected amount labels.
- Sui remains a destination where a route is available; bridging from Sui is not enabled. Existing native-coin and supported Zcash routes remain available.

## Staking and RPC reliability — extension

- Added estimated APR, SOL/year and USD/year summaries based on network inflation, total active stake and validator commission.
- Added comparisons against another validator or unstaked SOL over 3, 6 or 12 months. These are projections using current estimated rates, not historical returns; they exclude compounding and MEV.
- Stake accounts load independently of optional validator and yield data. Discovery uses the configured RPC, queries both staking and withdrawal authorities, and returns parsed data without separate per-account requests.
- Added shared Helius request pacing, rate-limit cooldown handling and RPC timeouts. Slow responses no longer block all subsequent request starts.

## Famous Fox powerups — extension

- Added optional Basic Fishing Rod, Centurion Spear and Green Blade of Cope consumables, with owned balances and a permanent-burn notice in deployment review.
- Enabled supported single-Fox claims after consumable deployment. Dens, Rooms, partner NFTs and special rewards continue to use the official Famous Foxes flow.
- Gallery mission checks run for visible badges and skip powerup balance queries; those balances load when opening the mission controls.

## Wallet reset — mobile

- Added a discreet **Forgot your password/passcode?** link beneath Unlock, or **Can’t unlock?** for passkey wallets.
- Reset does not require the forgotten app credential. A destructive confirmation explains that it removes all local wallets, saved keys, settings and history, and that recovery details are required to restore access.
- Reset does not move on-chain funds. Without the recovery phrase, private key or original wallet passkey, access to funds may be permanently lost.
- Secure keys are deleted before the wallet index. If secure deletion fails, reset reports an error and retains the index for retry instead of reporting success. Successful reset clears the session and returns to wallet setup.

## Validation and availability

- Bridge, approval, message-routing and fee-review checks passed, including regression coverage for USDC/native-token mismatches. Reset tests cover destructive confirmation, disabled controls and deletion failures.
- Mobile and extension TypeScript checks passed. Android and iOS bundle exports passed for the mobile bridge and reset updates.
- A read-only Solana → Ethereum USDC quote returned a Relay route through LI.FI. Stake discovery was also verified with read-only Helius queries. No bridge or reset of a real wallet was performed during these checks.
- Native bundle exports are not signed APK/IPA releases or physical-device acceptance tests. Installed mobile apps require a new app build to receive these changes.

---

# Grape Wallet 0.5.312

**Updated November 17, 2026.** This entry covers extension and mobile changes since 0.5.279. Earlier release notes are preserved below. Mobile source changes require a separate app build.

## Highlights

- Add SOL to an encrypted private balance, send privately to compatible wallets, and withdraw to a public address on Solana mainnet.
- Manage supported Famous Fox missions from NFT details, see mission status in the gallery, and opt in to mission-end reminders.
- Compare NFT market references with conservative rent recovery in an on-demand report, with CSV export.
- Browse redesigned NFT details and governance workspaces, with improved expanded-view and tablet layouts.
- Open supported Grape ecosystem dApps inside the extension, with bundled Discover logos and an external-browser option.
- Use a cleaner lock illustration for private-balance previews in both mobile and the extension.

## Private balances

- Added Helius Privacy Rings integration for supported Solana software wallets on mainnet, including setup, private-balance sync, SOL deposits, private sends and public withdrawals.
- Private balances use the selected wallet's existing address and derived privacy identity; setup does not create a separate public wallet or move funds automatically.
- Added an opt-in private-balances add-on and a per-wallet/network home visibility setting. Removing the section from home does not withdraw funds, close the private registration or reclaim its setup rent.
- Uses the configured Helius mainnet RPC without an endpoint/API-key field in the private-balance interface. Updated mobile RPC configuration and EAS environment selection for native builds.
- Reuses the unlocked wallet session where available, shortens displayed addresses, and fixes decimal amount conversion and extension service-worker loading errors.
- Added a detailed explainer covering setup, encryption, recovery, fees, recipient compatibility and the remote proving service. Private sends hide the amount and asset; sender, recipient and activity remain visible. Deposits and withdrawals expose their amount and asset.
- Replaced the grape artwork and crossing paths with a simple lock, straight connectors and subtle motion. Mobile layouts scale with available width, private-send and withdrawal labels follow the actual route, and reduced-motion settings keep the illustration still.

## Famous Fox missions — extension

- Added mission controls for supported, verified Famous Fox Federation, Transdimensional Fox Federation and Friends & Foes NFTs on Solana mainnet.
- NFT details show FAME, completed missions, eligibility, mission status and the on-chain end time. Gallery badges show **On mission** or **Mission ended · claim**.
- Supports starting a mission with one unstaked Fox without boosts, and claiming supported missions with their standard chest rewards. Squads, boosts, staking transitions and unsupported rewards remain on the official Famous Foxes site.
- Actions include fresh state checks, simulation, fee/debit review, wallet confirmation and pending-transaction tracking. Transfers and Tensor actions wait while a Fox is locked, pending or its mission state is unresolved.
- Added optional per-Fox browser reminders. At the scheduled end, Grape rechecks ownership and mission state before notifying once per mission. Clicking the notification opens that Fox's details, or asks you to select its wallet.
- Reminders persist locally across browser restarts. When the browser is closed, overdue checks wait until it reopens; browser/OS notification settings still apply. Claiming and deploying again always require your approval.

## NFT details and value report — extension

- Redesigned NFT details around larger artwork, readable collection information, description, traits, shortened copyable addresses and expandable technical data.
- Improved artwork resource handling for HTTPS, IPFS and Arweave links, with clearer missing-artwork states.
- Added one discreet **Value & rent report** button beside the gallery filters. The report stays hidden until opened, replacing the oversized banner presentation.
- Reports scan the loaded gallery on request and show collection floors, the mint's last indexed sale, inspection notes and adjustable fee assumptions. Missing prices remain **unknown**, not zero or worthless.
- Compares a sale-at-floor scenario with the observed token-account SOL balance after an assumed action cost. Floor prices are reference listings, not executable offers or guaranteed proceeds.
- Rent estimates cover eligible original Token Program, single-supply NFTs only. Frozen, delegated or externally controlled accounts are flagged for review. Additional metadata/edition refunds and mint rent are excluded; compressed, Core and Token-2022 assets need separate inspection.
- Added filters, stop-scan controls, retained results when reopening the report, and CSV export. The report never sells, burns or closes an account.

## Governance, settings and tablet layouts

- Reworked the governance overview with searchable community cards, distinct community initials, clearer metrics, summary counts and a compact participation-activity panel.
- Consolidated duplicate overview controls and added a compact voting-power strip, clearer verification statuses, improved proposal styling and a **View proposals** shortcut inside DAO workspaces.
- Retained voting information, reputation, community assets, recorded votes, management actions and the **Overview / Full governance** switch.
- Improved settings presentation in the extension, expanded view and native app, with grouped controls and responsive layouts that use tablet space more effectively.
- Refined the expanded wallet's public/private balance presentation and centered the native login card on iPad.

## Discover

- Added an extension app viewer for HTTPS pages on governance.so and its subdomains, plus round-trip.ai.studio. These sites continue to use Grape's existing connection and signing approvals.
- Added a preference for opening supported sites inside the extension, with external-page options. Other third-party dApps continue to open externally.
- Bundled Discover logos from official site assets, added fallbacks for missing icons, and improved logo reliability.

## Validation and availability

- Targeted mission, reminder, NFT-report, gallery, governance and privacy-route tests passed during development, alongside extension/mobile TypeScript checks and extension production packaging.
- Mission program/account data was checked with read-only mainnet requests. No Famous Fox start or claim transaction was signed or submitted during implementation; funded mission execution and actual OS notification delivery still require acceptance testing.
- Governance layout previews were checked at 390px, 834px and 1440px, including community search. The latest mobile privacy changes also passed an iOS Hermes bundle export; this is not a new signed IPA or physical-device acceptance test.
- Updating the extension does not update an installed iOS/Android app. Mobile UI and configuration changes take effect in a new app build.

## Build to share

- **Extension:** `apps/extension/releases/grape_wallet_extension.0.5.312.zip`
- **Checksum:** `apps/extension/releases/grape_wallet_extension.0.5.312.zip.sha256`
- Update the existing extension installation and reload its wallet page to use the new build.

---

# Grape Wallet 0.5.279

This entry covers extension and mobile changes since 0.5.271. Earlier release notes are preserved below.

## Highlights

- Enjoy responsive iPad and Android tablet layouts with a persistent sidebar and better use of larger screens.
- Stake SOL, manage stake accounts, and withdraw directly in the mobile app, with a **Max** shortcut for withdrawals.
- Find **Assets / NFTs / Staking** below the portfolio actions, with tabs that adapt to the selected chain.
- Browse NFTs in a dedicated mobile gallery with search, collection details, and improved Solana discovery.
- Approve requests with one clear **Approve** button using your enabled authentication method, with a separate password or passcode fallback.
- Understand transaction risks through clearer red warnings and plain-language explanations.
- Search more reliably in Discover with a visible Go button, repeat-search fixes, and retry options when pages stall.
- Use the updated default Solana RPC without displaying its endpoint or API key in the wallet interface.

## Tablet and portfolio navigation

- Tablet layouts use a persistent sidebar, adaptive portfolio columns, and bounded forms rather than stretching the phone layout.
- Portfolio section tabs sit beneath Send, Swap and Bridge, replacing the Assets heading with a discreet text selector.
- Staking appears only for Solana. NFTs appears only for chains with supported discovery. Changing chains returns to Assets.

## Staking and NFTs

- Added native SOL staking overview, account details, searchable validators, and stake and withdrawal review flows to iOS and Android.
- Added a Max shortcut to fill the full stake-account withdrawal amount in the extension and mobile app; network rules still determine availability.
- Added a responsive NFT gallery with search, details, pagination, retry, and distinct empty and unavailable states.
- Solana NFT indexing uses a dedicated mainnet indexer independently of the transaction RPC. Custom RPC credentials are not forwarded to that indexer.
- NFTs already loaded with Assets remain visible if a gallery refresh fails, scoped to the selected wallet and chain.

## Clearer approvals

- Replaced competing authentication buttons with **Reject** and one primary **Approve** action.
- When reauthentication is required, Approve uses enabled device authentication or the wallet's passkey flow. A separate password/passcode fallback remains available for supported wallets.
- Warning panels use a red surface, readable text, and alert semantics rather than relying on the theme accent.
- Unknown-program warnings explain that Grape may not be able to show every effect. Missing balance previews explicitly warn that funds may still move.
- Verification errors remain visible, and competing actions are disabled during verification.

## Discover search

- Prevented background page updates from overwriting address-bar text while typing.
- Repeating the same search now reloads the page, and the address bar includes a visible Go button.
- Pages that take longer than 25 seconds show retry and external-browser options instead of an indefinite loading indicator.

## Validation and availability

- Mobile/shared regression tests, mobile and extension TypeScript checks, targeted lint, extension production build, and iOS/Android production Hermes exports passed during development.
- The updated Solana NFT loader returned 24 unique NFTs for the public wallet supplied for read-only verification.
- Physical-device biometric/passkey prompts, Discover browsing, and funded staking flows still require device acceptance testing. No real requests were signed or broadcast during these checks.
- Mobile changes require an updated iOS/Android app build. Updating the extension does not update an installed mobile app.

---

# Grape Wallet 0.5.271

**Released November 8, 2026.** This entry covers extension changes since 0.5.258. Earlier release notes are preserved below.

## Highlights

- Open a DAO's full governance.so interface inside its Grape workspace, with an **Overview / Full governance** switch.
- Give embedded governance more room with a compact desktop wallet strip and fewer repeated headers.
- See collection floor prices, the NFT's last indexed sale, and its current Tensor listing price before choosing a listing price.
- Correct ETH balance display and swap estimates, and keep swap failures visible instead of silently refreshing the form.
- Keep successfully discovered stake accounts visible when an RPC provider cannot complete every authority lookup.

## Governance and fullscreen layout

- Full governance follows the selected DAO and provides **Reload** and **Open externally** controls.
- Enabled wallet-provider injection inside governance.so frames so the embedded site can request connection and signing through Grape's existing approval flow.
- Kept the native overview for voting power, community assets, reputation, verification, and proposal actions.
- In desktop Full governance mode, condensed the wallet banner into a single strip, placed Back, DAO name, and the view switch on one row, and removed duplicate tabs and headings. The embedded page uses the remaining viewport height.

## NFT prices and Tensor

- Added collection floor price and the NFT's last indexed sale in SOL, with the sale date and a transaction link when available.
- Floor and sale-history data comes from Magic Eden; the Tensor listing price comes from its on-chain listing account. Sources and refresh times are labelled.
- Resolves collection pricing by the indexed mint's collection, rather than assuming the NFT's symbol identifies a collection.
- Excludes listings, bids, transfers, other mints, and explicitly non-SOL payments from the last-sale figure.
- Reads up to 300 recent indexed activities when searching for a sale. Unavailable prices and missing history remain explicitly unavailable; they are not displayed as zero.
- Market-data failures do not block the existing Tensor listing and cancellation flow.

## Ethereum balances and swaps

- Fixed native ETH balances above approximately 0.009 ETH being incorrectly marked unavailable and omitted from the portfolio total.
- Corrected LI.FI output-token decimals so estimates such as ETH to USDC display the actual amount instead of rounding to zero.
- Added estimated output with its token symbol, minimum received, and native-token USD pricing in the swap form.
- Preserves quoted gas settings, checks quote account/network consistency, handles exact-amount Ethereum token approvals, and checks confirmed transaction status.
- Added the Ledger Ethereum swap signing path, including separate token-approval confirmations and connected-account matching. Ledger swaps use device confirmation rather than a wallet-password field.
- Stopped submission-state changes from triggering a quote refresh that clears the error. Failed swaps retain their error and offer an explicit quote retry.

## Solana staking

- Staker and withdrawal-authority discovery now complete independently. One unavailable index no longer discards the successful lookup.
- The configured Shyft RPC was verified to accept the staker lookup and reject the withdrawal-authority lookup as an unsupported index. RPC fallback remains in place.
- Partial discovery shows an explicit warning and labels the displayed totals as loaded accounts and loaded delegation. Withdraw-only accounts may be missing while that lookup remains unavailable.
- Fixed the Shyft API fallback to read its documented `result.data` response and correctly convert whole-SOL amounts to lamports.

## Mobile source changes — separate app build

- New browser tabs start blank with an empty address field ready for input.
- Browser controls show the number of open tabs, and blank tabs survive restoration.
- Moved app shortcuts behind the browser menu.
- These mobile changes are not installed by the extension ZIP.

## Validation and availability

- Targeted automated tests, extension typechecks, and production packaging passed for these changes. The v0.5.271 ZIP's manifest version, archive integrity, and SHA-256 were verified.
- Public market-data responses and the configured Shyft discovery filters were checked with read-only requests.
- Physical Ledger execution has not been verified. Ledger support remains specific to the chain and action; this release does not enable every Ledger action.
- Embedded governance wallet connection and signing still require an end-to-end browser test. Native governance and the external-page fallback remain available.
- Market coverage depends on the source; collection floor is a reference listing price, not a guaranteed sale price for an individual NFT.

## Build to share

- **Extension:** `apps/extension/releases/grape_wallet_extension.0.5.271.zip`
- **Checksum:** `apps/extension/releases/grape_wallet_extension.0.5.271.zip.sha256`
- Update the existing extension installation and reload its wallet page to use the new build.
- A shorter announcement is available in `RELEASE_NOTES_DISCORD.md`.

---

# Grape Wallet 0.5.258

**Version 0.5.258** simplifies swap amount selection in the extension.

## Swap controls

- Added **Half** and **Max** shortcuts beside the sell-token balance, replacing the separate 25%, 50%, 75%, and Max button row.
- Long balance values now truncate to fit the available space, with the full value available on hover.
- Added hover styling and a visible keyboard-focus outline for the new shortcuts.

---

# Grape Wallet 0.5.257

**Version 0.5.257** brings an expanded wallet dashboard, a community workspace, a redesigned NFT gallery, and native Tensor listing tools. This entry covers extension improvements since 0.5.238; the previous release notes are preserved below.

## Highlights

- Explore a more balanced desktop dashboard with sidebar navigation, portfolio allocation, asset details, and inline swap controls.
- Browse collectibles in a searchable gallery with collection filters and adjustable card density.
- List supported Solana NFTs on Tensor and cancel listings directly from Grape, without a Tensor API key.
- Bring DAO participation, reputation, and verification together in the community workspace.
- Read chain-specific ecosystem news in Discover.

## NFTs and Tensor

- Added artwork-focused gallery cards, collection counts, search by name or mint, collection filters, and roomy or compact layouts.
- Improved missing-image placeholders and responsive gallery sizing.
- Kept **View on Tensor** inside NFT details, removing repeated marketplace links from gallery cards.
- Moved marketplace controls below the NFT header into a compact, collapsed **Sell or manage on Tensor** section.
- Added fixed-price SOL listings with a seven-day expiry and listing cancellation for supported NFTs on Solana mainnet.
- Added transaction simulation and a review of the listing price, network fee, and estimated wallet debit including account rent before signing.
- Supports local wallet signing and Ledger signing; watch-only wallets cannot list or cancel.
- Tracks listings submitted through Grape locally so they can still be managed after the NFT moves into Tensor escrow.
- Hides the listings section when no listing accounts are found for the current wallet and removes **Not listed** entries.
- Added transaction links and pending-confirmation handling to reduce accidental duplicate submissions.
- Fixed the Tensor SDK browser build failure caused by a Node-only metadata dependency.

## Dashboard and appearance

- Refined the Grape theme with dark navy surfaces, subtle violet gradients, and coordinated borders and controls.
- Improved expanded-view proportions, asset rows, hover states, Discover cards, and Settings spacing.
- Added a dedicated expand icon to the extension popup and aligned header icon sizes.
- Simplified the balance header: click the total to hide or reveal balances, with an inline eye icon shown on hover or keyboard focus.
- Renamed **Identity & tools** to **Tools** and kept it in the expanded view, restoring the popup’s three-item bottom navigation.
- Added **Reclaim rent** to Tools alongside wallet maintenance and permission inspection.

## Swap and activity

- Brought swap controls inline with the expanded asset dashboard and improved back navigation.
- Widened token selectors with readable names, balances, search, and a close control.
- Fixed dropdown stacking so token choices appear above the quote and swap buttons.
- Simplified activity rows with token icons, transfer direction, counterparties, and signed amounts when transaction data provides them.
- Preserved neutral labels when transfer details are unavailable and retained failed or uncertain transaction states.

## Community and governance

- Added a community workspace connecting DAO participation with explicitly associated reputation and verification spaces.
- Uses Grape’s known shared realm address for its reputation and verification integrations; other DAOs are not assumed to share those addresses.
- Improved Governance spacing and direct navigation to participation settings.
- Added a fallback RPC path for native stake-account discovery when the configured provider rejects the query.

## Discover news

- Added Solana ecosystem news alongside developer changelogs.
- Added feeds from the Ethereum Foundation, Sui, and Zcash Foundation for their respective chains.
- Includes a direct Monad news link where a usable feed is unavailable.
- Added per-source caching, deduplication, date ordering, and fallback source links when feeds fail.

## Availability and validation

- The dashboard, gallery, Tools, feed, and Tensor changes in this entry apply to the extension. Native mobile parity is not included in this update.
- Native Tensor listing supports eligible original SPL-token NFTs and programmable NFTs without custom authorization rule sets. Unsupported assets can be opened on Tensor from their detail view.
- Compressed NFTs, Token-2022 NFTs, and Metaplex Core assets are not supported by the native listing flow. Instant sales and offer discovery are not included.
- The listings section tracks submissions made through this Grape installation; it does not discover every listing made elsewhere.
- Extension TypeScript checks and production builds passed. The Tensor helper and URL tests passed (13 tests). A live NFT listing or cancellation has not been submitted during validation.

---

# Grape Wallet 0.5.238

**Version 0.5.238** expands Bridge to external recipients, adds Zcash apps and tools, introduces soft color fades for the Grape theme, and makes mobile browsing more compact. This build also includes the governance, Community, private-send, and transparent Zcash improvements described below.

## Highlights

- Added a shared Zcash Discover directory on extension and mobile, featuring exchanges, an explorer, community sites, and learning resources.
- Replaced the flat black background in the Grape theme with soft violet, plum, and blue fades, plus coordinated panels and navigation on extension and mobile.
- Mobile browser controls now collapse when navigating, keeping the current URL and loading indicator visible. Tap the URL or menu to expand the controls again.
- Updated the default Solana mainnet RPC to Shyft on extension and mobile. Custom RPC selections remain respected, and mobile devnet uses its own endpoint.
- Bridge to an external recipient by pasting an address, or select a saved wallet, on extension and mobile. Supported destinations no longer require owning a wallet on that chain. Recipient validation and quote invalidation protect against stale recipient selections.
- Grape now discovers the Solana DAOs a wallet actively participates in and displays its community, council, and delegated voting power.
- Governance discovery uses indexed Solana RPC calls and no longer depends on Shyft GraphQL.
- DAOs with no voting power are hidden, while participating DAOs are ordered from highest to lowest voting power.
- Active proposals load when a DAO is opened, reducing the initial Governance loading time.
- Selecting a DAO now shows live voting first and its five most recent proposals underneath, including recorded wallet and delegated votes.
- Proposal cards show vote choices, current totals, voting deadlines, available voting sources, and how the wallet or its delegates have already voted.
- Added optional private token sends through Houdini with quote review, route costs, delivery estimates, and persistent order tracking.
- Redesigned Send privacy as a compact selector below the recipient instead of a large panel above the form.
- Improved OG Reputation and Verification presentation in Community on extension and mobile.
- Manual portfolio refresh now bypasses fresh caches, reloads balances and market data, and cycles through compact refresh, loading, and updated icons without resizing the header.
- Added transparent Zcash accounts, balances, activity, receive, send, import, and dapp connection support to extension and mobile.
- Adds native ZEC as a Bridge destination from supported Solana and Ethereum funding wallets through reviewed Houdini deposit orders.
- Redesigns Bridge with one compact header, a readable amount and asset row, compact destination controls, and correctly truncated wallet addresses.

## Bridge

- Choose a saved destination wallet or paste an external recipient address on extension and mobile.
- Supported destination chains no longer require owning a wallet on that chain in Grape.
- Validate recipient addresses for the selected destination chain before requesting a route.
- Clear old quotes when the recipient, amount, or destination chain changes. Reject execution if the quoted recipient no longer matches the selected recipient.
- Deliver native ZEC from supported Solana and Ethereum wallets through Houdini deposit-address exchange routes when a backend is configured.
- Review the provider quote, create a tracked order, then confirm its deposit through Send. Creating an order does not move funds.
- Fixed Bridge layout overflow from long addresses and selectors. Destination controls and address previews stay within the extension width.
- Removed the duplicate Bridge heading and tightened the amount, balance, and destination layout.

## Appearance and mobile browser

- Added a static, layered violet, plum, and blue background to the Grape theme on extension and mobile.
- Coordinated the Grape theme’s panels, borders, secondary text, and bottom navigation with the new background.
- Limited the visual changes to the Grape theme.
- Mobile browser navigation dismisses the keyboard and collapses tabs, address editing, favorites, and menu controls into a compact URL bar.
- The compact bar shows the current URL, including navigation changes and redirects, with a loading indicator while the page loads.
- Tap the URL or menu to restore the full browser controls; back navigation remains available in the compact bar.

## Zcash

- Adds Zcash as a selectable chain in the extension and mobile wallet.
- New and restored wallet sets derive a transparent Zcash account at `m/44'/133'/0'/0/0`.
- Existing mnemonic wallet sets add their missing Zcash account automatically on the next successful extension unlock or mobile state load.
- Supports transparent-address receive, indexed balances and activity, private-key import, watch-only import in the extension, and locally signed transparent ZEC sends.
- Adds a Grape Zcash dapp provider on `window.grapewallet.zcash`, `window.grapeZcash`, and `window.zcash` when that name is available.
- Supports `zcash_requestAccounts`, `zcash_getAccounts`, `zcash_getAddresses`, `zcash_getBalance`, `zcash_sendTransaction`, and `zcash_disconnect` with wallet approvals.
- Adds a configurable Zcash indexed API endpoint through `VITE_GRAPE_ZCASH_INDEXER_URL` on extension and `EXPO_PUBLIC_ZCASH_INDEXER_URL` on mobile.
- Added the same seven Discover entries on extension and mobile: Houdini Swap, ChangeNOW, Zexplorer, Zcash.me, ZecHub, the official Zcash ecosystem directory, and the community forum.
- Labels this directory **Zcash apps & tools**. Listings are website shortcuts, not a guarantee that a site supports connecting to Grape.
- Direct website connections require the site to integrate Grape’s Zcash provider. Zcash WalletConnect QR pairing is not included.
- Clearly labels Zcash transfers as transparent. Shielded and Unified Address spending is not included in this release.

## Governance

### Faster DAO discovery

- Replaced the unsupported governance GraphQL path with indexed RPC account queries.
- Detects community, council, and delegated governance participation for the active Solana wallet.
- Filters out DAOs where all detected voting-power balances are zero.
- Sorts participating DAOs by total voting power in descending order.
- Loads DAO membership first and fetches proposals only after the user selects a DAO.
- Adds request pacing, deduplication, and short-lived caching to reduce redundant RPC calls during refreshes.
- Redesigns the DAO overview as a compact, tappable list matching the Community tab on extension and mobile.
- Hides each zero-value community, council, or delegated balance so every DAO row shows only voting power the wallet can use.
- Replaces the large Governance refresh button with an icon-only control that becomes a loader while RPC data is updating.

### Proposals and voting

- Shows live proposals for the selected DAO, including their voting window and current state.
- Shows the five most recent proposals below live voting, including the recorded wallet or delegated choice when available.
- Identifies proposals that still require action from the wallet.
- Displays named proposal choices and their recorded vote totals.
- Shows whether the wallet has voted and which choice it selected.
- Separately identifies votes and available power supplied through governance delegates.
- Supports current SPL Governance proposal layouts, including version 2 proposal accounts and inherited voting deadlines.
- Keeps direct links to the full proposal on governance.so.

## Community

- Track the Grape DAO (`By2sVGZXwfQq6rAiAM3rNPJ9iQfb5e2QhnF4YjJ4Bip`) by default in Verification and Vine/OG Reputation on extension and mobile. Existing installations receive the default without replacing other tracked spaces.

- Reworked the Community overview into a more compact hierarchy for reputation, verification, and tracked spaces.
- Shows total effective OG Reputation points alongside points from the latest season.
- Displays each reputation space with its community identity and score.
- Groups linked and verified identities by community for easier scanning.
- Added clearer tracked-space, linked-identity, verified-identity, and needs-verification summaries.
- Replaced raw fetch failures with useful loading, refresh, and error states.
- Applied the updated Community experience to both extension and mobile.

## Send and private transfers

### Cleaner Send experience

- Removed the duplicated Send title and excess header space from the extension.
- Moved privacy selection below the recipient as one compact field.
- Opens Public and Private send choices in a focused bottom sheet instead of permanently occupying the form.
- Applied the same privacy selector and review hierarchy to mobile.

### Optional Houdini private sends

- Adds **Private send** as an optional mode for supported tokens and mainnet networks when a Houdini service is configured.
- Uses a same-token private route so the recipient receives the selected asset without a direct wallet-to-wallet transfer.
- Loads private quotes automatically and shows the estimated output, route cost, provider, and delivery time before order creation.
- Surfaces Houdini's actual amount limits and routing errors; for example, an amount below the provider minimum now shows the required minimum.
- Saves active orders locally so they remain visible after reopening the wallet.
- Detects matching active orders and prevents accidental duplicate order creation in both the wallet client and backend service.
- Automatically reconciles interrupted order attempts with Houdini, clears confirmed stale pending markers, and keeps retry available after token or network failures.
- Keeps deposit details bound to the reviewed token, amount, recipient, wallet, and order before signing.
- Routes order funding back through Send with the exact Houdini deposit amount and address for explicit wallet confirmation.
- Keeps Houdini API credentials in the backend service and out of extension and mobile bundles.
- Includes a quick **Use Public send** fallback when a private route is unavailable.
- Keeps the standalone Houdini deposit-address route hidden from Swap for now; Houdini is available through Private send.

## Network defaults

- Set Shyft as the default Solana mainnet RPC in extension, mobile, and shared Solana network configuration.
- Updated the local build configuration and example environment settings to use the new default.
- Preserved user-selected custom RPC endpoints.
- Fixed mobile network selection so a mainnet RPC environment setting cannot override devnet.

## Extension and mobile parity

- Governance membership discovery, voting-power filtering, DAO sorting, recent proposals, proposal details, and recorded-vote visibility are available on both wallet surfaces.
- Community reputation and verification summaries use the same structure across extension and mobile.
- Send privacy, private quote review, active-order protection, and Houdini funding checks share the same core implementation.

## Notes

- Governance only lists DAOs where the wallet currently has positive community, council, or delegated voting power.
- Proposal data is fetched per DAO to keep the initial Governance view responsive.
- Houdini availability depends on the configured backend service, supported assets, provider limits, and network availability. Zcash delivery uses a cross-chain exchange route through Houdini; it is not a LI.FI Zcash bridge.
- A physical mobile device requires a reachable HTTPS Houdini backend; the desktop localhost service is insufficient.
- Mobile changes require an updated app build. The mobile package retains its separate version number.
- Validation includes extension and mobile TypeScript checks, extension production builds, Android bundle exports, and recipient-validation regression tests. Live SOL-to-ZEC quotes were checked; a funded end-to-end Houdini transfer has not been verified.
- Private routing reduces the direct on-chain connection between sender and recipient, but it does not guarantee anonymity.
- Users should review the quoted output, fees, destination, and deposit expiry before funding a private-send order.
