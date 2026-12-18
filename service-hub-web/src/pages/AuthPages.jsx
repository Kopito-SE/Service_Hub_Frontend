import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { auth as authApi } from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { Alert, Button, Field } from "../components/ui";

function Shell({ title, intro, children }) {
  return (
    <div className="container page narrow">
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>{title}</h1>
        {intro ? <p>{intro}</p> : null}
      </div>
      <div style={{ marginTop: 24 }}>{children}</div>
    </div>
  );
}

/** A resend link with a 60-second cooldown (matches the server). */
function ResendButton({ onResend, children = "Send a new code" }) {
  const [wait, setWait] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  return (
    <>
      <button
        type="button"
        className="btn ghost sm"
        disabled={wait > 0}
        onClick={async () => {
          setMsg("");
          try {
            await onResend();
            setMsg("If the account is eligible, a new code is on its way.");
          } catch (e) {
            setMsg(e.message);
          }
          setWait(60); // the server allows one code per minute
        }}
      >
        {wait > 0 ? `Send again in ${wait}s` : children}
      </button>
      {msg ? <div className="muted small" role="status">{msg}</div> : null}
    </>
  );
}

export function Login() {
  const { login, isAuthed } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthed) navigate(from, { replace: true });
  }, [isAuthed, from, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Sign in" intro="See your bookings, pay balances and get notifications.">
      <form onSubmit={submit}>
        <Alert>
          {error}
          {error ? (
            <div className="small" style={{ marginTop: 6 }}>
              New here and haven’t entered your code yet? <Link to={`/verify-email?email=${encodeURIComponent(email)}`}>Verify your email</Link>.
            </div>
          ) : null}
        </Alert>
        <Field label="Email">
          {(p) => <input {...p} className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Password">
          {(p) => <input {...p} className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Button type="submit" busy={busy} className="block">Sign in</Button>
        <p className="small" style={{ marginTop: 18 }}>
          <Link to="/forgot-password">Forgot your password?</Link>
          <br />
          No account yet? <Link to="/register">Create one</Link>.
        </p>
      </form>
    </Shell>
  );
}

export function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await authApi.register({ ...form, email: form.email.trim(), username: form.username.trim() });
      navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}&new=1`);
    } catch (err) {
      setFields(err.fields);
      setError(Object.keys(err.fields).length ? null : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Create your account" intro="We’ll email you a 6-digit code to confirm your address.">
      <form onSubmit={submit}>
        <Alert>{error}</Alert>
        <Field label="Username" error={fields.username}>
          {(p) => <input {...p} className="input" autoComplete="username" required value={form.username} onChange={set("username")} />}
        </Field>
        <Field label="Email" error={fields.email}>
          {(p) => <input {...p} className="input" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Password" error={fields.password} hint="At least 8 characters. Avoid common passwords and ones similar to your username or email.">
          {(p) => <input {...p} className="input" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />}
        </Field>
        <Button type="submit" busy={busy} className="block">Create account</Button>
        <p className="small" style={{ marginTop: 18 }}>
          Already registered? <Link to="/login">Sign in</Link>.
        </p>
      </form>
    </Shell>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await authApi.verifyEmail({ email: email.trim(), otp });
      setDone(true);
    } catch (err) {
      setFields(err.fields);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <Shell title="Email verified">
        <Alert kind="success">Your account is ready.</Alert>
        <Link className="btn" to="/login">Sign in</Link>
      </Shell>
    );

  return (
    <Shell title="Enter your code" intro={params.get("new") ? `We sent a 6-digit code to ${email}.` : "Enter the 6-digit code we emailed you."}>
      <form onSubmit={submit}>
        <Alert>{error}</Alert>
        <Field label="Email" error={fields.email}>
          {(p) => <input {...p} className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Verification code" error={fields.otp}>
          {(p) => (
            <input {...p} className="input otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          )}
        </Field>
        <Button type="submit" busy={busy} className="block" disabled={otp.length !== 6}>Verify email</Button>
        <div style={{ marginTop: 16 }}>
          <ResendButton onResend={() => authApi.resendVerification(email.trim())}>Didn’t get it? Send a new code</ResendButton>
        </div>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await authApi.resetRequest(email.trim());
      navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Reset your password" intro="Enter your email and we’ll send a code if an account exists.">
      <form onSubmit={submit}>
        <Alert>{error}</Alert>
        <Field label="Email">
          {(p) => <input {...p} className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Button type="submit" busy={busy} className="block">Send code</Button>
        <p className="small" style={{ marginTop: 18 }}><Link to="/login">Back to sign in</Link></p>
      </form>
    </Shell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await authApi.resetConfirm({ email: email.trim(), otp, new_password: password });
      setDone(true);
    } catch (err) {
      setFields(err.fields);
      setError(Object.keys(err.fields).length ? null : err.message);
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <Shell title="Password updated">
        <Alert kind="success">You can now sign in with your new password.</Alert>
        <Link className="btn" to="/login">Sign in</Link>
      </Shell>
    );

  return (
    <Shell title="Choose a new password" intro="Enter the code from your email and a new password.">
      <form onSubmit={submit}>
        <Alert>{error}</Alert>
        <Field label="Email" error={fields.email}>
          {(p) => <input {...p} className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Reset code" error={fields.otp}>
          {(p) => (
            <input {...p} className="input otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          )}
        </Field>
        <Field label="New password" error={fields.new_password}>
          {(p) => <input {...p} className="input" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Button type="submit" busy={busy} className="block" disabled={otp.length !== 6}>Update password</Button>
        <div style={{ marginTop: 16 }}>
          <ResendButton onResend={() => authApi.resetResend(email.trim())} />
        </div>
      </form>
    </Shell>
  );
}
