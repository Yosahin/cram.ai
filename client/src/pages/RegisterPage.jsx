// src/pages/RegisterPage.js
import React, { useState } from "react";
import "./LoginPage.css";

function RegisterPage({ onBackClick, onRegisterSuccess }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const API_BASE = process.env.REACT_APP_API_BASE || "";

  async function handleRegister(e) {
    e?.preventDefault?.();
    setErrMsg("");

    const em = email.trim().toLowerCase();
    const un = username.trim().toLowerCase();
    const name = (fullName || username).trim();

    if (!em || !un || !password) {
      setErrMsg("Please enter email, username, and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // session cookie set by server
        body: JSON.stringify({ email: em, username: un, password, name }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Registration failed.");

      // Logged in immediately after register (per backend)
      if (typeof onRegisterSuccess === "function") {
        onRegisterSuccess(data.user);
      } else if (typeof onBackClick === "function") {
        onBackClick();
      }
    } catch (err) {
      console.error("Register error:", err);
      setErrMsg(err.message || "Registration failed.");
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
        <div className="title-with-icon">
          <img
            src="https://cdn-icons-png.flaticon.com/512/4275/4275537.png"
            alt="Pixel Earth Logo"
            className="logo large-logo"
          />
          <div>
            <h1 className="game-title">REGISTER</h1>
            <p className="subtitle">Join the mission</p>
          </div>
        </div>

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

        <form onSubmit={handleRegister} style={{ width: "100%" }}>
          <input
            type="text"
            className="input-field"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
          />
          <input
            type="email"
            className="input-field"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            type="text"
            className="input-field"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
          <input
            type="password"
            className="input-field"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />

          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        <button className="btn secondary" onClick={onBackClick} disabled={loading}>
          Back
        </button>
      </div>
    </div>
  );
}

export default RegisterPage;
