
module.exports = {
    channelName: process.env.FABRIC_CHANNEL || "mychannel",
    chaincodeName: process.env.FABRIC_CHAINCODE || "tawi-id",
    mspId: process.env.FABRIC_MSP_ID || "",
    walletPath: process.env.FABRIC_WALLET_PATH || "",
    enabled: process.env.FABRIC_ENABLED === "true"
};
