// src/pages/AddDocumentsPage.js
import React, { useEffect, useState, useCallback } from "react";
import "./LoginPage.css";

function AddDocumentsPage({ onBackClick }) {
  const [me, setMe] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [newCourseName, setNewCourseName] = useState("");

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [notice, setNotice] = useState("");

  const API_BASE = process.env.REACT_APP_API_BASE || "";

  // ---------- helpers ----------
  const fetchMe = useCallback(async () => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      credentials: "include",
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Failed to load profile.");
    return data.user;
  }, [API_BASE]);

  const fetchCourses = useCallback(async () => {
    const res = await fetch(`${API_BASE}/courses`, {
      credentials: "include",
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Failed to load courses.");
    return data.courses || [];
  }, [API_BASE]);

  const createCourse = useCallback(
    async (name) => {
      const res = await fetch(`${API_BASE}/courses`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to create course.");
      return data.course;
    },
    [API_BASE]
  );

  // ---------- init ----------
  useEffect(() => {
    (async () => {
      setLoading(true);
      setErrMsg("");
      setNotice("");
      try {
        const user = await fetchMe();
        setMe(user);
        const cs = await fetchCourses();
        setCourses(cs);
        // Preselect first course if exists
        if (cs.length && !selectedCourseId) {
          setSelectedCourseId(cs[0]._id);
        }
      } catch (e) {
        setErrMsg(e.message || "Failed to load.");
      } finally {
        setLoading(false);
      }
    })();
  }, [fetchMe, fetchCourses, selectedCourseId]);

  // ---------- file handlers ----------
  const handleFileChange = (e) => {
    const uploaded = Array.from(e.target.files || []);
    if (!uploaded.length) return;

    // backend allows up to 5 files at a time
    const combined = [...files, ...uploaded].slice(0, 5);
    setFiles(combined);
  };

  const removeFileAt = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // ---------- save (create course if needed, then upload) ----------
  const handleSave = async () => {
    setErrMsg("");
    setNotice("");

    if (!me?._id) {
      setErrMsg("Please log in to upload documents.");
      return;
    }

    if (!files.length) {
      setErrMsg("Please add at least one PDF or TXT file.");
      return;
    }

    let courseId = selectedCourseId;
    const name = newCourseName.trim();

    if (!courseId && !name) {
      setErrMsg("Please choose a course or enter a new course name.");
      return;
    }

    try {
      setSaving(true);

      // Create new course if needed
      if (!courseId) {
        const course = await createCourse(name);
        courseId = course._id;
        // refresh course list and select the new one
        const cs = await fetchCourses();
        setCourses(cs);
        setSelectedCourseId(courseId);
      }

      // Build form data; field must be 'files'
      const fd = new FormData();
      files.forEach((f) => fd.append("files", f));
      const res = await fetch(`${API_BASE}/courses/${courseId}/notes`, {
        method: "POST",
        credentials: "include",
        body: fd, // do NOT set Content-Type manually
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Upload failed.");

      setNotice(`Uploaded ${Array.isArray(data.notes) ? data.notes.length : 0} document(s) successfully.`);
      setFiles([]);
      setNewCourseName("");
      // Optionally return to homepage:
      // onBackClick?.();
    } catch (e) {
      setErrMsg(e.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const acceptTypes = ".pdf,.txt,application/pdf,text/plain";

  return (
    <div className="add-documents-container">
      <div className="pixel-stars"></div>
      <div className="floating-orbs"></div>
      <div className="green-hills"></div>

      {/* Header */}
      <header className="profile-header">
        <button className="profile-btn" onClick={onBackClick}>
          <span className="btn-icon">⬅</span> Back
        </button>

        <div className="header-right-group" style={{ gap: 10 }}>
          {/* Existing course selector */}
          <select
            className="input-field header-input"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            disabled={loading || saving}
            style={{ minWidth: 220 }}
          >
            {courses.length === 0 ? (
              <option value="">No courses (enter a new name)</option>
            ) : (
              <>
                <option value="">Select a course</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </>
            )}
          </select>

          <span style={{ opacity: 0.7, fontSize: 12 }}>or</span>

          {/* Create new course inline */}
          <input
            type="text"
            className="input-field header-input"
            placeholder="New course name"
            value={newCourseName}
            onChange={(e) => setNewCourseName(e.target.value)}
            disabled={loading || saving}
            style={{ minWidth: 220 }}
          />

          {/* Upload input */}
          <label className="btn upload-btn" style={{ cursor: loading ? "not-allowed" : "pointer" }}>
            📄 Add Files
            <input
              type="file"
              accept={acceptTypes}
              multiple
              onChange={handleFileChange}
              style={{ display: "none" }}
              disabled={loading || saving}
            />
          </label>

          <button className="btn save-btn" onClick={handleSave} disabled={saving || loading}>
            {saving ? "Uploading…" : "💾 Save"}
          </button>
        </div>
      </header>

      {/* Notices */}
      {(errMsg || notice) && (
        <div
          style={{
            background: errMsg ? "rgba(255, 0, 0, 0.12)" : "rgba(0,255,0,0.12)",
            border: errMsg ? "1px solid rgba(255, 0, 0, 0.35)" : "1px solid rgba(0,255,0,0.35)",
            color: errMsg ? "#ffb3b3" : "#b3ffb3",
            padding: "10px 12px",
            borderRadius: 10,
            margin: "12px auto",
            maxWidth: 900,
            fontWeight: 700,
            textAlign: "center",
          }}
        >
          {errMsg || notice}
        </div>
      )}

      {/* Uploaded Files Preview */}
      <div className="upload-section" style={{ opacity: loading ? 0.6 : 1 }}>
        <h2 className="section-title">Files to Upload</h2>
        <div className="document-list">
          {files.length === 0 ? (
            <p className="no-files">No documents selected yet.</p>
          ) : (
            files.map((file, idx) => (
              <div key={`${file.name}-${idx}`} className="document-box" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>📘 {file.name}</span>
                <button
                  className="btn secondary"
                  style={{ padding: "4px 8px", fontSize: 12 }}
                  onClick={() => removeFileAt(idx)}
                  disabled={saving}
                  title="Remove this file"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
        <p style={{ fontSize: 12, opacity: 0.7, marginTop: 8 }}>
          Tip: you can upload up to 5 files at a time. Accepted: PDF or TXT.
        </p>
      </div>
    </div>
  );
}

export default AddDocumentsPage;
