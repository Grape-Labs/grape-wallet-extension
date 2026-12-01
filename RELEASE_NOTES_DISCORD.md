**🍇 Grape Wallet v0.5.322 — development update**

**USDC bridging**
Send USDC and receive USDC through LI.FI in the extension and mobile app. Ethereum is now the preferred destination, with Solana as the default when sending from Ethereum. Added approval and gas review, mobile **Max USDC**, and checks that block mismatched token quotes.

**Clearer staking returns**
The extension now shows estimated APR and yearly SOL/USD rewards, plus 3-, 6- and 12-month comparisons. These are projections, not historical returns. Stake discovery uses your configured RPC and loads independently of validator metadata.

**Fox mission powerups**
Use owned Fishing Rods, Centurion Spears or Green Blades of Cope in supported single-Fox missions. Deployment review clearly identifies consumables that will be burned. Gallery checks also use fewer RPC requests.

**A discreet mobile reset option**
Forgot your app password or passcode? A small link beneath Unlock lets you reset after confirmation. This removes all local wallets and saved keys; it does not move funds. **Have your recovery phrase, private key or original wallet passkey before resetting.**

**Availability:** These are source updates. Mobile changes require a new app build and have not been published as a new native release. Typechecks, focused tests and iOS/Android bundle exports passed; funded bridge and physical-device acceptance testing remain pending.

---

**🍇 Grape Wallet v0.5.279**

**A better fit for tablets**
Responsive iPad and Android tablet layouts, a persistent sidebar, and discreet **Assets / NFTs / Staking** tabs below the portfolio actions. Tabs adapt to the selected chain.

**Mobile staking and NFT gallery**
Stake SOL and manage stake accounts in the app, with a **Max** withdrawal shortcut. Browse NFTs with search and details, improved Solana indexing, and retained results when a refresh fails.

**Clearer approvals**
One **Approve** button uses your enabled authentication method, with a separate password/passcode fallback. Red warnings now explain unknown programs and missing balance previews in plain language.

**Discover search fixes**
A visible Go button, protection against typed text being overwritten, repeat-search reloads, and retry options when pages stall.

The updated default Solana RPC remains hidden from the wallet interface.

**Availability:** Mobile changes require an updated app build; an extension update does not update the mobile app. Physical-device authentication, browsing, and funded staking acceptance tests remain pending.
