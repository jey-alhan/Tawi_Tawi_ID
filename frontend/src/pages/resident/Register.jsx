import { useState } from "react";

import {
  Link
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import Logo from "../../components/Logo";

export default function Register() {
  const { register } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  async function submit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setBusy(true);

    try {
      await register(
        form.name,
        form.email,
        form.password
      );

      setSuccess(
        "Account created. You can now sign in."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Registration failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page resident-register-page">
      <section className="login-panel">
        <Link
          to="/resident/login"
          className="back-link"
        >
          ← Back to resident login
        </Link>

        <Logo />

        <div className="login-heading">
          <p className="eyebrow">
            RESIDENT REGISTRATION
          </p>

          <h1>Create your account</h1>

          <p className="muted">
            Register to begin your TAWI-ID application.
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            {success}{" "}
            <Link to="/resident/login">
              Sign in
            </Link>
          </div>
        )}

        <form
          className="form-stack"
          onSubmit={submit}
        >
          <label>Full name</label>

          <input
            name="name"
            value={form.name}
            onChange={change}
            autoComplete="name"
            required
          />

          <label>Email address</label>

          <input
            type="email"
            name="email"
            value={form.email}
            onChange={change}
            autoComplete="email"
            required
          />

          <label>Password</label>

          <input
            type="password"
            name="password"
            value={form.password}
            onChange={change}
            minLength={8}
            autoComplete="new-password"
            required
          />

          <small className="field-help">
            Use at least 8 characters.
          </small>

          <button
            className="button button-dark button-full"
            disabled={busy}
          >
            {busy
              ? "Creating account..."
              : "Create resident account"}
          </button>
        </form>

        <p className="form-note">
          Already registered?{" "}
          <Link to="/resident/login">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}