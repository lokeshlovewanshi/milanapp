import { formatDateTime, formatRelativeTime } from "../formatters";

/**
 * Displays a member's last login time cleanly in tables or cards, showing
 * both relative recency and full local timestamp, plus active time when newer.
 */
export default function LastLoginInfo({ lastLogin, lastActive, inline = false }) {
  const hasLogin = Boolean(lastLogin);
  const loginTime = hasLogin ? new Date(lastLogin).getTime() : 0;
  const activeTime = lastActive ? new Date(lastActive).getTime() : 0;
  const showActive = Boolean(
    lastActive && !Number.isNaN(activeTime) && (!hasLogin || activeTime - loginTime > 5 * 60 * 1000)
  );

  if (inline) {
    if (!hasLogin && !showActive) {
      return <span className="muted">Not recorded</span>;
    }
    return (
      <span>
        {hasLogin ? (
          <>
            <strong>{formatDateTime(lastLogin)}</strong>{" "}
            <span className="muted">({formatRelativeTime(lastLogin)})</span>
          </>
        ) : (
          <span className="muted">Not recorded</span>
        )}
        {showActive && (
          <span className="muted">
            {" "}• Active {formatRelativeTime(lastActive)}
          </span>
        )}
      </span>
    );
  }

  return (
    <div>
      {hasLogin ? (
        <>
          <div style={{ fontWeight: 600, color: "#111827", fontSize: "0.85rem" }} title={formatDateTime(lastLogin)}>
            {formatRelativeTime(lastLogin)}
          </div>
          <div className="muted" style={{ fontSize: "0.75rem" }}>
            {formatDateTime(lastLogin)}
          </div>
        </>
      ) : (
        <span className="muted" style={{ fontSize: "0.82rem" }}>
          Not recorded
        </span>
      )}
      {showActive && (
        <div className="muted" style={{ fontSize: "0.73rem", marginTop: "0.1rem" }} title={formatDateTime(lastActive)}>
          Active: {formatRelativeTime(lastActive)}
        </div>
      )}
    </div>
  );
}
