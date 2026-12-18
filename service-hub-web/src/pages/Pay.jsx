import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { bookings, checkout } from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { formatDateTime, formatKES, normalizePhone } from "../lib/format";
import { Alert, Button, Field, Slip } from "../components/ui";
import { stashKey } from "./Book";

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

function loadStash(id, fromState) {
  if (fromState && fromState.checkout?.id === id) return fromState;
  try {
    return JSON.parse(sessionStorage.getItem(stashKey(id)));
  } catch {
    return null;
  }
}

const Steps = ({ current }) => (
  <ol className="steps" aria-label="Progress">
    <li data-n="1" className="done">Your booking</li>
    <li data-n="2" aria-current={current === 2 ? "step" : undefined} className={current > 2 ? "done" : ""}>Pay with M-Pesa</li>
    <li data-n="3" aria-current={current === 3 ? "step" : undefined}>Confirmed</li>
  </ol>
);

export default function Pay() {
  const { checkoutId } = useParams();
  const location = useLocation();
  const { isAuthed } = useAuth();
  const [stash] = useState(() => loadStash(checkoutId, location.state));

  const [phone, setPhone] = useState(stash?.summary?.phone || "");
  const [phase, setPhase] = useState("form"); // form | waiting | confirmed | stopped
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [phoneError, setPhoneError] = useState(null);
  const [sentAt, setSentAt] = useState(null);
  const now = useNow();
  const pollRef = useRef(null);

  const expiresAt = stash ? new Date(stash.checkout.expires_at).getTime() : 0;
  const msLeft = Math.max(0, expiresAt - now);
  const expired = stash && msLeft === 0 && phase !== "confirmed";

  // Signed-in customers can read their booking, so we can watch for confirmation.
  const stopPolling = () => clearInterval(pollRef.current);
  useEffect(() => {
    if (phase !== "waiting" || !isAuthed || !stash) return undefined;
    const check = async () => {
      try {
        const b = await bookings.get(stash.booking.id);
        if (b.status === "confirmed" || b.status === "completed") setPhase("confirmed");
        else if (b.status === "cancelled") {
          setError("This booking was cancelled, so payment can’t continue.");
          setPhase("stopped");
        }
      } catch {
        /* keep trying until the window closes */
      }
    };
    pollRef.current = setInterval(check, 4000);
    return stopPolling;
  }, [phase, isAuthed, stash]);

  useEffect(() => {
    if (phase === "confirmed" || expired) stopPolling();
  }, [phase, expired]);

  const send = useCallback(async () => {
    setError(null);
    const normalized = normalizePhone(phone);
    if (!normalized) {
      setPhoneError("Enter a valid Kenyan mobile number, for example 0712 345 678.");
      return;
    }
    setPhoneError(null);
    setSending(true);
    try {
      await checkout.pay(checkoutId, normalized, stash.guestToken);
      setSentAt(Date.now());
      setPhase("waiting");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }, [phone, checkoutId, stash]);

  if (!stash) {
    return (
      <div className="container page narrow">
        <h1 style={{ fontSize: "2rem" }}>We can’t find this checkout</h1>
        <p className="muted" style={{ margin: "12px 0 20px" }}>
          It may have expired, or it was opened in a different browser. Start a new booking to continue.
        </p>
        <Link className="btn" to="/">Browse businesses</Link>
      </div>
    );
  }

  const { summary, checkout: co } = stash;
  const mins = Math.floor(msLeft / 60000);
  const secs = String(Math.floor((msLeft % 60000) / 1000)).padStart(2, "0");

  const slip = (
    <Slip
      title={summary.serviceName}
      subtitle={summary.businessName}
      status={phase === "confirmed" ? "confirmed" : "pending"}
      rows={[
        ["When", formatDateTime(summary.startTime)],
        ...(summary.staffName ? [["With", summary.staffName]] : []),
        ["Booking", `#${stash.booking.id}`],
      ]}
      total={co.amount_due}
      totalLabel={`Amount due (${co.currency})`}
    />
  );

  return (
    <div className="container page">
      <h1 style={{ fontSize: "clamp(1.7rem, 4vw, 2.4rem)", marginBottom: 20 }}>
        {phase === "confirmed" ? "You’re booked" : "Pay with M-Pesa"}
      </h1>
      <Steps current={phase === "confirmed" ? 3 : 2} />

      <div className="flow">
        <div>
          {phase === "confirmed" ? (
            <div className="waiting" style={{ textAlign: "left" }}>
              <div className="success-mark" style={{ margin: "0 0 14px" }} aria-hidden="true">✓</div>
              <h2>Payment received</h2>
              <p style={{ marginTop: 10 }}>
                Your booking at {summary.businessName} for {formatDateTime(summary.startTime)} is confirmed.
              </p>
              <div className="row" style={{ marginTop: 18 }}>
                <Link className="btn" to="/bookings">View my bookings</Link>
                <Link className="btn secondary" to="/">Book something else</Link>
              </div>
            </div>
          ) : expired ? (
            <>
              <Alert>This checkout has expired and the slot was released.</Alert>
              <Link className="btn" to={`/book/${summary.businessId}`}>Book again</Link>
            </>
          ) : phase === "waiting" ? (
            <div className="waiting" style={{ textAlign: "left" }}>
              <div className="phone-ring" style={{ margin: "0 0 14px" }} aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2" /></svg>
              </div>
              <h2>Check your phone</h2>
              <p style={{ marginTop: 10 }}>
                We’ve sent an M-Pesa prompt for {formatKES(co.amount_due)} to <b>{normalizePhone(phone)}</b>. Enter your M-Pesa PIN to approve it.
              </p>
              {isAuthed ? (
                <p className="muted small"><span className="spinner" aria-hidden="true" /> Waiting for Safaricom to confirm. This page updates by itself.</p>
              ) : (
                <Alert kind="info">
                  Once Safaricom confirms payment we’ll email your confirmation to {summary.email || "you"}. You can close this page.
                </Alert>
              )}
              <Alert>{error}</Alert>
              <div className="row" style={{ marginTop: 14 }}>
                <Button className="secondary" busy={sending} disabled={Date.now() - sentAt < 30000} onClick={send}>
                  Didn’t get a prompt? Send again
                </Button>
                {isAuthed ? <Link to="/bookings" className="btn ghost">Go to my bookings</Link> : null}
              </div>
            </div>
          ) : phase === "stopped" ? (
            <>
              <Alert>{error}</Alert>
              <Link className="btn" to="/">Browse businesses</Link>
            </>
          ) : (
            <>
              <Alert>{error}</Alert>
              <p className="muted">
                Hold your slot by paying within{" "}
                <span className="countdown" aria-live="off">{mins}:{secs}</span>.
              </p>
              <Field label="M-Pesa phone number" error={phoneError} hint="We’ll send a payment prompt to this number.">
                {(p) => (
                  <input {...p} className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ maxWidth: 320 }} />
                )}
              </Field>
              <Button busy={sending} onClick={send}>
                Send M-Pesa prompt for {formatKES(co.amount_due)}
              </Button>
            </>
          )}
        </div>
        <aside>{slip}</aside>
      </div>
    </div>
  );
}
