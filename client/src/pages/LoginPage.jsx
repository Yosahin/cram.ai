// src/pages/LoginPage.js
import React, { useState } from "react";
import "./LoginPage.css";

function LoginPage({ onRegisterClick, onLoginSuccess }) {
  // You can enter either username or email
  const [idInput, setIdInput] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const API_BASE = process.env.REACT_APP_API_BASE || "";

  async function handleLogin(e) {
    e?.preventDefault?.();
    setErrMsg("");

    const id = idInput.trim();
    if (!id || !password) {
      setErrMsg("Please enter your username/email and password.");
      return;
    }

    setLoading(true);
    try {
      // Decide whether to send {username,...} or {email,...}
      const payload =
        id.includes("@")
          ? { email: id, password }
          : { username: id, password };

      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // send/receive the session cookie
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Login failed.");

      // Logged in — session cookie set by server
      onLoginSuccess?.(data.user);
    } catch (err) {
      console.error("Login error:", err);
      setErrMsg(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-container">
      <div className="pixel-stars"></div>
      <div className="floating-orbs"></div>
      <div className="green-hills"></div>

      <div className="login-box">
        <img
          src="https://cdn-icons-png.flaticon.com/512/4275/4275537.png"
          alt="Cram.ai Earth Logo"
          className="logo"
        />
        <h1 className="game-title">CRAM.AI</h1>
        <p className="subtitle">Heal the world through learning</p>

        {errMsg && (
          <div
            style={{
              background: "rgba(255,0,0,0.12)",
              border: "1px solid rgba(255,0,0,0.35)",
              color: "#ffb3b3",
              padding: "10px 12px",
              borderRadius: 10,
              marginBottom: 12,
              fontWeight: 700,
              textAlign: "center",
            }}
          >
            {errMsg}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ width: "100%" }}>
          <input
            type="text"
            className="input-field"
            placeholder="Username"
            value={idInput}
            onChange={(e) => setIdInput(e.target.value)}
            autoComplete="username"
          />
          <input
            type="password"
            className="input-field"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <button className="btn secondary" onClick={onRegisterClick} disabled={loading}>
          Register
        </button>
      </div>
    </div>
  );
}

export default LoginPage;
