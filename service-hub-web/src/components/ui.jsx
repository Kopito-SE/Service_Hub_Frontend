import { useId } from "react";
import { formatDateTime, formatKES } from "../lib/format";

export function Spinner({ label }) {
  return (
    <span role="status">
      <span className="spinner" aria-hidden="true" />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

export function Loading({ label = "Loading…" }) {
  return (
    <div className="loading">
      <Spinner label={label} /> <span aria-hidden="true">{label}</span>
    </div>
  );
}

export function Alert({ kind = "error", children }) {
  if (!children) return null;
  return (
    <div className={`alert ${kind}`} role={kind === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

/** Label + control + error. Pass a render function so the input gets the right id and aria attributes. */
export function Field({ label, hint, error, children }) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? "true" : undefined })}
      {hint && !error ? (
        <div className="hint" id={`${id}-hint`}>
          {hint}
        </div>
      ) : null}
      {error ? (
        <div className="error" id={`${id}-err`}>
          {error}
        </div>
      ) : null}
    </div>
  );
}

export function Button({ busy, children, className = "", ...rest }) {
  return (
    <button className={`btn ${className}`} disabled={busy || rest.disabled} {...rest}>
      {busy ? <span className="spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function StatusPill({ status }) {
  const label = String(status || "").replace(/_/g, " ");
  return <span className={`pill ${status}`}>{label.charAt(0).toUpperCase() + label.slice(1)}</span>;
}

/** Booking ticket: the app's recurring visual device. */
export function Slip({ title, subtitle, status, rows = [], total, totalLabel = "Total", children, footer }) {
  return (
    <article className="slip">
      <div className="slip-body">
        <div className="slip-head">
          <div>
            <h3>{title}</h3>
            {subtitle ? <div className="muted small">{subtitle}</div> : null}
          </div>
          {status ? <StatusPill status={status} /> : null}
        </div>
        {rows.length ? (
          <dl>
            {rows.map(([k, v]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      <hr className="slip-tear" />
      <div className="slip-foot">
        {total !== undefined ? (
          <div className="total">
            <span>{totalLabel}</span>
            <span>{formatKES(total)}</span>
          </div>
        ) : null}
        {footer}
      </div>
    </article>
  );
}

export { formatDateTime };
