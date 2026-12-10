
# Project TAWI-ID Blockchain

Hyperledger Fabric blockchain component for Project TAWI-ID.

## Technology

- Hyperledger Fabric 2.5
- Node.js 20
- JavaScript chaincode
- Fabric Contract API
- Fabric Gateway SDK
- Docker Desktop
- Ubuntu WSL2

## Chaincode transactions

- RegisterResidentRecord
- GetResidentRecord
- UpdateResidentRecord
- VerifyResidentRecord
- GetResidentHistory
- RevokeResidentRecord

## Development network

Channel: mychannel

Chaincode: tawi-id

Organization: Org1MSP

## Installation

Open Ubuntu WSL terminal.

Go to the chaincode directory:

cd /mnt/c/Users/Acer/Downloads/TAWI-ID/blockchain/chaincode/tawi-id-chaincode

Install dependencies:

npm install

Check syntax:

npm run check

## Deployment

The Fabric test network must be running first.

Run:

cd ~/fabric-samples/test-network

./network.sh deployCC \
  -ccn tawi-id \
  -ccp /mnt/c/Users/Acer/Downloads/TAWI-ID/blockchain/chaincode/tawi-id-chaincode \
  -ccl javascript \
  -c mychannel

## Security

- Never store resident personal information directly on the blockchain.
- Store SHA-256 hashes and minimal metadata only.
- Use Fabric CA identities and certificate attributes.
- Protect private keys and certificates.
- Enforce role-based access control.
- Use authorized and controlled test records during development.

## Important

This is a local development implementation, not a production government network.
