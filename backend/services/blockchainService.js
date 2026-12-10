
'use strict';

const fabricConfig = require('../config/blockchain');
const Resident = require('../models/Resident');
const Barangay = require('../models/Barangay');

const fabricGateway = require('../../blockchain/gateway/fabricGateway');

const normalizeText = (value) => {
    return String(value || '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
};

const submitResidentProof = async ({
    residentId,
    recordHash,
    version
}) => {
    // Keep blockchain integration disabled until explicitly enabled.
    if (!fabricConfig.enabled) {
        return {
            connected: false,
            status: 'pending',
            transactionId: null,
            alreadyExists: false,
            message: 'Fabric is disabled. The resident hash is prepared but has not been submitted.'
        };
    }

    if (!residentId || !recordHash || !version) {
        throw new Error(
            'Resident ID, record hash, and version are required.'
        );
    }

    // Find the resident in MongoDB.
    const resident = await Resident.findOne({ residentId });

    if (!resident) {
        throw new Error('Resident record was not found in MongoDB.');
    }

    if (!resident.address) {
        throw new Error('Resident address information is missing.');
    }

    const residentBarangay = normalizeText(
        resident.address.barangay
    );

    const residentMunicipality = normalizeText(
        resident.address.municipality
    );

    if (!residentBarangay || !residentMunicipality) {
        throw new Error(
            'Resident barangay or municipality information is missing.'
        );
    }

    // Find an active Barangay using normalized text matching.
    const registeredBarangays = await Barangay.find({
        isActive: true
    }).lean();

    const barangay = registeredBarangays.find((item) => {
        return (
            normalizeText(item.name) === residentBarangay &&
            normalizeText(item.municipality) === residentMunicipality
        );
    });

    if (!barangay) {
        throw new Error(
            `No active Barangay registration matches the resident address. ` +
            `Resident Barangay: "${resident.address.barangay}", ` +
            `Municipality: "${resident.address.municipality}". ` +
            `Please check the Barangay registration in Super Admin.`
        );
    }

    if (!barangay.code) {
        throw new Error(
            'The barangay has no assigned code. Register its code before blockchain submission.'
        );
    }

    // Only non-personal metadata is stored on the blockchain.
    const metadata = JSON.stringify({
        barangayCode: barangay.code,
        version
    });

    try {
        // Check whether this resident already exists on Fabric.
        const existsResult = await fabricGateway.evaluateTransaction(
            'ResidentRecordExists',
            residentId
        );

        if (existsResult.trim() === 'true') {
            const existingResult = await fabricGateway.evaluateTransaction(
                'GetResidentRecord',
                residentId
            );

            const existingRecord = JSON.parse(existingResult);

            if (existingRecord.recordHash === recordHash) {
                return {
                    connected: true,
                    status: 'confirmed',
                    transactionId: null,
                    alreadyExists: true,
                    message: 'This resident record is already anchored on Hyperledger Fabric.'
                };
            }

            throw new Error(
                'A different record hash already exists on Fabric. Use the authorized record update process instead of registering it again.'
            );
        }

        if (existsResult.trim() !== 'false') {
            throw new Error(
                'Unexpected response when checking the resident blockchain record.'
            );
        }

        // Register the resident record on Hyperledger Fabric.
        const submission = await fabricGateway.submitTransactionWithId(
            'RegisterResidentRecord',
            residentId,
            recordHash,
            metadata
        );

        return {
            connected: true,
            status: 'confirmed',
            transactionId: submission.transactionId,
            alreadyExists: false,
            message: 'Resident record successfully anchored on Hyperledger Fabric.'
        };

    } catch (error) {
        throw new Error(
            `Fabric submission failed: ${error.message}`
        );
    }
};

module.exports = {
    submitResidentProof
};
