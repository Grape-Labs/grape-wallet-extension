# Grape Wallet 0.5.332 — Christmas update 🎄

## Highlights

- Sign supported **Solana transactions with Ledger** directly in the extension’s approval window.
- See the **network, address and QR code** together on Receive. Switching wallets clears the previous QR code.
- **Burn eligible Solana collectibles and reclaim rent** from the NFT detail screen. Review the collectible carefully before typing **BURN**. This action is permanent.
- Choose **Move from another device** during setup to transfer a wallet using a Grape QR code and pairing code.

**SUI support is ending in the extension.** If your SUI wallets are hidden, show them again in wallet settings. Keep your original device until you’ve moved your assets to a supported SUI wallet.

Merry Christmas from Grape! 🍇

---

### Android APK

## Version 0.5.332

The Christmas update brings the extension’s latest wallet setup and Receive improvements to **Android**. You can also pull down to refresh your portfolio or activity.

See **Grape Wallet Extension Beta** for the full release notes.

https://expo.dev/accounts/collabxdao/projects/grape-wallet-mobile/builds/d14e6e59-0b7e-4fc4-aa14-3335bad35727

---

### iOS IPA

## Version 0.5.332

The Christmas update brings the extension’s latest wallet setup and Receive improvements to **iOS**. You can also pull down to refresh your portfolio or activity.

See **Grape Wallet Extension Beta** for the full release notes.

This preview is for registered iOS devices.

https://expo.dev/accounts/collabxdao/projects/grape-wallet-mobile/builds/3fc107b9-aee4-4305-88cb-d22fa3f45c9f

---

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
