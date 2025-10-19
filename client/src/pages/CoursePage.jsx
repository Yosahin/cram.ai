// src/pages/CoursePage.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import "./LoginPage.css";

export default function CoursePage({ courseId, onBackClick }) {
  const API_BASE = process.env.REACT_APP_API_BASE || "";

  // ---------- STATE ----------
  const [me, setMe] = useState(null);
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);

  const [errMsg, setErrMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmNoteId, setConfirmNoteId] = useState(null);


  // Upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");

  // Quiz modal
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedNode, setSelectedNode] = useState("");
  const [question, setQuestion] = useState(null);
  const [qLoading, setQLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [curDiff, setCurDiff] = useState(null);

  // Lifelines
  const [showHint, setShowHint] = useState(false);
  const [removedLetters, setRemovedLetters] = useState(new Set());
  const [usedHint, setUsedHint] = useState(false);
  const [usedSkip, setUsedSkip] = useState(false);
  const [usedFifty, setUsedFifty] = useState(false);

  // Tracking
  const [answersByNode, setAnswersByNode] = useState({});
  const [completedNodes, setCompletedNodes] = useState(new Set());

  const letters = useMemo(() => ["A", "B", "C", "D"], []);

  // ---------- API HELPERS ----------
  const apiGet = useCallback(async (path) => {
    const url = `${API_BASE}${path}${path.includes("?") ? "&" : "?"}_=${Date.now()}`;
    const res = await fetch(url, { credentials: "include", cache: "no-store" });
    let j = {};
    try { j = await res.json(); } catch {}
    if (!res.ok) throw new Error(j?.error || `Request failed (${res.status})`);
    return j;
  }, [API_BASE]);

  const apiPost = useCallback(async (path, body) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": body instanceof FormData ? undefined : "application/json" },
      credentials: "include",
      body: body instanceof FormData ? body : JSON.stringify(body || {})
    });
    let j = {};
    try { j = await res.json(); } catch {}
    if (!res.ok) throw new Error(j?.error || `Request failed (${res.status})`);
    return j;
  }, [API_BASE]);

  const apiDelete = useCallback(async (path) => {
    const res = await fetch(`${API_BASE}${path}`, { method: "DELETE", credentials: "include" });
    let j = {};
    try { j = await res.json(); } catch {}
    if (!res.ok) throw new Error(j?.error || `Request failed (${res.status})`);
    return j;
  }, [API_BASE]);

  // ---------- LOAD ----------
  const loadMe = useCallback(async () => {
    try { const j = await apiGet("/auth/me"); setMe(j.user || null); } catch { setMe(null); }
  }, [apiGet]);

  const loadCourse = useCallback(async () => {
    if (!courseId) { setData(null); setNotes([]); setLoading(false); return; }
    setLoading(true);
    try {
      const c = await apiGet(`/courses/${courseId}`);
      setData(c.course || null);
      const n = await apiGet(`/courses/${courseId}/notes`);
      setNotes(Array.isArray(n.notes) ? n.notes : []);
    } catch (e) {
      setErrMsg(e.message || "Failed to load course.");
    } finally { setLoading(false); }
  }, [apiGet, courseId]);

  useEffect(() => { loadMe(); loadCourse(); }, [loadMe, loadCourse]);

  // ---------- NOTES ----------
  const deleteNote = async (noteId) => {
    if (!noteId) return;
    try {
      await apiDelete(`/courses/${courseId}/notes/${noteId}`);
      await loadCourse();
    } catch (e) { setErrMsg(e.message); }
  };

  // ---------- ROADMAP ----------
  const buildRoadmap = async () => {
    if (!notes.length) return setErrMsg("Upload at least one PDF before building a roadmap.");
    setBuilding(true);
    try { await apiPost(`/courses/${courseId}/roadmap/build`); await loadCourse(); setNotice("Roadmap ready."); }
    catch (e) { setErrMsg(e.message || "Failed to build roadmap."); }
    finally { setBuilding(false); }
  };

  // ---------- UPLOAD ----------
  const openUpload = () => { setFiles([]); setUploadErr(""); setShowUpload(true); document.body.style.overflow = "hidden"; };
  const closeUpload = () => { if (uploading) return; setShowUpload(false); document.body.style.overflow = ""; };
  const pickFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    const pdfs = picked.filter(f => f.type === "application/pdf");
    if (pdfs.length !== picked.length) setUploadErr("Only PDF files are allowed.");
    setFiles(pdfs.slice(0, 5));
  };
  const canUpload = files.length > 0 && files.every(f => f.type === "application/pdf");
  const uploadFiles = async () => {
    if (!canUpload) return setUploadErr("Please select at least one valid PDF.");
    setUploading(true);
    try {
      const form = new FormData();
      files.forEach(f => form.append("files", f, f.name));
      const res = await fetch(`${API_BASE}/courses/${courseId}/notes`, { method: "POST", credentials: "include", body: form });
      if (!res.ok) throw new Error("Upload failed.");
      await loadCourse();
      setFiles([]);
      setShowUpload(false);
      document.body.style.overflow = "";
    } catch (e) {
      setUploadErr(e.message || "Failed to upload notes.");
    } finally { setUploading(false); }
  };

  // ---------- QUIZ ----------
  const getQuestion = useCallback(async (nodeKey) => {
    if (!courseId || !nodeKey) return;
    setQLoading(true);
    setAnswer(""); setResult(null);
    setShowHint(false);
    setRemovedLetters(new Set());
    setUsedHint(false);
    setUsedSkip(false);
    setUsedFifty(false);
    try {
      const j = await apiGet(`/courses/${encodeURIComponent(courseId)}/nodes/${encodeURIComponent(nodeKey)}/question`);
      setQuestion(j?.question || null);
      setCurDiff(j?.difficulty ?? null);
    } catch (e) {
      setQuestion(null);
    } finally {
      setQLoading(false);
    }
  }, [apiGet, courseId]);

  const openQuiz = async (nodeKey) => {
    setSelectedNode(nodeKey);
    setShowQuiz(true);
    document.body.style.overflow = "hidden";
    await getQuestion(nodeKey);
  };

  const closeQuiz = () => {
    setShowQuiz(false);
    document.body.style.overflow = "";
  };

  const submitAnswer = async () => {
    if (!courseId || !selectedNode || !answer || !!result) return;
    try {
      const j = await apiPost(`/courses/${encodeURIComponent(courseId)}/nodes/${encodeURIComponent(selectedNode)}/answer`, { selected: answer });
      setResult(j);
      setCurDiff(j?.nextDifficulty ?? curDiff);
      setAnswersByNode(prev => {
        const next = { ...prev, [selectedNode]: (prev[selectedNode] || 0) + 1 };
        if (next[selectedNode] >= 10) setCompletedNodes(s => new Set([...s, selectedNode]));
        return next;
      });
      await loadMe();
      await loadCourse();
    } catch (e) { setErrMsg(e.message); }
  };

  const useHint = async () => {
    if (!question || usedHint || result) return;
    if ((me?.hintCount ?? 0) <= 0) return setNotice("You have no hints.");
    try {
      await apiPost(`/courses/${courseId}/nodes/${encodeURIComponent(selectedNode)}/hint/use`, {});
      setShowHint(true); setUsedHint(true);
      await loadMe();
    } catch {
      setShowHint(true); setUsedHint(true);
      setMe(m => m ? { ...m, hintCount: Math.max(0, (m.hintCount || 0) - 1) } : m);
    }
  };

  const useSkip = async () => {
    if (!question || usedSkip || result) return;
    if ((me?.skipCount ?? 0) <= 0) return setNotice("You have no skips.");
    try {
      await apiPost(`/courses/${courseId}/nodes/${encodeURIComponent(selectedNode)}/skip/use`, {});
      setUsedSkip(true); await loadMe(); await getQuestion(selectedNode);
    } catch {
      setUsedSkip(true);
      setMe(m => m ? { ...m, skipCount: Math.max(0, (m.skipCount || 0) - 1) } : m);
      await getQuestion(selectedNode);
    }
  };

  const useFifty = async () => {
    if (!question || usedFifty || result) return;
    if ((me?.dooCount ?? 0) <= 0) return setNotice("You have no 50/50.");
    try {
      const j = await apiPost(`/courses/${courseId}/nodes/${encodeURIComponent(selectedNode)}/fifty/use`, {});
      const toRemove = j?.remove;
      if (toRemove) setRemovedLetters(s => new Set([...s, toRemove]));
      setUsedFifty(true);
      await loadMe();
    } catch {
      const pool = letters.filter(l => !removedLetters.has(l));
      if (pool.length) setRemovedLetters(s => new Set([...s, pool[Math.floor(Math.random() * pool.length)]]));
      setUsedFifty(true);
      setMe(m => m ? { ...m, dooCount: Math.max(0, (m.dooCount || 0) - 1) } : m);
    }
  };

  // ---------- UI STYLES ----------
  const roadmap = data?.roadmap || [];
  const rawLocation = Number.isFinite(data?.location) ? data.location : 0;
  const currentIndex = Math.max(0, Math.min(rawLocation, Math.max(roadmap.length - 1, 0)));
  const stepLabel = roadmap.length ? `${currentIndex + 1} of ${roadmap.length}` : "0 of 0";
  const progressPct = roadmap.length > 1
    ? Math.round((currentIndex / (roadmap.length - 1)) * 100)
    : roadmap.length === 1 ? (currentIndex ? 100 : 0) : 0;

  const xp = Number(me?.xp ?? 0);
  const money = Number(me?.money ?? 0);

  const cardStyle = { background: "rgba(26,26,58,0.92)", border: "3px solid #6cf", borderRadius: 10, padding: 14, boxShadow: "0 0 10px #6cf" };
  const sectionTitle = { fontSize: 12, color: "#6cf", textShadow: "0 0 10px #6cf", marginBottom: 6, letterSpacing: 0.5 };
  const barOuter = { height: 10, background: "#111", border: "3px solid #6cf", borderRadius: 6, boxShadow: "inset 0 0 12px #6cf", overflow: "hidden", margin: "6px 0 8px" };
  const barFill = (w) => ({ height: "100%", width: `${w}%`, background: "#6cf", boxShadow: "inset 0 0 12px #6cf" });

  const notesBox = { ...cardStyle, width: "48%", height: "200px", display: "flex", flexDirection: "column", overflow: "hidden" };
  const notesList = { display: "flex", flexDirection: "column", gap: 4, overflowY: "auto" };
  const noteRow = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "2px 6px", border: "2px solid #6cf", borderRadius: 6, background: "rgba(26,26,58,0.92)", fontSize: 11, boxShadow: "0 0 5px #6cf", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
  const deleteBtnStyle = {
    background: "transparent",
    border: "none",
    color: "#ff4444",
    fontSize: 18,
    cursor: "pointer",
    padding: 0,
    lineHeight: 1,
    flexShrink: 0,
    pointerEvents: "auto", // 👈 makes sure it's clickable
    zIndex: 10,            // 👈 bring it above overlays
    position: "relative",
  };
  

  const roadmapBox = { 
    ...cardStyle,
    width: "52%",                   // ⬅ wider box
    height: "220px",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden"
  };
  
  const roadmapList = {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    overflowY: "auto",              // ⬅ scrollable vertically
    paddingRight: 6
  };
  
  
  const roadmapRow = (isCurrent, isCompleted) => ({
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "4px 6px", border: "2px solid #6cf", borderRadius: 6,
    background: isCurrent ? "#163656" : "rgba(26,26,58,0.92)",
    fontSize: 11, boxShadow: isCompleted ? "0 0 8px #0f0" : "0 0 5px #6cf",
    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
  });
  const practiceBtn = { background: "transparent", border: "1px solid #6cf", color: "#6cf", fontSize: 10, padding: "2px 6px", borderRadius: 6, cursor: "pointer", flexShrink: 0 };

  const modalOverlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 1000 };
  const modalBox = {
    width: "100%",
    maxWidth:900,            // smaller width
    maxHeight: "90vh",        // less height
    background: "rgba(26,26,58,0.92)",
    border: "4px solid #6cf",
    borderRadius: 10,
    padding: 10,              // less padding
    boxShadow: "0 0 25px #6cf",
    overflowY: "auto"         // allows internal scrolling if needed
  };
  
  // ---------- RENDER ----------
  return (
    <div className="profile-container course-page" style={{ position: "relative", minHeight: "100vh" }}>
      <div className="pixel-stars" /><div className="floating-orbs" /><div className="green-hills" />

      {/* Header */}
      <header className="profile-header" style={{ position: "fixed", insetInline: 0, top: 0, zIndex: 5 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 960, margin: "0 auto", width: "100%", paddingInline: 10 }}>
          <button className="profile-btn" onClick={onBackClick} title="Back">⬅ Back</button>
          <div className="profile-header-right" style={{ gap: 8 }}>
            <span className="header-item"><span className="icon-big">⭐</span>{xp}</span>
            <span className="header-item"><span className="icon-big">💰</span>${money}</span>
          </div>
        </div>
      </header>

      <div className="page-inner" style={{ height: "calc(100vh - 88px)", overflowY: "hidden", paddingTop: 100, maxWidth: 960, margin: "0 auto", position: "relative", zIndex: 3 }}>
        {/* Progress */}
        <div style={{ ...cardStyle, marginBottom: 8, display: "grid", gap: 8, gridTemplateColumns: "1fr auto" }}>
          <div style={{ minWidth: 0 }}>
            <div className="section-title" style={sectionTitle}>Course</div>
            <div style={{ fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {data?.name || "Course"}
            </div>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>Step {stepLabel}</div>
            <div style={barOuter}><div style={barFill(progressPct)} /></div>
          </div>
          <div style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <button className="btn" disabled={!notes.length || building} onClick={buildRoadmap}>
              {building ? "Building…" : "Build / Rebuild Roadmap"}
            </button>
            <button className="btn secondary" onClick={openUpload}>+ Add PDFs</button>
          </div>
        </div>

        {/* Notes + Roadmap */}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          {/* Notes */}
          <div style={notesBox}>
            <div className="section-title" style={sectionTitle}>Notes</div>
            {loading ? (
              <div className="subtitle" style={{ margin: 0 }}>Loading…</div>
            ) : notes.length ? (

              <div style={notesList}>
                {notes.map((n) => (
                  <div key={n._id} style={noteRow} title={n.name}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>📄 {n.name}</span>
                    <button
                      style={deleteBtnStyle}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmNoteId(n._id);
                      }}
                      title="Delete"
                    >
                      🗑
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="subtitle" style={{ margin: 0 }}>No files yet.</div>
            )}
          </div>

          {/* Roadmap */}
          <div style={roadmapBox}>
            <div className="section-title" style={sectionTitle}>Roadmap</div>
            {!roadmap.length ? (
              <div className="subtitle" style={{ margin: 0 }}>No topics yet.</div>
            ) : (
              <div style={roadmapList}>
                {roadmap.map((nodeKey, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isCompleted = completedNodes.has(nodeKey);
                  return (
                    <div key={nodeKey} style={roadmapRow(isCurrent, isCompleted)}>
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          flex: 1
                        }}
                      >
                        {nodeKey}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 8, opacity: 0.85, whiteSpace: "nowrap" }}>
                          {isCurrent
                            ? "▶ Current"
                            : isCompleted
                            ? "✓ Completed"
                            : idx < currentIndex
                            ? "Visited"
                            : "Upcoming"}
                        </span>
                        <button style={practiceBtn} onClick={() => openQuiz(nodeKey)}>
                          Practice
                        </button>
                      </div>
                    </div>



                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* -------- Delete Note Confirmation Modal -------- */}
    {confirmNoteId && (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
        }}
        onClick={() => setConfirmNoteId(null)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            background: "#0b1020",
            padding: 20,
            border: "3px solid #6cf",
            borderRadius: 12,
            boxShadow: "0 0 20px #6cf",
            maxWidth: 300,
            textAlign: "center",
          }}
        >
          <h3 style={{ marginBottom: 10 }}>Delete this file?</h3>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <button
              className="btn"
              style={{ background: "#c62828", flex: 1 }}
              onClick={async () => {
                await deleteNote(confirmNoteId);
                setConfirmNoteId(null);
              }}
            >
              Yes
            </button>
            <button className="btn secondary" style={{ flex: 1 }} onClick={() => setConfirmNoteId(null)}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}


      {/* -------- Upload Modal -------- */}
      {showUpload && (
        <div style={modalOverlay} onClick={closeUpload} role="dialog" aria-modal="true">
          <div style={{ ...modalBox, maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <h3 className="game-title" style={{ margin: 0 }}>Upload PDFs</h3>
              <button className="btn secondary tiny" onClick={closeUpload} title="Close">✖</button>
            </div>
            <input className="input-field" type="file" multiple accept="application/pdf" onChange={pickFiles} />
            {!!files.length && (
              <ul style={{ marginTop: 6 }}>
                {files.map((f,i) => (
                  <li key={i} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {f.name} <span className="subtitle">({Math.ceil(f.size/1024)} KB)</span>
                  </li>
                ))}
              </ul>
            )}
            {uploadErr && (
              <div className="login-box" style={{ maxWidth: 600, padding: "8px 12px", marginTop: 8 }}>{uploadErr}</div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button className="btn" disabled={uploading || !canUpload} onClick={uploadFiles}>
                {uploading ? "Uploading…" : "Upload"}
              </button>
              <button className="btn secondary" disabled={uploading} onClick={closeUpload}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* -------- Original Quiz Modal Restored -------- */}
      {showQuiz && (
        <div style={modalOverlay} onClick={closeQuiz} role="dialog" aria-modal="true">
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <h3 className="game-title" style={{ margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                Topic: {selectedNode}
              </h3>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className="subtitle">Difficulty {curDiff ?? "—"}/5</span>
                <button className="btn secondary tiny" onClick={closeQuiz} title="Close">✖</button>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
              <button
                className="btn secondary tiny"
                disabled={!question || usedHint || !!result || (me?.hintCount ?? 0) <= 0}
                onClick={useHint}
              >
                🔍 Hint {usedHint ? "✓" : `(${me?.hintCount ?? 0})`}
              </button>
              <button
                className="btn secondary tiny"
                disabled={!question || usedFifty || !!result || (me?.dooCount ?? 0) <= 0}
                onClick={useFifty}
              >
                🎯 Remove One {usedFifty ? "✓" : `(${me?.dooCount ?? 0})`}
              </button>
              <button
                className="btn secondary tiny"
                disabled={!question || usedSkip || !!result || (me?.skipCount ?? 0) <= 0}
                onClick={useSkip}
              >
                ⏭️ Skip {usedSkip ? "✓" : `(${me?.skipCount ?? 0})`}
              </button>
            </div>

            <div>
              {qLoading && <div className="subtitle">Loading question…</div>}
              {!qLoading && question && (
                <>
                  <div className="game-title" style={{ fontSize: 14, marginBottom: 8 }}>{question.prompt}</div>
                  {showHint && !!question.hint && (
                    <div style={{
                      background: "#111",
                      border: "3px solid #6cf",
                      borderRadius: 8,
                      padding: 10,
                      boxShadow: "0 0 8px #6cf",
                      marginBottom: 8
                    }}>
                      Hint: {question.hint}
                    </div>
                  )}
                  {/* Answer choices */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 8,
                        marginTop: 10,
                      }}
                    >
                      {question.choices?.map((c, i) => {
                        const letter = letters[i];
                        const removed = removedLetters.has(letter);
                        const picked = answer === letter;

                        const choiceStyle = {
                          display: "grid",
                          gridTemplateColumns: "24px 1fr",
                          gap: 6,
                          alignItems: "center",
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "3px solid #6cf",
                          background: picked ? "#1a1a40" : "#111",
                          color: "#fff",
                          boxShadow: "0 0 10px #6cf",
                          opacity: removed ? 0.6 : 1,
                          cursor: removed || !!result ? "not-allowed" : "pointer",
                          ...(removed
                            ? { background: "#330", borderColor: "#964", boxShadow: "none" }
                            : {}),
                        };

                        return (
                          <button
                            key={letter}
                            className="btn link"
                            onClick={() => { if (!removed && !result) setAnswer(letter); }}
                            disabled={removed || !!result}
                            style={choiceStyle}
                          >
                            <span style={{ fontWeight: 900 }}>{letter}.</span>
                            <span>{c}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Submit + Next Question */}
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <button
                        className="btn"
                        disabled={!answer || !!result}
                        onClick={submitAnswer}
                        style={{ flex: 1 }}
                      >
                        {result ? "Submitted" : `Submit (${answer || "-"})`}
                      </button>
                      {!!result && (
                        <button className="btn secondary" onClick={() => getQuestion(selectedNode)}>
                          Next Question
                        </button>
                      )}
                    </div>


                  {!!result && (
                    <div style={{ marginTop: 10, paddingTop: 8, borderTop: "3px dashed #6cf" }}>
                      <div style={{ fontWeight: 900 }}>
                        {result.correct ? "✅ Correct!" : "❌ Incorrect"}
                      </div>
                      <div className="subtitle" style={{ marginTop: 4 }}>
                        {result.correct
                          ? `+${result.awards?.xp || 0} XP, +$${result.awards?.money || 0}`
                          : `-${result.penalty?.xp || 0} XP`}
                      </div>
                      <div className="subtitle">Next difficulty: {result.nextDifficulty}/5</div>
                      <div className="subtitle">
                        Answered on this topic: {answersByNode[selectedNode] || 0} / 10
                      </div>
                    </div>
                  )}
                </>
              )}
              {!qLoading && !question && <div className="subtitle">No question yet.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
