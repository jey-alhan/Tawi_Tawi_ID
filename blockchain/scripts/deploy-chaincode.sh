
#!/usr/bin/env bash

set -e

echo "===================================="
echo "       TAWI-ID CHAINCODE DEPLOY"
echo "===================================="

PROJECT_DIR="/mnt/c/Users/Acer/Downloads/TAWI-ID"
CHAINCODE_DIR="$PROJECT_DIR/blockchain/chaincode/tawi-id-chaincode"
NETWORK_DIR="$HOME/fabric-samples/test-network"

if [ ! -d "$NETWORK_DIR" ]; then
    echo "ERROR: Fabric test-network directory not found."
    exit 1
fi

if [ ! -f "$CHAINCODE_DIR/index.js" ]; then
    echo "ERROR: Chaincode index.js not found."
    exit 1
fi

if [ ! -f "$CHAINCODE_DIR/lib/tawiIdContract.js" ]; then
    echo "ERROR: Smart contract file not found."
    exit 1
fi

echo "Installing chaincode dependencies..."
cd "$CHAINCODE_DIR"
npm install

echo "Checking JavaScript syntax..."
npm run check

echo "Deploying chaincode to mychannel..."
cd "$NETWORK_DIR"

./network.sh deployCC \
    -ccn tawi-id \
    -ccp "$CHAINCODE_DIR" \
    -ccl javascript \
    -c mychannel

echo "===================================="
echo "Deployment command completed."
echo "===================================="
