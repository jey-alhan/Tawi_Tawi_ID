
import { useState } from "react";
import {
  Link,
  useNavigate
} from "react-router-dom";

import {
  ArrowLeft,
  ShieldCheck
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "../utils";
import Logo from "./Logo";

export default function PortalLogin({
  role,
  title,
  description
}) {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setBusy(true);

    try {
      const user = await login(
        email,
        password,
        role
      );

      navigate(
        getDashboardPath(user.role),
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to sign in. Check your details and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`login-page login-${role}`}>
      <section className="login-panel">
        <Link className="back-link" to="/portals">
          <ArrowLeft size={16} />
          All portals
        </Link>

        <Logo />

        <div className="login-heading">
          <span className="login-symbol">
            <ShieldCheck size={25} />
          </span>

          <p className="eyebrow">SECURE ACCESS</p>

          <h1>{title}</h1>

          <p className="muted">{description}</p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form
          className="form-stack"
          onSubmit={handleSubmit}
        >
          <label htmlFor="email">
            Email address
          </label>

          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            required
          />

          <label htmlFor="password">
            Password
          </label>

          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <button
            type="submit"
            className="button button-dark button-full"
            disabled={busy}
          >
            {busy ? "Signing in..." : "Sign in securely"}
          </button>
        </form>

        {role === "resident" && (
          <p className="form-note">
            New resident?{" "}
            <Link to="/resident/register">
              Create an account
            </Link>
          </p>
        )}

        <p className="login-footnote">
          Authorized access only. Your account
          permissions are checked by TAWI-ID.
        </p>
      </section>

      <aside className="login-aside">
        <div>
          <p className="eyebrow">
            PROVINCIAL GOVERNMENT OF TAWI-TAWI
          </p>

          <h2>
            Trusted resident identification
            and verification.
          </h2>

          <p>
            Access the TAWI-ID platform to manage
            resident information and application
            workflows securely.
          </p>
        </div>

        <small>
          TAWI-ID · Digital-first resident identification
        </small>
      </aside>
    </main>
  );
}
