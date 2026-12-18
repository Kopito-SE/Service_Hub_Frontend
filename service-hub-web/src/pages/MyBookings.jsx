import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { bookings as bookingsApi, catalog, payments } from "../api/endpoints";
import { useAsync } from "../lib/useAsync";
import { formatDateTime, formatKES, normalizePhone } from "../lib/format";
import { Alert, Button, Empty, Field, Loading, Slip } from "../components/ui";

function BookingSlip({ booking, onChanged }) {
  const [names, setNames] = useState({ business: `Business #${booking.business}`, service: `Service #${booking.service}` });
  const [summary, setSummary] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState(null);
  const [paying, setPaying] = useState(null); // null | "sending" | "waiting"
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);

  const active = booking.status === "pending" || booking.status === "confirmed";

  useEffect(() => {
    let stop = false;
    Promise.all([catalog.business(booking.business), catalog.services(booking.business)])
      .then(([b, services]) => {
        if (stop) return;
        const s = services.find((x) => x.id === booking.service);
        setNames({ business: b.name, service: s?.name || `Service #${booking.service}` });
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [booking.business, booking.service]);

  const loadSummary = () =>
    booking.status === "cancelled"
      ? Promise.resolve()
      : payments.summary(booking.id).then(setSummary).catch(() => {});

  useEffect(() => {
    loadSummary();
    return () => clearInterval(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking.id, booking.status]);

  const cancel = async () => {
    setBusy(true);
    setError(null);
    try {
      await bookingsApi.cancel(booking.id);
      setConfirmCancel(false);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const outstanding = summary ? Number(summary.outstanding_balance) : 0;

  const pay = async (e) => {
    e.preventDefault();
    const normalized = normalizePhone(phone);
    if (!normalized) {
      setPhoneError("Enter a valid Kenyan mobile number, for example 0712 345 678.");
      return;
    }
    setPhoneError(null);
    setError(null);
    setPaying("sending");
    try {
      const payment = await payments.initiateMpesa({
        booking: booking.id,
        amount: outstanding.toFixed(2),
        phone_number: normalized,
      });
      setPaying("waiting");
      let tries = 0;
      timer.current = setInterval(async () => {
        tries += 1;
        try {
          const p = await payments.mpesaStatus(payment.id);
          if (p.status === "succeeded") {
            clearInterval(timer.current);
            setPaying(null);
            setPayOpen(false);
            setNotice("Payment received. Thank you.");
            await loadSummary();
            onChanged();
          } else if (p.status === "failed") {
            clearInterval(timer.current);
            setPaying(null);
            setError("The M-Pesa payment didn’t go through. You can try again.");
          } else if (tries >= 18) {
            clearInterval(timer.current);
            setPaying(null);
            setNotice("Still waiting on Safaricom. Refresh this page in a minute to see the result.");
          }
        } catch {
          /* try again on the next tick */
        }
      }, 5000);
    } catch (err) {
      setPaying(null);
      setError(err.message);
    }
  };

  return (
    <Slip
      title={names.service}
      subtitle={names.business}
      status={booking.status}
      rows={[
        ["When", formatDateTime(booking.start_time)],
        ["Booking", `#${booking.id}`],
        ...(booking.notes ? [["Notes", booking.notes]] : []),
      ]}
      total={booking.price_at_booking}
      totalLabel="Price"
      footer={
        <>
          {summary && booking.status !== "cancelled" ? (
            <div className="balance" style={{ marginTop: 10 }}>
              <span className="muted">{outstanding > 0 ? "Balance to pay" : "Paid in full"}</span>
              <b>{outstanding > 0 ? formatKES(outstanding) : formatKES(summary.net_paid)}</b>
            </div>
          ) : null}
          <div style={{ marginTop: 12 }}>
            <Alert>{error}</Alert>
            <Alert kind="success">{notice}</Alert>
          </div>

          {payOpen ? (
            <form onSubmit={pay}>
              <Field label="M-Pesa phone number" error={phoneError}>
                {(p) => <input {...p} className="input" type="tel" inputMode="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} />}
              </Field>
              {paying === "waiting" ? (
                <p className="muted small"><span className="spinner" aria-hidden="true" /> Approve the prompt on your phone. We’ll update here.</p>
              ) : null}
              <div className="row">
                <Button type="submit" className="sm" busy={paying === "sending"} disabled={paying === "waiting"}>
                  Send prompt for {formatKES(outstanding)}
                </Button>
                <button type="button" className="btn ghost sm" disabled={paying !== null} onClick={() => setPayOpen(false)}>
                  Close
                </button>
              </div>
            </form>
          ) : (
            <div className="row-actions" style={{ marginTop: 0 }}>
              {active && outstanding > 0 ? (
                <button className="btn sm" onClick={() => { setPayOpen(true); setNotice(null); }}>Pay with M-Pesa</button>
              ) : null}
              {active && !confirmCancel ? (
                <button className="btn danger sm" onClick={() => setConfirmCancel(true)}>Cancel booking</button>
              ) : null}
              {confirmCancel ? (
                <>
                  <Button className="danger solid sm" busy={busy} onClick={cancel}>Yes, cancel it</Button>
                  <button className="btn ghost sm" disabled={busy} onClick={() => setConfirmCancel(false)}>Keep booking</button>
                </>
              ) : null}
            </div>
          )}
        </>
      }
    />
  );
}

export default function MyBookings() {
  const { data, error, loading, reload } = useAsync(() => bookingsApi.list(), []);
  const [tab, setTab] = useState("active");

  const all = data || [];
  const activeList = all
    .filter((b) => b.status === "pending" || b.status === "confirmed")
    .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
  const history = all
    .filter((b) => b.status === "completed" || b.status === "cancelled")
    .sort((a, b) => new Date(b.start_time) - new Date(a.start_time));
  const shown = tab === "active" ? activeList : history;

  return (
    <div className="container page">
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>My bookings</h1>
      </div>

      <div className="tabs" role="tablist" aria-label="Booking filter">
        <button role="tab" aria-selected={tab === "active"} onClick={() => setTab("active")}>Upcoming ({activeList.length})</button>
        <button role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")}>Past and cancelled ({history.length})</button>
      </div>

      {error ? (
        <Alert>
          {error.message} <button className="btn ghost sm" onClick={reload}>Try again</button>
        </Alert>
      ) : loading ? (
        <Loading label="Loading your bookings…" />
      ) : shown.length === 0 ? (
        <Empty
          title={tab === "active" ? "Nothing booked yet" : "No past bookings"}
          action={tab === "active" ? <Link className="btn" to="/" style={{ marginTop: 14 }}>Find a service</Link> : null}
        >
          {tab === "active" ? "When you book a service it will show up here." : "Completed and cancelled bookings appear here."}
        </Empty>
      ) : (
        <div className="slips">
          {shown.map((b) => (
            <BookingSlip key={b.id} booking={b} onChanged={reload} />
          ))}
        </div>
      )}
    </div>
  );
}
