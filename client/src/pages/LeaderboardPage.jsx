// src/pages/LeaderboardPage.js
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./LoginPage.css";

export default function LeaderboardPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();
  const API_BASE = process.env.REACT_APP_API_BASE || "";

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/users/leaderboard`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to fetch leaderboard.");
        setUsers(data.users || []);
      } catch (err) {
        setErrorMsg(err.message || "Failed to load leaderboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, [API_BASE]);

  return (
    <div className="profile-container">
      {/* Background layers */}
      <div className="pixel-stars"></div>
      <div className="floating-orbs"></div>
      <div className="green-hills"></div>

      {/* Header */}
      <header
        className="profile-header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          padding: "20px 0",
        }}
      >
        <button
          className="profile-btn"
          onClick={() => navigate("/home")}
          style={{
            position: "absolute",
            left: "20px",
            top: "50%",
            transform: "translateY(-50%)",
          }}
        >
          ⬅ Back
        </button>

        <h2
          className="section-title"
          style={{
            fontSize: "2.5rem",
            textAlign: "center",
            margin: 0,
            fontWeight: "bold",
            color: "#aef3ff",
            textShadow: "0 0 12px rgba(126,232,255,0.7), 0 0 20px rgba(126,232,255,0.4)",
            letterSpacing: "1px",
          }}
        >
          Leaderboard
        </h2>
      </header>

      {/* Content Section */}
      <div style={{ paddingTop: 60 }}>
        {errorMsg && (
          <div
            style={{
              background: "rgba(255, 0, 0, 0.12)",
              border: "1px solid rgba(255, 0, 0, 0.35)",
              color: "#ffb3b3",
              padding: "10px 12px",
              borderRadius: 10,
              margin: "12px auto",
              maxWidth: 600,
              textAlign: "center",
              fontWeight: 700,
            }}
          >
            {errorMsg}
          </div>
        )}

        {loading ? (
          <p style={{ textAlign: "center", marginTop: 50 }}>Loading leaderboard…</p>
        ) : (
          <div
            style={{
              maxWidth: 600,
              margin: "0 auto",
              background: "rgba(0, 0, 0, 0.2)",
              borderRadius: 12,
              padding: "10px 0",
            }}
          >
            {users.map((user, index) => (
              <div
                key={user._id || index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 15px",
                  borderBottom: "1px solid rgba(255,255,255,0.1)",
                  background:
                    index === 0
                      ? "rgba(255, 215, 0, 0.15)"
                      : index === 1
                      ? "rgba(192, 192, 192, 0.15)"
                      : index === 2
                      ? "rgba(205, 127, 50, 0.15)"
                      : "transparent",
                  fontWeight: index < 3 ? 700 : 500,
                }}
              >
                <div>
                  <strong style={{ marginRight: 8 }}>{index + 1}.</strong>
                  {user.username || "Anonymous"}
                </div>
                <div>⭐ {user.xp ?? 0} XP</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
