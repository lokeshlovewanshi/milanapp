import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const STATUS_BADGE = {
  accepted: {
    label: "Connected",
    bg: "#D1FAE5",
    color: "#065F46",
    border: "#A7F3D0",
  },
  pending: {
    label: "Pending",
    bg: "#FEF3C7",
    color: "#92400E",
    border: "#FDE68A",
  },
  rejected: {
    label: "Declined",
    bg: "#FEE2E2",
    color: "#991B1B",
    border: "#FECACA",
  },
  shortlisted: {
    label: "Shortlisted",
    bg: "#E0E7FF",
    color: "#3730A3",
    border: "#C7D2FE",
  },
};

function directionHint(entry) {
  if (entry.direction === "RECEIVED") {
    return entry.status === "accepted"
      ? "They sent request • accepted"
      : "Incoming request from them";
  }
  if (entry.direction === "SENT") {
    return entry.status === "accepted"
      ? "User sent request • accepted"
      : "Sent by this user";
  }
  return "Saved to shortlist";
}

function formatShortDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function initialsOf(name) {
  const clean = (name || "").trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/);
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

export default function ProfileConnectionsSection({
  profileId,
  connections,
  loading,
  error,
  onRetry,
}) {
  const [activeTab, setActiveTab] = useState("friends");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setActiveTab("friends");
    setSearch("");
  }, [profileId]);

  const friends = connections?.friends || [];
  const receivedRequests = connections?.receivedRequests || [];
  const sentRequests = connections?.sentRequests || [];
  const shortlisted = connections?.shortlisted || [];

  const tabs = [
    { key: "friends", label: "Friends (Connected)", items: friends },
    { key: "received", label: "Requests Received", items: receivedRequests },
    { key: "sent", label: "Requests Sent", items: sentRequests },
    { key: "shortlisted", label: "Shortlisted", items: shortlisted },
  ];

  const currentTab = tabs.find((t) => t.key === activeTab) || tabs[0];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return currentTab.items;
    return currentTab.items.filter((item) => {
      const hay = [
        item.name,
        item.displayId,
        String(item.id || ""),
        item.city,
        item.state,
        item.mobileNo,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [currentTab.items, search]);

  return (
    <div id="friends-section" className="card" style={{ marginTop: "1.25rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <h3 style={{ margin: "0 0 0.2rem 0", fontSize: "1.1rem" }}>
            👥 Friends &amp; Connections
          </h3>
          <div className="muted small">
            Mutual connected friends, incoming/outgoing interest requests, and shortlisted profiles.
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            className="secondary small"
            onClick={onRetry}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "🔄 Refresh"}
          </button>
        )}
      </div>

      {/* Category Tabs */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.45rem",
          marginBottom: "1rem",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "0.75rem",
        }}
      >
        {tabs.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              className={isActive ? "primary small" : "secondary small"}
              onClick={() => setActiveTab(tab.key)}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  background: isActive ? "rgba(255,255,255,0.22)" : "#F3F4F6",
                  color: isActive ? "#FFFFFF" : "#374151",
                  padding: "0.08rem 0.45rem",
                  borderRadius: "999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                {tab.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {loading && <p className="muted">Loading friends and connections...</p>}

      {!loading && error && (
        <div
          className="error-banner"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <span>{error}</span>
          {onRetry && (
            <button type="button" className="secondary small" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      )}

      {!loading && !error && currentTab.items.length === 0 && (
        <div
          style={{
            padding: "1.5rem",
            textAlign: "center",
            background: "#F9FAFB",
            border: "1px dashed var(--border)",
            borderRadius: "8px",
            color: "var(--muted)",
            fontSize: "0.92rem",
          }}
        >
          {activeTab === "friends"
            ? "No connected friends yet for this member."
            : activeTab === "received"
              ? "No pending or declined requests received."
              : activeTab === "sent"
                ? "No pending or declined requests sent."
                : "No profiles shortlisted by this member."}
        </div>
      )}

      {!loading && !error && currentTab.items.length > 0 && (
        <>
          <div style={{ marginBottom: "0.85rem", maxWidth: "360px" }}>
            <input
              type="text"
              placeholder={`Search in ${currentTab.label.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filteredItems.length === 0 ? (
            <p className="muted small">No matching profiles for "{search}".</p>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Location &amp; Mobile</th>
                    <th>Connection Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((entry) => {
                    const statusStyle =
                      STATUS_BADGE[String(entry.status || "").toLowerCase()] ||
                      STATUS_BADGE.pending;
                    const locationText = [entry.city, entry.state]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <tr key={`${entry.direction}-${entry.id}`}>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.65rem",
                            }}
                          >
                            {entry.profileImage ? (
                              <img
                                src={entry.profileImage}
                                alt=""
                                style={{
                                  width: "38px",
                                  height: "38px",
                                  borderRadius: "8px",
                                  objectFit: "cover",
                                  border: "1px solid var(--border)",
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: "38px",
                                  height: "38px",
                                  borderRadius: "8px",
                                  background: "#F3E8E5",
                                  color: "#8C3826",
                                  fontWeight: 700,
                                  fontSize: "0.85rem",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {initialsOf(entry.name)}
                              </div>
                            )}
                            <div>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.35rem",
                                  flexWrap: "wrap",
                                }}
                              >
                                <Link
                                  to={`/profiles/${entry.id}`}
                                  style={{
                                    fontWeight: 600,
                                    color: "#111827",
                                    textDecoration: "none",
                                  }}
                                >
                                  {entry.name || "(No name)"}
                                </Link>
                                {entry.verified && (
                                  <span className="badge badge-verified">
                                    ✓ Verified
                                  </span>
                                )}
                                {entry.blocked && (
                                  <span className="badge badge-blocked">
                                    Blocked
                                  </span>
                                )}
                                {entry.hidden && (
                                  <span
                                    style={{
                                      fontSize: "0.72rem",
                                      padding: "0.1rem 0.45rem",
                                      borderRadius: "999px",
                                      background: "#FEF3C7",
                                      color: "#92400E",
                                      fontWeight: 600,
                                    }}
                                  >
                                    Hidden
                                  </span>
                                )}
                              </div>
                              <div className="muted small">
                                <Link
                                  to={`/profiles/${entry.id}`}
                                  style={{
                                    color: "var(--accent)",
                                    fontWeight: 600,
                                    textDecoration: "none",
                                  }}
                                >
                                  {entry.displayId ||
                                    `GM${String(entry.id).padStart(5, "0")}`}
                                </Link>
                                {entry.gender ? ` • ${entry.gender}` : ""}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div>{locationText || <span className="muted">-</span>}</div>
                          <div
                            className="muted small"
                            style={{ fontFamily: "monospace" }}
                          >
                            {entry.mobileNo || "-"}
                          </div>
                        </td>

                        <td>
                          <span
                            style={{
                              display: "inline-block",
                              fontSize: "0.76rem",
                              fontWeight: 700,
                              padding: "0.15rem 0.55rem",
                              borderRadius: "999px",
                              background: statusStyle.bg,
                              color: statusStyle.color,
                              border: `1px solid ${statusStyle.border}`,
                            }}
                          >
                            {statusStyle.label}
                          </span>
                          <div className="muted small" style={{ marginTop: "0.2rem" }}>
                            {directionHint(entry)}
                          </div>
                        </td>

                        <td style={{ whiteSpace: "nowrap", fontSize: "0.85rem" }}>
                          {formatShortDate(entry.at)}
                        </td>

                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <Link
                            to={`/profiles/${entry.id}`}
                            style={{
                              background: "#F3F4F6",
                              color: "#374151",
                              border: "1px solid #D1D5DB",
                              borderRadius: "6px",
                              padding: "0.35rem 0.65rem",
                              fontWeight: 600,
                              fontSize: "0.82rem",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                            }}
                          >
                            View Profile →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
