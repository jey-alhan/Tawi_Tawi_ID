
import { useCallback, useEffect, useState } from "react";
import PageHeader from "../../components/PageHeader";
import EmptyState from "../../components/EmptyState";
import api from "../../services/api";

export default function Residents() {
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchResidents = useCallback(async (manual = false) => {
    try {
      if (manual) {
        setRefreshing(true);
      }

      const response = await api.get("/residents");

      const data = response.data;

      const records = Array.isArray(data)
        ? data
        : data.residents || data.data || [];

      setResidents(records);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load resident records."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchResidents();

    const interval = setInterval(() => {
      fetchResidents();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchResidents]);

  return (
    <>
      <PageHeader
        title="Residents"
        description="View resident records assigned to your barangay."
      />

      <section className="content-panel">
        <div className="residents-toolbar">
          <div>
            <span className="live-indicator">
              <span className="live-dot" />
              Live updates
            </span>

            <p className="residents-updated">
              {lastUpdated
                ? `Last updated: ${lastUpdated.toLocaleTimeString()}`
                : "Waiting for resident records..."}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchResidents(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <EmptyState
            title="Loading residents..."
            description="Fetching authorized resident records."
          />
        ) : error ? (
          <EmptyState
            title="Unable to load residents"
            description={error}
          />
        ) : residents.length === 0 ? (
          <EmptyState
            title="No resident records found"
            description="Approved and submitted resident records assigned to your barangay will appear here when available through the API."
          />
        ) : (
          <div className="residents-table-wrapper">
            <table className="residents-table">
              <thead>
                <tr>
                  <th>Resident ID</th>
                  <th>Name</th>
                  <th>Barangay</th>
                  <th>Status</th>
                  <th>Date Registered</th>
                </tr>
              </thead>

              <tbody>
                {residents.map((resident) => (
                  <tr key={resident._id || resident.id}>
                    <td>
                      {resident.residentId || resident.referenceNumber || "—"}
                    </td>

                    <td>
                      {resident.fullName ||
                        [
                          resident.firstName,
                          resident.middleName,
                          resident.lastName
                        ]
                          .filter(Boolean)
                          .join(" ") ||
                        resident.name ||
                        "—"}
                    </td>

                    <td>
                      {resident.barangay?.name ||
                        resident.address?.barangay ||
                        resident.barangay ||
                        "—"}
                    </td>

                    <td>
                      <span className={`resident-status ${
                        String(resident.status || "pending").toLowerCase()
                      }`}>
                        {resident.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      {resident.createdAt
                        ? new Date(resident.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
