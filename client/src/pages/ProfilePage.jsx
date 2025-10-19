// src/pages/ProfilePage.jsx
import React, { useEffect, useState, useCallback } from "react";
import "./LoginPage.css";

export default function ProfilePage({ onBackClick, onSignOutClick }) {
  const API_BASE = process.env.REACT_APP_API_BASE || "";

  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");

  // ---- data ----
  const fetchMe = useCallback(async () => {
    setErrMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Failed (${res.status})`);
      setMe(data.user || null);
    } catch (e) {
      setMe(null);
      setErrMsg(e.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE]);

  useEffect(() => { fetchMe(); }, [fetchMe]);
  useEffect(() => {
    const onFocus = () => fetchMe();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchMe]);

  // ---- helpers ----
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(); } catch { return "-"; } };
  const initial = ((me?.name || me?.username || me?.email || "?").trim().charAt(0) || "?").toUpperCase();

  // Always show numbers; no "…"
  const xp    = Number(me?.xp ?? 0);
  const money = Number(me?.money ?? 0);
  const hints = Number(me?.hintCount ?? 0);
  const skips = Number(me?.skipCount ?? 0);
  const doos  = Number(me?.dooCount  ?? 0);

  // long text wrapping helper
  const wrap = { whiteSpace: "normal", overflowWrap: "anywhere", wordBreak: "break-word" };

  return (
    <div
      className="profile-container"
      style={{
        position: "relative",
        height: "100vh",
        overflow: "auto", // page scrolls inside this container
      }}
    >
      {/* Backgrounds */}
      <div className="pixel-stars" />
      <div className="floating-orbs" />
      {/* Keep the green footer fixed */}
      <div
        className="green-hills"
        style={{ position: "fixed", bottom: 0, left: 0, width: "100%", pointerEvents: "none", zIndex: 1 }}
      />

      {/* Header */}
      <header className="profile-header">
        <button className="profile-btn" onClick={onBackClick}>
          <span className="btn-icon">⬅</span> Back
        </button>

        <div className="profile-header-right">
          <span className="header-item" title="XP">
            <span className="icon-big">⭐</span>
            <span className="icon-text">{xp}</span>
          </span>
          <span className="header-item" title="Money">
            <span className="icon-big">💰</span>
            <span className="icon-text">${money}</span>
          </span>
          <button className="signout-btn" onClick={onSignOutClick}>
            <span className="btn-icon">🚪</span> Sign Out
          </button>
        </div>
      </header>

      {/* Error bar (under header) */}
      {errMsg && (
        <div
          style={{
            background: "rgba(255,0,0,0.12)",
            border: "1px solid rgba(255,0,0,0.35)",
            color: "#ffb3b3",
            padding: "10px 12px",
            borderRadius: 10,
            margin: "78px auto 6px",
            fontWeight: 700,
            maxWidth: 960,
            display: "flex",
            gap: 10,
            justifyContent: "space-between",
            alignItems: "center",
            zIndex: 3,
            position: "relative",
          }}
        >
          <span style={{ ...wrap, flex: 1 }}>{errMsg}</span>
          <button className="btn secondary" onClick={fetchMe} style={{ padding: "6px 10px", fontSize: 12 }}>
            Retry
          </button>
        </div>
      )}

      {/* Content wrapper (bottom padding so it never hides behind fixed footer) */}
      <div
        className="profile-info"
        style={{
          marginTop: errMsg ? 8 : 140,  // space below fixed header from LoginPage.css
          opacity: loading ? 0.7 : 1,
          padding: "0 12px 60px",       // bottom ≥ green footer height
          width: "100%",
          maxWidth: 1100,
          marginLeft: "auto",
          marginRight: "auto",
        }}
      >
        {/* Two-column layout that wraps on small screens */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 12,
          }}
        >
          {/* Left column: identity */}
          <div className="course-box" style={{ display: "grid", gap: 10 }}>
            <div
              className="profile-pic"
              style={{
                width: 96,
                height: 96,
                borderRadius: "50%",
                background: "#0d1533",
                border: "1px solid rgba(0,229,255,.35)",
                display: "grid",
                placeItems: "center",
                fontSize: 40,
                color: "#aef3ff",
                boxShadow: "inset 0 0 8px rgba(0,229,255,.08)",
                justifySelf: "center",
              }}
            >
              {initial}
            </div>

            <div style={{ textAlign: "center" }}>
              <div className="section-title" style={{ margin: 0, ...wrap }}>
                {loading ? "Loading…" : (me?.name || me?.username || "Your Profile")}
              </div>
              <div style={{ fontSize: 12, opacity: 0.85, marginTop: 6, ...wrap }}>
                {me?.email ?? "No email"}
              </div>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              <div className="course-box" style={{ padding: 10 }}>
                <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>Username</div>
                <div style={{ fontSize: 12, fontWeight: 700, ...wrap }}>{me?.username ?? "-"}</div>
              </div>
              <div className="course-box" style={{ padding: 10 }}>
                <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>User ID</div>
                <div style={{ fontSize: 12, fontWeight: 700, ...wrap }}>{me?._id ?? "-"}</div>
              </div>
              <div className="course-box" style={{ padding: 10 }}>
                <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>Member since</div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{me?.createdAt ? fmtDate(me.createdAt) : "-"}</div>
              </div>
            </div>
          </div>

          {/* Right column: stats */}
          <div className="course-box" style={{ display: "grid", gap: 12 }}>
            <div className="section-title" style={{ margin: 0 }}>Stats</div>

            <div
              className="stats-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: 10,
              }}
            >
              <div className="course-box" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, opacity: 0.8 }}>XP</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{xp}</div>
              </div>
              <div className="course-box" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Money</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>${money}</div>
              </div>
              <div className="course-box" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Hints</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{hints}</div>
              </div>
              <div className="course-box" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Skips</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{skips}</div>
              </div>
              <div className="course-box" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, opacity: 0.8 }}>Doos</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{doos}</div>
              </div>
            </div>

            {me?.bio && (
              <div className="course-box" style={{ padding: 10 }}>
                <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>About</div>
                <div style={{ fontSize: 12, lineHeight: 1.45, ...wrap }}>{me.bio}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
