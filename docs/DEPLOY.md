# Base Deployment Guide

## Before You Sign

- Use the wallet address you want publicly associated with the project.
- Keep a small amount of ETH on Base for gas.
- Confirm the network is Base Mainnet and chain ID is `8453`.
- Never paste a seed phrase or private key into the app, GitHub, or Remix.
- Review `contracts/BaseBuildLog.sol` before deployment.

## Deploy From the App

1. Open the live Base BuildLog application.
2. Click **Connect wallet** and approve the site connection in Rabby.
3. If shown, click **Switch to Base** and verify chain ID `8453` in Rabby.
4. Click **Deploy BuildLog**.
5. In Rabby, verify that Value is `0 ETH`, inspect the gas estimate, and sign.
6. Wait for the Base confirmation. The app stores the resulting contract address
   in this browser and provides a BaseScan link.

## Create the Builder Record

1. Keep the project name as `Base BuildLog`.
2. Use `https://github.com/ThunkyBin/base-buildlog` as the repository URL.
3. Use `https://thunkybin.github.io/base-buildlog/` as the live app URL.
4. Click **Record project on Base** and approve the transaction.

## Add the First Milestone

1. Select **Add milestone**.
2. Use project ID `1`.
3. Title the milestone `Launched Base BuildLog v1`.
4. Use the GitHub commit URL or deployment transaction URL as proof.
5. Approve the transaction in Rabby.

## Verify the Contract Source

Use the contract address shown by the app and these exact build settings:

- Contract name: `BaseBuildLog`
- Compiler: Solidity `0.8.36`
- Optimization: enabled
- Optimizer runs: `200`
- License: MIT
- Constructor arguments: none

Verification is not another deployment and should not require sending ETH.

## What Becomes Public

Your wallet address, contract address, transaction history, project name, URLs,
and milestone text are permanently public. Do not publish personal or secret
information.
