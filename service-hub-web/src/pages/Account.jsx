import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth as authApi } from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { Alert, Button, Field } from "../components/ui";

export default function Account() {
  const { email, logout } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState("request"); // request | confirm
  const [current, setCurrent] = useState("");
  const [otp, setOtp] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  const [info, setInfo] = useState(null);

  const request = async (e) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await authApi.changeRequest(current);
      setInfo("We emailed a 6-digit code to your registered address.");
      setStep("confirm");
    } catch (err) {
      setFields(err.fields);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (e) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await authApi.changeConfirm({ otp, new_password: next });
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setFields(err.fields);
      setError(Object.keys(err.fields).length ? null : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container page narrow">
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>Account</h1>
        {email ? <p>Signed in as <b>{email}</b></p> : null}
      </div>

      <section className="section" aria-labelledby="pw-h">
        <h2 id="pw-h">Change password</h2>
        <p className="muted" style={{ marginTop: 8 }}>We’ll email a code to confirm it’s you. You’ll sign in again afterwards.</p>
        <Alert kind="info">{info}</Alert>
        <Alert>{error}</Alert>
        {step === "request" ? (
          <form onSubmit={request}>
            <Field label="Current password" error={fields.current_password}>
              {(p) => <input {...p} className="input" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />}
            </Field>
            <Button type="submit" busy={busy}>Email me a code</Button>
          </form>
        ) : (
          <form onSubmit={confirm}>
            <Field label="Code" error={fields.otp}>
              {(p) => (
                <input {...p} className="input otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
              )}
            </Field>
            <Field label="New password" error={fields.new_password}>
              {(p) => <input {...p} className="input" type="password" autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />}
            </Field>
            <div className="row">
              <Button type="submit" busy={busy} disabled={otp.length !== 6}>Change password</Button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={async () => {
                  try {
                    await authApi.changeResend();
                    setInfo("A new code is on its way.");
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                Send a new code
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
