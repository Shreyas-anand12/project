import React, { useState } from "react";
import { supabase } from "./supabase.js";
import { getMyReports } from "./utils/incidents.js";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const latestReport = getMyReports()[0];

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      onLogin(result.data.session);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    }
    setLoading(false);
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">🚨</div>
        <h1>RescueGrid</h1>
        <p className="login-sub">Dispatcher Operations Platform</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label className="login-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dispatcher@rescuegrid.ops"
              required
              autoFocus
            />
          </label>
          <label className="login-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </label>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Please wait…" : "Sign in to dispatch"}
          </button>
        </form>

        <p className="login-note">
          🔒 Restricted access — authorized dispatchers only.
        </p>

        <div className="login-divider">or</div>

        <a href="/report" target="_blank" rel="noreferrer" className="login-report-btn">
          🚨 Submit a public emergency report
        </a>
        <a
          href={latestReport ? `/track/${latestReport.id}` : "/track"}
          className="login-report-btn"
          style={{
            marginTop: 10,
            background: "rgba(63, 198, 193, 0.1)",
            borderColor: "rgba(63, 198, 193, 0.35)",
            color: "#3fc6c1"
          }}
        >
          {latestReport
            ? `🚑 Track your report (${latestReport.type})`
            : "🚑 Track a report & vehicle"}
        </a>
      </div>
    </div>
  );
}
