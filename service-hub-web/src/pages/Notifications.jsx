import { notifications } from "../api/endpoints";
import { useAsync } from "../lib/useAsync";
import { humanize, timeAgo } from "../lib/format";
import { Alert, Empty, Loading } from "../components/ui";

export default function Notifications() {
  const { data, error, loading, reload, setData } = useAsync(() => notifications.list(), []);

  const markRead = async (n) => {
    try {
      const updated = await notifications.markRead(n.id);
      setData((list) => list.map((x) => (x.id === n.id ? { ...x, ...updated } : x)));
      window.dispatchEvent(new Event("notifications:changed"));
    } catch {
      reload();
    }
  };

  const items = [...(data || [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const unread = items.filter((n) => !n.is_read).length;

  return (
    <div className="container page">
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>Notifications</h1>
        {!loading && !error ? <p>{unread ? `${unread} unread` : "You’re all caught up."}</p> : null}
      </div>

      {error ? (
        <Alert>
          {error.message} <button className="btn ghost sm" onClick={reload}>Try again</button>
        </Alert>
      ) : loading ? (
        <Loading label="Loading notifications…" />
      ) : items.length === 0 ? (
        <Empty title="No notifications yet">Booking and payment updates will appear here.</Empty>
      ) : (
        <ul className="notes" style={{ marginTop: 20 }}>
          {items.map((n) => (
            <li key={n.id} className={`note ${n.is_read ? "" : "unread"}`}>
              <span className="dot" aria-hidden="true" />
              <div>
                <strong>{n.subject || humanize(n.event_type)}</strong>
                {n.message ? <span className="muted small" style={{ display: "block" }}>{n.message}</span> : null}
                <small>
                  {humanize(n.event_type)} · {timeAgo(n.created_at)}
                  {n.is_read ? "" : " · Unread"}
                </small>
              </div>
              {!n.is_read ? (
                <button className="btn ghost sm" onClick={() => markRead(n)}>
                  Mark as read
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
