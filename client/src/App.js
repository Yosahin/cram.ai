// src/App.js
import React, { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  useParams,
  Outlet,
} from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import AddDocumentsPage from "./pages/AddDocumentsPage";
import ShopPage from "./pages/ShopPage";
import CoursePage from "./pages/CoursePage";
import LeaderboardPage from "./pages/LeaderboardPage";

const API_BASE = process.env.REACT_APP_API_BASE || "";

/* --- tiny fetch helpers --- */
async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await safeErr(res));
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (!res.ok) throw new Error(await safeErr(res));
  return res.json();
}
async function safeErr(res) {
  try {
    const j = await res.json();
    return j?.error || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

/* --- guard that checks /auth/me --- */
function RequireAuth() {
  const [state, setState] = useState({ checking: true, ok: false });
  const location = useLocation();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await apiGet("/auth/me");
        if (alive) setState({ checking: false, ok: true });
      } catch {
        if (alive) setState({ checking: false, ok: false });
      }
    })();
    return () => {
      alive = false;
    };
  }, [location.pathname]);

  if (state.checking) return null;
  if (!state.ok) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/* --- route shell --- */
function AppShell() {
  const navigate = useNavigate();

  const handleLoginSuccess = () => navigate("/home", { replace: true });
  const handleRegisterSuccess = () => navigate("/home", { replace: true });

  const handleSignOut = async () => {
    try { await apiPost("/auth/logout"); } catch {}
    navigate("/login", { replace: true });
  };

  const openCourse = (course) => {
    if (course?._id) navigate(`/course/${course._id}`);
  };

  return (
    <Routes>
      {/* Default */}
      <Route path="/" element={<Navigate to="/home" replace />} />

      {/* Public */}
      <Route
        path="/login"
        element={
          <LoginPage
            onRegisterClick={() => navigate("/register")}
            onLoginSuccess={handleLoginSuccess}
          />
        }
      />
      <Route
        path="/register"
        element={
          <RegisterPage
            onBackClick={() => navigate("/login")}
            onRegisterSuccess={handleRegisterSuccess}
          />
        }
      />

      {/* Protected */}
      <Route element={<RequireAuth />}>
        <Route
          path="/home"
          element={
            <HomePage
              onProfileClick={() => navigate("/profile")}
              onAddDocumentsClick={() => navigate("/add-documents")}
              onShopClick={() => navigate("/shop")}
              onCourseClick={openCourse}
              onLeaderboardClick={() => navigate("/leaderboard")}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ProfilePage
              onBackClick={() => navigate("/home")}
              onSignOutClick={handleSignOut}
            />
          }
        />
        <Route path="/shop" element={<ShopPage onBackClick={() => navigate(-1)} />} />
        <Route path="/add-documents" element={<AddDocumentsRouteWrapper />} />
        <Route path="/course/:id" element={<CoursePageWrapper />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

function AddDocumentsRouteWrapper() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialCourseId = location.state?.courseId || null;

  return (
    <AddDocumentsPage
      onBackClick={() => navigate("/home")}
      initialCourseId={initialCourseId}
    />
  );
}

// 🧭 FIXED: we now grab the ID param and pass it into CoursePage
function CoursePageWrapper() {
  const navigate = useNavigate();
  const { id } = useParams(); // ✅ get course ID from URL

  return (
    <CoursePage
      courseId={id} // ✅ pass into CoursePage
      onBackClick={() => navigate("/home")}
      onAddDocumentsClick={(c) =>
        navigate("/add-documents", { state: { courseId: c?._id } })
      }
    />
  );
}

export default function App() {
  return <AppShell />;
}
