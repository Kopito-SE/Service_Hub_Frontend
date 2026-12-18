import { useState } from "react";
import { availability } from "../api/endpoints";
import { useAsync } from "../lib/useAsync";
import { WEEKDAYS, formatDateTime } from "../lib/format";
import { Alert, Button, Empty, Field, Loading } from "../components/ui";

const hhmm = (t) => (t || "").slice(0, 5);

function HoursChip({ item, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(hhmm(item.opening_time));
  const [close, setClose] = useState(hhmm(item.closing_time));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await availability.updateHours(item.id, { opening_time: open, closing_time: close });
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await availability.deleteHours(item.id);
      onChanged();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (editing)
    return (
      <div style={{ width: "100%" }}>
        <div className="row">
          <input className="input" type="time" aria-label="Opens" value={open} onChange={(e) => setOpen(e.target.value)} style={{ width: 130 }} />
          <span>to</span>
          <input className="input" type="time" aria-label="Closes" value={close} onChange={(e) => setClose(e.target.value)} style={{ width: 130 }} />
          <Button className="sm" busy={busy} onClick={save}>Save</Button>
          <button className="btn ghost sm" onClick={() => setEditing(false)}>Cancel</button>
        </div>
        {error ? <div className="error small" style={{ color: "var(--brick)", marginTop: 6 }}>{error}</div> : null}
      </div>
    );

  return (
    <span>
      <span className="hours-chip">
        {hhmm(item.opening_time)} – {hhmm(item.closing_time)}
        <button onClick={() => setEditing(true)} disabled={busy}>Edit</button>
        <button onClick={remove} disabled={busy} aria-label={`Remove ${WEEKDAYS[item.weekday]} hours`}>Remove</button>
      </span>
      {error ? <span className="small" style={{ color: "var(--brick)" }}>{error}</span> : null}
    </span>
  );
}

function AddHours({ staffIds, onAdded }) {
  const [staff, setStaff] = useState(staffIds[0] ? String(staffIds[0]) : "");
  const [weekday, setWeekday] = useState("0");
  const [open, setOpen] = useState("09:00");
  const [close, setClose] = useState("17:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await availability.createHours({
        staff_member: Number(staff),
        weekday: Number(weekday),
        opening_time: open,
        closing_time: close,
      });
      onAdded();
    } catch (err) {
      setFields(err.fields);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h3 style={{ marginBottom: 12 }}>Add working hours</h3>
      <Alert>{error}</Alert>
      <div className="grid-2">
        <Field label="Staff member ID" error={fields.staff_member} hint="The ID of someone on your team.">
          {(p) => <input {...p} className="input" type="number" min="1" required list="staff-ids" value={staff} onChange={(e) => setStaff(e.target.value)} />}
        </Field>
        <Field label="Day" error={fields.weekday} hint="Each person has one set of hours per day. To change a day, use Edit above.">
          {(p) => (
            <select {...p} className="input" value={weekday} onChange={(e) => setWeekday(e.target.value)}>
              {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          )}
        </Field>
        <Field label="Opens" error={fields.opening_time}>
          {(p) => <input {...p} className="input" type="time" required value={open} onChange={(e) => setOpen(e.target.value)} />}
        </Field>
        <Field label="Closes" error={fields.closing_time}>
          {(p) => <input {...p} className="input" type="time" required value={close} onChange={(e) => setClose(e.target.value)} />}
        </Field>
      </div>
      <datalist id="staff-ids">{staffIds.map((id) => <option key={id} value={id} />)}</datalist>
      <Button type="submit" busy={busy}>Add hours</Button>
    </form>
  );
}

function AddTimeOff({ staffIds, onAdded }) {
  const [staff, setStaff] = useState(staffIds[0] ? String(staffIds[0]) : "");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await availability.createTimeOff({
        staff_member: Number(staff),
        start_time: new Date(start).toISOString(),
        end_time: new Date(end).toISOString(),
        reason: reason.trim(),
      });
      setStart("");
      setEnd("");
      setReason("");
      onAdded();
    } catch (err) {
      setFields(err.fields);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h3 style={{ marginBottom: 12 }}>Add time off</h3>
      <Alert>{error}</Alert>
      <div className="grid-2">
        <Field label="Staff member ID" error={fields.staff_member}>
          {(p) => <input {...p} className="input" type="number" min="1" required list="staff-ids" value={staff} onChange={(e) => setStaff(e.target.value)} />}
        </Field>
        <Field label="Reason (optional)" error={fields.reason}>
          {(p) => <input {...p} className="input" maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
        <Field label="From" error={fields.start_time}>
          {(p) => <input {...p} className="input" type="datetime-local" required value={start} onChange={(e) => setStart(e.target.value)} />}
        </Field>
        <Field label="Until" error={fields.end_time}>
          {(p) => <input {...p} className="input" type="datetime-local" required value={end} onChange={(e) => setEnd(e.target.value)} />}
        </Field>
      </div>
      <Button type="submit" busy={busy}>Add time off</Button>
    </form>
  );
}

export default function Schedule() {
  const { data, error, loading, reload } = useAsync(
    () => Promise.all([availability.hours(), availability.timeOff()]),
    []
  );
  const [actionError, setActionError] = useState(null);

  if (loading) return <div className="container page"><Loading label="Loading schedule…" /></div>;
  if (error) return <div className="container page"><Alert>{error.message}</Alert><button className="btn secondary" onClick={reload}>Try again</button></div>;

  const [hours, timeOff] = data;
  const staffIds = [...new Set([...hours, ...timeOff].map((x) => x.staff_member))].sort((a, b) => a - b);

  const removeTimeOff = async (id) => {
    setActionError(null);
    try {
      await availability.deleteTimeOff(id);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>Staff schedule</h1>
        <p>For business owners: set when each team member can take bookings, and block out time off. Customers won’t see anything here.</p>
      </div>

      <Alert>{actionError}</Alert>

      <section className="section" aria-labelledby="hours-h">
        <h2 id="hours-h">Working hours</h2>
        {hours.length === 0 ? (
          <div style={{ marginTop: 14 }}>
            <Empty title="No working hours yet">
              If you own a business, add hours below. If this page stays empty, your account isn’t linked to a business as its owner.
            </Empty>
          </div>
        ) : (
          staffIds
            .filter((id) => hours.some((h) => h.staff_member === id))
            .map((id) => (
              <div key={id} style={{ marginTop: 18 }}>
                <h3 style={{ marginBottom: 8 }}>Staff member #{id}</h3>
                <div className="week">
                  {WEEKDAYS.map((name, i) => {
                    const entries = hours.filter((h) => h.staff_member === id && h.weekday === i);
                    return (
                      <div className="day" key={name}>
                        <b>{name}</b>
                        <div>
                          {entries.length ? (
                            entries.map((h) => <HoursChip key={h.id} item={h} onChanged={reload} />)
                          ) : (
                            <span className="muted small">Not working</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
        )}
        <div style={{ marginTop: 22 }}>
          <AddHours staffIds={staffIds} onAdded={reload} />
        </div>
      </section>

      <section className="section" aria-labelledby="off-h">
        <h2 id="off-h">Time off</h2>
        {timeOff.length === 0 ? (
          <p className="muted" style={{ marginTop: 8 }}>No time off scheduled.</p>
        ) : (
          <div style={{ borderTop: "1.5px solid var(--ink)", marginTop: 12 }}>
            {timeOff.map((t) => (
              <div className="timeoff" key={t.id}>
                <div>
                  <b>Staff member #{t.staff_member}</b>
                  <div className="muted small">
                    {formatDateTime(t.start_time)} to {formatDateTime(t.end_time)}
                    {t.reason ? ` · ${t.reason}` : ""}
                  </div>
                </div>
                <button className="btn danger sm" onClick={() => removeTimeOff(t.id)}>Remove</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 22 }}>
          <AddTimeOff staffIds={staffIds} onAdded={reload} />
        </div>
      </section>
    </div>
  );
}
