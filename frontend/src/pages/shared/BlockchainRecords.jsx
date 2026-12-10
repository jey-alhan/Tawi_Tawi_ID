
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Blocks,
    RefreshCw,
    Search,
    ShieldCheck,
    ShieldAlert,
    Clock,
    Hash,
    Database,
    AlertCircle,
    Radio
} from "lucide-react";

import api from "../../services/api";
import "./BlockchainRecords.css";

const AUTO_REFRESH_INTERVAL = 5000;

const BlockchainRecords = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);

    const isFetching = useRef(false);

    const fetchRecords = useCallback(async (manual = false, initial = false) => {
        if (isFetching.current) return;

        isFetching.current = true;

        if (initial) setLoading(true);
        if (manual) setRefreshing(true);

        try {
            const response = await api.get("/blockchain/records");

            const data = response.data?.records || [];
            const safeRecords = Array.isArray(data) ? data : [];

            setRecords(safeRecords);
            setLastUpdated(new Date());
            setError("");

        } catch (err) {
            console.error("Blockchain records error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load blockchain records."
            );
        } finally {
            isFetching.current = false;
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchRecords(false, true);

        const interval = setInterval(() => {
            if (document.visibilityState === "visible") {
                fetchRecords();
            }
        }, AUTO_REFRESH_INTERVAL);

        return () => clearInterval(interval);
    }, [fetchRecords]);

    const confirmedCount = records.filter(
        record => record.status === "confirmed"
    ).length;

    const failedCount = records.filter(
        record => record.status === "failed"
    ).length;

    const filteredRecords = records.filter(record => {
        const keyword = search.toLowerCase();

        const searchableValues = [
            record.transactionId,
            record.recordHash,
            record.network,
            record.status,
            record.version,
            record.resident?.residentId,
            record.resident?.status
        ];

        return searchableValues
            .filter(value => value !== undefined && value !== null)
            .some(value =>
                String(value).toLowerCase().includes(keyword)
            );
    });

    const formatDate = date => {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "—";

        return parsedDate.toLocaleString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const shortenValue = value => {
        if (!value) return "—";

        const text = String(value);

        return text.length > 24
            ? `${text.slice(0, 12)}...${text.slice(-8)}`
            : text;
    };

    const copyToClipboard = async value => {
        if (!value) return;

        try {
            await navigator.clipboard.writeText(String(value));
        } catch (err) {
            console.error("Unable to copy value:", err);
        }
    };

    const getStatusIcon = status => {
        if (status === "confirmed") return <ShieldCheck size={14} />;
        if (status === "failed") return <ShieldAlert size={14} />;

        return <Clock size={14} />;
    };

    return (
        <div className="blockchain-records-page">

            <div className="blockchain-page-header">
                <div className="blockchain-page-title">
                    <div className="blockchain-title-icon">
                        <Blocks size={23} />
                    </div>

                    <div>
                        <h1>Blockchain Records</h1>
                        <p>
                            Monitor resident record proofs submitted to
                            Hyperledger Fabric.
                        </p>
                    </div>
                </div>

                <button
                    className="blockchain-refresh-button"
                    onClick={() => fetchRecords(true)}
                    disabled={loading || refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "refresh-spinning" : ""}
                    />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            <div className="blockchain-info-banner">
                <ShieldCheck size={19} />

                <div>
                    <strong>Blockchain proof records</strong>
                    <p>
                        MongoDB stores the transaction references and
                        SHA-256 hashes. Personal resident information
                        remains in the application database.
                    </p>
                </div>
            </div>

            <div className="blockchain-live-indicator">
                <Radio size={15} />
                <span>Automatic updates enabled</span>
                <span className="blockchain-live-dot"></span>
                <span>Every 5 seconds</span>

                {lastUpdated && (
                    <span className="blockchain-last-updated">
                        Last updated: {lastUpdated.toLocaleTimeString("en-PH")}
                    </span>
                )}
            </div>

            <div className="blockchain-stats-grid">

                <div className="blockchain-stat-card">
                    <div className="blockchain-stat-icon">
                        <Database size={20} />
                    </div>
                    <div>
                        <span>Total Records</span>
                        <h2>{records.length}</h2>
                    </div>
                </div>

                <div className="blockchain-stat-card">
                    <div className="blockchain-stat-icon verified">
                        <ShieldCheck size={20} />
                    </div>
                    <div>
                        <span>Confirmed Records</span>
                        <h2>{confirmedCount}</h2>
                    </div>
                </div>

                <div className="blockchain-stat-card">
                    <div className="blockchain-stat-icon failed">
                        <ShieldAlert size={20} />
                    </div>
                    <div>
                        <span>Failed Records</span>
                        <h2>{failedCount}</h2>
                    </div>
                </div>

            </div>

            <div className="blockchain-records-container">

                <div className="blockchain-records-toolbar">
                    <div>
                        <h2>Transaction History</h2>
                        <p>
                            Resident proof records saved in the application database.
                        </p>
                    </div>

                    <div className="blockchain-search">
                        <Search size={17} />

                        <input
                            type="text"
                            placeholder="Search transactions..."
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                        />
                    </div>
                </div>

                {error && (
                    <div className="blockchain-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>

                        <button onClick={() => fetchRecords(true)}>
                            Try Again
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="blockchain-loading">
                        <RefreshCw size={25} className="refresh-spinning" />
                        <p>Loading blockchain records...</p>
                    </div>
                ) : filteredRecords.length === 0 ? (
                    <div className="blockchain-empty">
                        <div className="blockchain-empty-icon">
                            <Blocks size={30} />
                        </div>

                        <h3>
                            {search
                                ? "No matching records"
                                : "No Blockchain Records Yet"}
                        </h3>

                        <p>
                            {search
                                ? "Try another transaction ID, resident reference, or hash."
                                : "No resident proof records have been saved in the application database yet."}
                        </p>
                    </div>
                ) : (
                    <div className="blockchain-table-wrapper">
                        <table className="blockchain-table">
                            <thead>
                                <tr>
                                    <th>Transaction ID</th>
                                    <th>Resident Reference</th>
                                    <th>Version</th>
                                    <th>Network</th>
                                    <th>Record Hash</th>
                                    <th>Date Recorded</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredRecords.map((record, index) => {
                                    const status = String(
                                        record.status || "pending"
                                    ).toLowerCase();

                                    return (
                                        <tr key={record._id || index}>
                                            <td>
                                                <button
                                                    className="blockchain-copy-value transaction-id"
                                                    onClick={() =>
                                                        copyToClipboard(record.transactionId)
                                                    }
                                                    title="Click to copy"
                                                >
                                                    {shortenValue(record.transactionId)}
                                                </button>
                                            </td>

                                            <td>
                                                {record.resident?.residentId || "—"}
                                            </td>

                                            <td>
                                                {record.version ?? "—"}
                                            </td>

                                            <td>
                                                {record.network || "—"}
                                            </td>

                                            <td>
                                                <button
                                                    className="blockchain-copy-value hash-value"
                                                    onClick={() =>
                                                        copyToClipboard(record.recordHash)
                                                    }
                                                    title="Click to copy hash"
                                                >
                                                    <Hash size={13} />
                                                    {shortenValue(record.recordHash)}
                                                </button>
                                            </td>

                                            <td>
                                                {formatDate(record.createdAt)}
                                            </td>

                                            <td>
                                                <span
                                                    className={`blockchain-status ${status}`}
                                                >
                                                    {getStatusIcon(status)}
                                                    {status}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && !error && filteredRecords.length > 0 && (
                    <div className="blockchain-records-footer">
                        Showing {filteredRecords.length} of {records.length} records
                    </div>
                )}

            </div>
        </div>
    );
};

export default BlockchainRecords;
