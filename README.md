# Onchain Guestbook

A guestbook on [Base](https://base.org). Anyone can sign with a short message, and the message is stored in a smart contract. It includes the contract, tests, a deploy script and a one-file web page.

| Part | What it is |
|------|------------|
| [`contracts/Guestbook.sol`](contracts/Guestbook.sol) | The smart contract |
| [`test/Guestbook.test.js`](test/Guestbook.test.js) | 9 Hardhat tests |
| [`scripts/deploy.js`](scripts/deploy.js) | Deploys to Base Sepolia or Base Mainnet |
| [`frontend/index.html`](frontend/index.html) | A single page to read and sign (no build step) |

## How the contract works

- `sign(message)`: adds a message. Must be 1 to 140 **bytes** (emoji and non-Latin letters take more than one byte).
- One signature per address per minute, to slow down spam.
- `getEntries(offset, limit)`: reads entries in pages, oldest first. `totalEntries()` returns the count.
- `setHidden(id, hidden)`: **owner only**. Marks an entry hidden so apps can skip it.
- Emits `Signed(author, id, message)` for every entry, so indexers can follow it.
- Uses custom errors: `EmptyMessage`, `MessageTooLong`, `TooSoon`, `NoSuchEntry`.

> **Onchain data is permanent.** "Hidden" is only a flag that apps can respect. Anyone can still read the message from the chain. Nobody, including the owner, can edit or delete it. Do not sign anything private.

## Quick start

```bash
npm install
cp .env.example .env      # add PRIVATE_KEY (a throwaway wallet) and optionally BASESCAN_API_KEY
npm test
```

## Deploy

1. Get free test ETH from a Base Sepolia faucet.
2. Deploy to the testnet:

```bash
npm run deploy:sepolia
```

3. The script prints the contract address and the `verify` command. Run the verify command so the contract source is public on BaseScan.
4. Open `frontend/index.html`, set `CONTRACT_ADDRESS` to your address, and open the file in a browser or host it (for example with GitHub Pages).
5. When you are happy, deploy to Base Mainnet with `npm run deploy:base`, and set `NETWORK = 'base'` in the page.

## The web page

- Finds your wallets with EIP-6963 and switches to the right Base network (adding it if needed).
- Reads messages directly from a public RPC, so visitors can read without a wallet.
- Checks the transaction with a dry run first, so you see a clear message such as "Please wait 60 more seconds" instead of a raw wallet error.
- Shows messages as plain text, so a message like `<img onerror=...>` can never run code.
- Optional: set `BUILDER_CODE` at the top of the script to add [Base Builder Code](https://docs.base.org/specifications/builder-codes/overview) attribution to your transactions.

## Ideas to extend it

- Show your Basename or ENS name instead of a short address.
- Add a reply field, or a "like" counter.
- Require a tiny fee to sign, with an owner `withdraw()`.
- Add a Hardhat task that exports all entries to JSON.

## Testing notes

The contract tests cover signing, length limits (including multi-byte characters), the cooldown, paging, and the owner-only hide function. The page was also tested end to end against a local Hardhat node with a mock wallet: connect, switch network, sign, read back, and the cooldown message.

## License

[MIT](LICENSE)
