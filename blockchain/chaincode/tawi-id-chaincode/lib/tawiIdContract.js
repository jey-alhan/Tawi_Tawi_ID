
'use strict';

const { Contract } = require('fabric-contract-api');

class TawiIdContract extends Contract {

    // ==========================================
    // ACCESS CONTROL
    // ==========================================

    getRole(ctx) {
        return ctx.clientIdentity.getAttributeValue('role');
    }

    requireRole(ctx, allowedRoles) {
        const role = this.getRole(ctx);

        if (!role || !allowedRoles.includes(role)) {
            throw new Error('Access denied: unauthorized Fabric identity.');
        }
    }

    // ==========================================
    // VALIDATION
    // ==========================================

    validateResidentId(residentId) {
        if (
            !residentId ||
            typeof residentId !== 'string' ||
            !/^[A-Za-z0-9_-]{3,64}$/.test(residentId)
        ) {
            throw new Error('Invalid resident ID.');
        }
    }

    validateHash(hash) {
        if (
            !hash ||
            typeof hash !== 'string' ||
            !/^[a-fA-F0-9]{64}$/.test(hash)
        ) {
            throw new Error('A valid SHA-256 hash is required.');
        }
    }

    validateBarangayCode(code) {
        if (
            !code ||
            typeof code !== 'string' ||
            !/^[A-Za-z0-9_-]{2,32}$/.test(code)
        ) {
            throw new Error('Invalid barangay code.');
        }
    }

    validateMetadata(metadata) {
        let safeMetadata;

        try {
            safeMetadata = JSON.parse(metadata);
        } catch {
            throw new Error('Metadata must be valid JSON.');
        }

        if (
            !safeMetadata ||
            typeof safeMetadata !== 'object' ||
            Array.isArray(safeMetadata)
        ) {
            throw new Error('Metadata must be a JSON object.');
        }

        return safeMetadata;
    }

    getTimestamp(ctx) {
        const timestamp = ctx.stub.getTxTimestamp();

        return new Date(
            Number(timestamp.seconds) * 1000 +
            Math.floor(Number(timestamp.nanos || 0) / 1000000)
        ).toISOString();
    }

    async ResidentRecordExists(ctx, residentId) {
        const data = await ctx.stub.getState(residentId);
        return data && data.length > 0;
    }

    // ==========================================
    // REGISTER RESIDENT BLOCKCHAIN RECORD
    // ==========================================

    async RegisterResidentRecord(ctx, residentId, recordHash, metadata) {
        this.requireRole(ctx, ['super_admin']);

        this.validateResidentId(residentId);
        this.validateHash(recordHash);

        if (await this.ResidentRecordExists(ctx, residentId)) {
            throw new Error('Resident record already exists.');
        }

        const safeMetadata = this.validateMetadata(metadata);

        const timestamp = this.getTimestamp(ctx);

        const record = {
            residentId,
            recordHash: recordHash.toLowerCase(),
            metadata: safeMetadata,
            status: 'ACTIVE',
            version: 1,
            createdAt: timestamp,
            updatedAt: timestamp,
            createdBy: ctx.clientIdentity.getID(),
            updatedBy: ctx.clientIdentity.getID()
        };

        await ctx.stub.putState(
            residentId,
            Buffer.from(JSON.stringify(record))
        );

        return JSON.stringify(record);
    }

    // ==========================================
    // GET RESIDENT BLOCKCHAIN RECORD
    // ==========================================

    async GetResidentRecord(ctx, residentId) {
        this.requireRole(ctx, [
            'resident',
            'barangay_officer',
            'super_admin'
        ]);

        this.validateResidentId(residentId);

        const data = await ctx.stub.getState(residentId);

        if (!data || data.length === 0) {
            throw new Error('Resident record not found.');
        }

        const record = JSON.parse(data.toString());

        // Barangay Officers may only access their assigned barangay.
        if (this.getRole(ctx) === 'barangay_officer') {
            const officerBarangay =
                ctx.clientIdentity.getAttributeValue('barangay_code');

            this.validateBarangayCode(officerBarangay);

            if (record.metadata?.barangayCode !== officerBarangay) {
                throw new Error(
                    'Access denied: resident belongs to another barangay.'
                );
            }
        }

        return JSON.stringify(record);
    }

    // ==========================================
    // UPDATE RESIDENT BLOCKCHAIN RECORD
    // ==========================================

    async UpdateResidentRecord(ctx, residentId, newRecordHash, metadata) {
        this.requireRole(ctx, ['super_admin']);

        this.validateResidentId(residentId);
        this.validateHash(newRecordHash);

        const data = await ctx.stub.getState(residentId);

        if (!data || data.length === 0) {
            throw new Error('Resident record not found.');
        }

        const record = JSON.parse(data.toString());

        if (record.status !== 'ACTIVE') {
            throw new Error('Only active records can be updated.');
        }

        const safeMetadata = this.validateMetadata(metadata);

        record.recordHash = newRecordHash.toLowerCase();
        record.metadata = safeMetadata;
        record.version += 1;
        record.updatedAt = this.getTimestamp(ctx);
        record.updatedBy = ctx.clientIdentity.getID();

        await ctx.stub.putState(
            residentId,
            Buffer.from(JSON.stringify(record))
        );

        return JSON.stringify(record);
    }

    // ==========================================
    // VERIFY RESIDENT BLOCKCHAIN RECORD
    // ==========================================

    async VerifyResidentRecord(ctx, residentId, submittedHash) {
        this.requireRole(ctx, [
            'resident',
            'barangay_officer',
            'super_admin'
        ]);

        this.validateResidentId(residentId);
        this.validateHash(submittedHash);

        const data = await ctx.stub.getState(residentId);

        if (!data || data.length === 0) {
            return JSON.stringify({
                valid: false,
                message: 'Resident record not found.'
            });
        }

        const record = JSON.parse(data.toString());

        if (this.getRole(ctx) === 'barangay_officer') {
            const officerBarangay =
                ctx.clientIdentity.getAttributeValue('barangay_code');

            this.validateBarangayCode(officerBarangay);

            if (record.metadata?.barangayCode !== officerBarangay) {
                throw new Error(
                    'Access denied: resident belongs to another barangay.'
                );
            }
        }

        const valid =
            record.status === 'ACTIVE' &&
            record.recordHash === submittedHash.toLowerCase();

        return JSON.stringify({
            residentId,
            valid,
            status: record.status,
            version: record.version,
            message: valid
                ? 'Record hash matches the blockchain record.'
                : 'Record hash does not match or record is inactive.'
        });
    }

    // ==========================================
    // BARANGAY RESIDENCY VERIFICATION
    // ==========================================

    async VerifyBarangayResidency(ctx, residentId, decision) {
        this.requireRole(ctx, ['barangay_officer']);

        this.validateResidentId(residentId);

        const officerBarangay =
            ctx.clientIdentity.getAttributeValue('barangay_code');

        this.validateBarangayCode(officerBarangay);

        if (!['APPROVED', 'REJECTED'].includes(decision)) {
            throw new Error(
                'Decision must be APPROVED or REJECTED.'
            );
        }

        const data = await ctx.stub.getState(residentId);

        if (!data || data.length === 0) {
            throw new Error('Resident record not found.');
        }

        const resident = JSON.parse(data.toString());

        if (resident.status !== 'ACTIVE') {
            throw new Error('Resident record is not active.');
        }

        const residentBarangay = resident.metadata?.barangayCode;

        if (!residentBarangay) {
            throw new Error(
                'Resident record has no registered barangay code.'
            );
        }

        if (residentBarangay !== officerBarangay) {
            throw new Error(
                'Access denied: resident belongs to another barangay.'
            );
        }

        const verificationKey =
            `BARANGAY_VERIFICATION:${residentId}`;

        const verification = {
            residentId,
            barangayCode: officerBarangay,
            decision,
            verifiedAt: this.getTimestamp(ctx),
            verifiedBy: ctx.clientIdentity.getID()
        };

        await ctx.stub.putState(
            verificationKey,
            Buffer.from(JSON.stringify(verification))
        );

        return JSON.stringify(verification);
    }

    // ==========================================
    // GET BARANGAY VERIFICATION
    // ==========================================

    async GetBarangayVerification(ctx, residentId) {
        this.requireRole(ctx, [
            'barangay_officer',
            'super_admin'
        ]);

        this.validateResidentId(residentId);

        const residentBytes = await ctx.stub.getState(residentId);

        if (!residentBytes || residentBytes.length === 0) {
            throw new Error('Resident record not found.');
        }

        const resident = JSON.parse(residentBytes.toString());

        if (resident.status !== 'ACTIVE') {
            throw new Error('Resident record is not active.');
        }

        if (this.getRole(ctx) === 'barangay_officer') {
            const officerBarangay =
                ctx.clientIdentity.getAttributeValue('barangay_code');

            this.validateBarangayCode(officerBarangay);

            if (resident.metadata?.barangayCode !== officerBarangay) {
                throw new Error(
                    'Access denied: resident belongs to another barangay.'
                );
            }
        }

        const verificationKey =
            `BARANGAY_VERIFICATION:${residentId}`;

        const verificationBytes =
            await ctx.stub.getState(verificationKey);

        if (!verificationBytes || verificationBytes.length === 0) {
            throw new Error(
                'No barangay verification record found.'
            );
        }

        return verificationBytes.toString();
    }

    // ==========================================
    // GET RESIDENT BLOCKCHAIN HISTORY
    // ==========================================

    async GetResidentHistory(ctx, residentId) {
        this.requireRole(ctx, ['super_admin']);

        this.validateResidentId(residentId);

        const iterator = await ctx.stub.getHistoryForKey(residentId);
        const history = [];

        try {
            let result = await iterator.next();

            while (!result.done) {
                const item = result.value;

                history.push({
                    transactionId: item.txId,
                    timestamp: item.timestamp,
                    isDelete: item.isDelete,
                    record: item.value
                        ? JSON.parse(item.value.toString())
                        : null
                });

                result = await iterator.next();
            }

        } finally {
            await iterator.close();
        }

        return JSON.stringify(history);
    }

    // ==========================================
    // REVOKE RESIDENT RECORD
    // ==========================================

    async RevokeResidentRecord(ctx, residentId, reason) {
        this.requireRole(ctx, ['super_admin']);

        this.validateResidentId(residentId);

        if (
            !reason ||
            typeof reason !== 'string' ||
            !reason.trim()
        ) {
            throw new Error('A revocation reason is required.');
        }

        if (reason.trim().length > 1000) {
            throw new Error('Revocation reason is too long.');
        }

        const data = await ctx.stub.getState(residentId);

        if (!data || data.length === 0) {
            throw new Error('Resident record not found.');
        }

        const record = JSON.parse(data.toString());

        if (record.status === 'REVOKED') {
            throw new Error('Resident record is already revoked.');
        }

        record.status = 'REVOKED';
        record.revocationReason = reason.trim();
        record.updatedAt = this.getTimestamp(ctx);
        record.updatedBy = ctx.clientIdentity.getID();

        await ctx.stub.putState(
            residentId,
            Buffer.from(JSON.stringify(record))
        );

        return JSON.stringify(record);
    }
}

module.exports = TawiIdContract;
