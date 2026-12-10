
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');

let gateway;
let client;
let network;
let contract;

function readFile(filePath, label) {
    if (!filePath) {
        throw new Error(`${label} path is missing in backend .env`);
    }

    const resolvedPath = path.resolve(filePath);

    if (!fs.existsSync(resolvedPath)) {
        throw new Error(`${label} file does not exist: ${resolvedPath}`);
    }

    return fs.readFileSync(resolvedPath);
}

async function connectToFabric() {
    if (contract) {
        return contract;
    }

    try {
        const requiredVariables = [
            'FABRIC_PEER_ENDPOINT',
            'FABRIC_PEER_HOST_ALIAS',
            'FABRIC_MSP_ID',
            'FABRIC_CHANNEL',
            'FABRIC_CHAINCODE'
        ];

        for (const variable of requiredVariables) {
            if (!process.env[variable]) {
                throw new Error(
                    `Missing environment variable: ${variable}`
                );
            }
        }

        const tlsCertificate = readFile(
            process.env.FABRIC_TLS_CERT,
            'Fabric TLS certificate'
        );

        const clientCertificate = readFile(
            process.env.FABRIC_IDENTITY_CERT,
            'Fabric identity certificate'
        );

        const privateKeyPem = readFile(
            process.env.FABRIC_PRIVATE_KEY,
            'Fabric private key'
        );

        const privateKey = crypto.createPrivateKey(privateKeyPem);

        client = new grpc.Client(
            process.env.FABRIC_PEER_ENDPOINT,
            grpc.credentials.createSsl(tlsCertificate),
            {
                'grpc.ssl_target_name_override':
                    process.env.FABRIC_PEER_HOST_ALIAS
            }
        );

        gateway = connect({
            client,
            identity: {
                mspId: process.env.FABRIC_MSP_ID,
                credentials: clientCertificate
            },
            signer: signers.newPrivateKeySigner(privateKey)
        });

        network = gateway.getNetwork(
            process.env.FABRIC_CHANNEL
        );

        contract = network.getContract(
            process.env.FABRIC_CHAINCODE
        );

        return contract;

    } catch (error) {
        await disconnectFromFabric();
        throw error;
    }
}

async function evaluateTransaction(name, ...args) {
    const activeContract = await connectToFabric();

    const result = await activeContract.evaluateTransaction(
        name,
        ...args
    );

    return Buffer.from(result).toString('utf8');
}

async function submitTransaction(name, ...args) {
    const activeContract = await connectToFabric();

    const result = await activeContract.submitTransaction(
        name,
        ...args
    );

    return Buffer.from(result).toString('utf8');
}

async function submitTransactionWithId(name, ...args) {
    const activeContract = await connectToFabric();

    // Submit asynchronously so we can retrieve the transaction ID.
    const submittedTransaction = await activeContract.submitAsync(
        name,
        {
            arguments: args
        }
    );

    const transactionId = submittedTransaction.getTransactionId();

    const result = Buffer.from(
        submittedTransaction.getResult()
    ).toString('utf8');

    // Wait for the transaction to be committed to the ledger.
    const status = await submittedTransaction.getStatus();

    if (!status.successful) {
        throw new Error(
            `Fabric transaction was not committed successfully. ` +
            `Transaction ID: ${transactionId}. ` +
            `Validation code: ${status.code}. ` +
            `Block number: ${status.blockNumber}`
        );
    }

    return {
        transactionId,
        result,
        status: {
            successful: status.successful,
            code: status.code,
            blockNumber: status.blockNumber.toString(),
            transactionId: status.transactionId
        }
    };
}

async function disconnectFromFabric() {
    if (gateway) {
        gateway.close();
        gateway = undefined;
    }

    if (client) {
        client.close();
        client = undefined;
    }

    network = undefined;
    contract = undefined;
}

module.exports = {
    connectToFabric,
    evaluateTransaction,
    submitTransaction,
    submitTransactionWithId,
    disconnectFromFabric
};
