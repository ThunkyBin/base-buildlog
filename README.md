# Base BuildLog

Base BuildLog is a wallet-owned onchain portfolio for builders. The contract
records projects and timestamped milestones without holding funds or issuing a
token. The web app connects to an injected EVM wallet, deploys the registry from
the connected address, and writes records to Base Mainnet.

## What It Proves

- The deployment transaction identifies the wallet that created the registry.
- `ProjectCreated` events identify the builder and project repository.
- `MilestoneAdded` events connect later work to proof URLs such as commits,
  releases, and deployed applications.
- All records can be inspected independently through BaseScan and RPC clients.

This is verifiable developer activity, not an airdrop guarantee.

## Product Flow

1. Connect Rabby or another injected EVM wallet.
2. Switch to Base Mainnet (`8453`).
3. Deploy `BaseBuildLog` from the connected wallet.
4. Record the GitHub project.
5. Add milestones with GitHub commit or BaseScan proof links.

## Contract Safety

- No payable functions
- No token minting
- No ETH custody or transfer logic
- No delegate calls or upgrade hooks
- Only the project's builder can modify that project's status or milestones
- Bounded string lengths to limit accidental gas-heavy writes

The contract is a learning and portfolio project. Review the source before
signing and obtain an independent audit before adapting it for high-value use.

## Run Locally

```bash
npm install
npm test
npm run dev
```

Open `http://127.0.0.1:4181/base-buildlog/`.

## Production Build

```bash
npm run build
npm run preview
```

The build is written to `dist/` and configured for GitHub Pages at
`/base-buildlog/`.

## Solidity Build

`npm run compile` compiles `contracts/BaseBuildLog.sol` with optimization enabled
for 200 runs. It writes the deployable artifact to `artifacts/` and the browser
deployment module to `src/generated/`.

## Deployment Guide

See [docs/DEPLOY.md](docs/DEPLOY.md) for the exact wallet flow and contract
verification settings.

## License

MIT
