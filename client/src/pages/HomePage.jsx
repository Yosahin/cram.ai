// src/pages/HomePage.js
import React, { useEffect, useMemo, useState, useCallback } from "react";
import "./LoginPage.css";

function HomePage({ onProfileClick, onShopClick, onCourseClick, onLeaderboardClick }) {
  const [me, setMe] = useState(null);
  const [courses, setCourses] = useState([]);

  const [loadingMe, setLoadingMe] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(false);

  const [authBanner, setAuthBanner] = useState("");
  const [notice, setNotice] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [courseName, setCourseName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const API_BASE = process.env.REACT_APP_API_BASE || "";

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const apiFetch = useMemo(
    () => async (path, options = {}) => {
      const method = (options.method || "GET").toUpperCase();
      const bust =
        method === "GET"
          ? `${path}${path.includes("?") ? "&" : "?"}_=${Date.now()}`
          : path;

      const res = await fetch(`${API_BASE}${bust}`, {
        credentials: "include",
        cache: "no-store",
        ...options,
      });

      let data = {};
      try {
        data = await res.json();
      } catch {}

      if (!res.ok) {
        const err = new Error(data?.error || `Request failed (${res.status})`);
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    },
    [API_BASE]
  );

  const fetchMe = useCallback(
    async (retries = 1) => {
      let lastErr;
      for (let i = 0; i <= retries; i++) {
        try {
          const d = await apiFetch("/auth/me");
          return d.user;
        } catch (e) {
          lastErr = e;
          if (
            e.status !== 401 &&
            e.status !== 503 &&
            e.status !== 502 &&
            e.status !== 500 &&
            i < retries
          ) {
            await sleep(250);
            continue;
          }
          if (e.status === 401 && i < retries) {
            await sleep(250);
            continue;
          }
          break;
        }
      }
      throw lastErr;
    },
    [apiFetch]
  );

  const refreshAuth = useCallback(async () => {
    setLoadingMe(true);
    setAuthBanner("");
    setNotice("");
    try {
      const user = await fetchMe(2);
      setMe(user);
    } catch (e) {
      if (e.status === 401) {
        setMe(null);
        setAuthBanner("Please log in to view your courses.");
      } else {
        setNotice(e.message || "Failed to load profile.");
      }
    } finally {
      setLoadingMe(false);
    }
  }, [fetchMe]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const loadCourses = useCallback(async () => {
    if (!me?._id) return;
    setLoadingCourses(true);
    setNotice("");
    try {
      const d = await apiFetch("/courses");
      setCourses(d.courses || []);
      setAuthBanner("");
    } catch (e) {
      if (e.status === 401) {
        setAuthBanner("Session expired. Please log in again.");
        setMe(null);
        setCourses([]);
      } else {
        setNotice(e.message || "Failed to load courses.");
      }
    } finally {
      setLoadingCourses(false);
    }
  }, [apiFetch, me?._id]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    const onFocus = async () => {
      try {
        const user = await fetchMe(0);
        setMe(user);
        setAuthBanner("");
        loadCourses();
      } catch {}
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchMe, loadCourses]);

  const openModal = () => {
    setCourseName("");
    setShowModal(true);
  };
  const closeModal = () => {
    if (!submitting) setShowModal(false);
  };

  const ensureAuthed = useCallback(async () => {
    try {
      const user = await fetchMe(0);
      setMe(user);
      return true;
    } catch (e) {
      if (e.status === 401) setAuthBanner("Please log in to create a course.");
      else setNotice(e.message || "Failed to verify session.");
      return false;
    }
  }, [fetchMe]);

  const handleCreateCourse = async (e) => {
    e?.preventDefault?.();
    if (!courseName.trim()) {
      alert("Please enter a course name.");
      return;
    }
    setSubmitting(true);
    try {
      const ok = await ensureAuthed();
      if (!ok) return;

      const { course } = await apiFetch("/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: courseName.trim() }),
      });

      setShowModal(false);
      if (typeof onCourseClick === "function") onCourseClick(course);
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to create course.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="homepage-container">
      <div className="pixel-stars"></div>
      <div className="floating-orbs"></div>
      <div className="green-hills"></div>

      <header className="game-header">
        <div className="header-left">
          <span className="header-item">
            <span className="icon-big">⭐</span>
            <span className="icon-text">
              {loadingMe ? "…" : `XP: ${me?.xp ?? 0}`}
            </span>
          </span>
          <span className="header-item">
            <span className="icon-big">💰</span>
            <span className="icon-text">
              {loadingMe ? "…" : `$${me?.money ?? 0}`}
            </span>
          </span>
        </div>
        <div className="header-right">
          <button className="profile-btn" onClick={onShopClick}>
            <span className="btn-icon">🛍</span> Shop
          </button>
          <button className="profile-btn" onClick={onProfileClick}>
            <span className="btn-icon">👤</span> Profile
          </button>
        </div>
      </header>

      <div className="course-container">
        <div className="course-inner">
          <h2 className="section-title">Your Courses</h2>

          {(authBanner || notice) && (
            <div
              style={{
                background: authBanner
                  ? "rgba(255, 0, 0, 0.12)"
                  : "rgba(255,165,0,0.12)",
                border: authBanner
                  ? "1px solid rgba(255, 0, 0, 0.35)"
                  : "1px solid rgba(255,165,0,0.35)",
                color: authBanner ? "#ffb3b3" : "#ffd699",
                padding: "10px 12px",
                borderRadius: 10,
                marginBottom: 12,
                fontWeight: 700,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{authBanner || notice}</span>
              {authBanner && (
                <button
                  className="btn secondary"
                  onClick={refreshAuth}
                  style={{ padding: "6px 10px", fontSize: 12, width: "auto" }}
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {loadingCourses ? (
            <div className="course-grid">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="course-box skeleton">
                  Loading…
                </div>
              ))}
            </div>
          ) : (
            <div className="course-grid">
              {me && courses.length === 0 && (
                <div className="course-box" style={{ textAlign: "center" }}>
                  No courses yet — add your first one!
                </div>
              )}

              {me &&
                courses.map((c) => (
                  <div
                    key={c._id}
                    className="course-box"
                    onClick={() => onCourseClick?.(c)}
                    title="Open course"
                    style={{ cursor: onCourseClick ? "pointer" : "default" }}
                  >
                    <div style={{ fontWeight: 700, wordBreak: "break-word" }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.8, marginTop: 6 }}>
                      {Array.isArray(c.roadmap)
                        ? `${c.roadmap.length} topics`
                        : "No roadmap yet"}
                    </div>
                  </div>
                ))}

              <div
                className="course-box add-box"
                onClick={openModal}
                title={me ? "Create a course" : "Log in to create a course"}
                style={{
                  opacity: me ? 1 : 0.5,
                  pointerEvents: me ? "auto" : "none",
                }}
              >
                ➕ Add Course
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 🏆 Fixed Leaderboard Button */}
      <div
        style={{
          position: "fixed",
          bottom: 20,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
        }}
      >
        <button
          className="btn"
          onClick={onLeaderboardClick}
          style={{
            fontWeight: 700,
            padding: "10px 24px",
          }}
        >
          🏆 Leaderboard
        </button>
      </div>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 520,
              background: "#0b1020",
              color: "#e8f3ff",
              borderRadius: 18,
              padding: 22,
              border: "1px solid rgba(0,229,255,0.35)",
              boxShadow:
                "0 0 24px rgba(0,229,255,.35), inset 0 0 12px rgba(10,20,40,.65)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 22, color: "#7ee8ff" }}>📚</span>
              <h3
                style={{
                  margin: 0,
                  letterSpacing: 0.5,
                  color: "#aef3ff",
                  textShadow: "0 0 6px rgba(126,232,255,.4)",
                }}
              >
                Create a new course
              </h3>
            </div>

            <p style={{ margin: "8px 0 16px", opacity: 0.85, fontSize: 13 }}>
              Name your course. You can add notes later.
            </p>

            <form onSubmit={handleCreateCourse}>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  marginBottom: 6,
                  color: "#a3dfff",
                }}
              >
                Course name
              </label>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className="input-field"
                placeholder="e.g., Physics Basics"
                style={{
                  width: "100%",
                  marginBottom: 16,
                  background: "#0d1533",
                  color: "#e8f3ff",
                  border: "1px solid rgba(0,229,255,.35)",
                  boxShadow: "inset 0 0 8px rgba(0,229,255,.08)",
                }}
                autoFocus
              />

              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting || !courseName.trim()}
                  style={{
                    flex: 1,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    width: "auto",
                  }}
                >
                  {submitting ? "Creating…" : "Create"}
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={closeModal}
                  disabled={submitting}
                  style={{ flex: 1, width: "auto" }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default HomePage;
