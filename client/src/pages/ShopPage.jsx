// src/pages/ShopPage.js
import React, { useEffect, useState, useCallback } from "react";
import "./LoginPage.css";

function ShopPage({ onBackClick }) {
  const [items, setItems] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [notice, setNotice] = useState("");

  const API_BASE = process.env.REACT_APP_API_BASE || "";

  // --- tiny helpers ----------------------------------------------------------
  const apiGet = useCallback(
    async (path) => {
      const url = `${API_BASE}${path}${path.includes("?") ? "&" : "?"}_=${Date.now()}`;
      const res = await fetch(url, { credentials: "include", cache: "no-store" });
      let data = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) {
        const err = new Error(data?.error || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    },
    [API_BASE]
  );

  const apiPost = useCallback(
    async (path, body) => {
      const res = await fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body || {}),
      });
      let data = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) {
        const err = new Error(data?.error || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    },
    [API_BASE]
  );

  const refreshMe = useCallback(async () => {
    try {
      const meJson = await apiGet("/auth/me");
      setMe(meJson.user || null);
    } catch (e) {
      if (e.status === 401) setMe(null);
      else throw e;
    }
  }, [apiGet]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setErrMsg("");
    setNotice("");
    try {
      await refreshMe(); // ensure we have up-to-date money & counts first
      const itemsJson = await apiGet("/shop/items");
      setItems(Array.isArray(itemsJson.items) ? itemsJson.items : []);
    } catch (e) {
      setErrMsg(e.message || "Failed to load shop.");
    } finally {
      setLoading(false);
    }
  }, [apiGet, refreshMe]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const onFocus = () => refreshMe().catch(() => {});
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshMe]);

  // --- UI helpers ------------------------------------------------------------
  const iconFor = (sku, type) => {
    if (type === "hint" || sku?.includes("hint")) return "💡";
    if (type === "skip" || sku?.includes("skip")) return "⏭️";
    if (type === "eliminate" || sku?.includes("eliminate") || sku?.includes("delete")) return "❌";
    return "🛒";
  };

  const userCountFor = (type) => {
    if (!me) return 0;
    if (type === "hint") return Number(me.hintCount ?? 0);
    if (type === "skip") return Number(me.skipCount ?? 0);
    if (type === "eliminate") return Number(me.dooCount ?? 0);
    return 0;
  };

  // --- Buy handler (robust + visible feedback) ------------------------------
  const handleBuy = async (sku, rawPrice) => {
    setErrMsg("");
    setNotice("");

    const price = Number(rawPrice);
    const balance = Number(me?.money ?? 0);

    // Visible debug line so you know the click is actually firing
    console.log("[SHOP] buy click →", { sku, price, balance });

    if (!me) { setErrMsg("Please log in to purchase."); return; }
    if (!Number.isFinite(price)) { setErrMsg("Invalid price."); return; }
    if (balance < price) { setErrMsg("Not enough coins."); return; }

    setBuying(sku);
    try {
      // Call server. Your /shop/purchase returns { ok: true, ... } on success.
      const result = await apiPost("/shop/purchase", { sku });
      // If server also returns updated counts/balance, we can optimistically apply:
      if (result && (typeof result.balance === "number" ||
                     typeof result.hintCount === "number" ||
                     typeof result.skipCount === "number" ||
                     typeof result.dooCount === "number")) {
        setMe((prev) => prev ? {
          ...prev,
          money: typeof result.balance === "number" ? result.balance : prev.money - price,
          hintCount: typeof result.hintCount === "number" ? result.hintCount :
                     (sku.includes("hint") ? (Number(prev.hintCount ?? 0) + 1) : prev.hintCount),
          skipCount: typeof result.skipCount === "number" ? result.skipCount :
                     (sku.includes("skip") ? (Number(prev.skipCount ?? 0) + 1) : prev.skipCount),
          dooCount:  typeof result.dooCount  === "number" ? result.dooCount  :
                     (sku.includes("eliminate") ? (Number(prev.dooCount ?? 0) + 1) : prev.dooCount),
        } : prev);
      } else {
        // Or just re-pull from source of truth
        await refreshMe();
      }

      //setNotice("Purchase successful!");
    } catch (e) {
      console.error("[SHOP] purchase error:", e);
      setErrMsg(e.message || "Purchase failed.");
    } finally {
      setBuying("");
    }
  };

  return (
    <div className="shop-container">
      {/* Background */}
      <div className="pixel-stars"></div>
      <div className="floating-orbs"></div>
      <div className="green-hills"></div>

      {/* Header */}
      <header className="profile-header">
        <button className="profile-btn" onClick={onBackClick}>
          <span className="btn-icon">⬅</span> Back
        </button>

        <div className="profile-header-right">
          <span className="header-item">
            <span className="icon-big">💰</span>
            <span className="icon-text">{loading ? "…" : `$${me?.money ?? 0}`}</span>
          </span>
        </div>
      </header>

      {(errMsg || notice) && (
        <div
          style={{
            background: errMsg ? "rgba(255, 0, 0, 0.12)" : "rgba(0,255,0,0.12)",
            border: errMsg ? "1px solid rgba(255, 0, 0, 0.35)" : "1px solid rgba(0,255,0,0.35)",
            color: errMsg ? "#ffb3b3" : "#b3ffb3",
            padding: "10px 12px",
            borderRadius: 10,
            margin: "12px auto",
            maxWidth: 720,
            fontWeight: 700,
            textAlign: "center",
          }}
        >
          {errMsg || notice}
        </div>
      )}

      {/* Items */}
      <div className="shop-grid">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="shop-box" style={{ opacity: 0.5, animation: "pulse 1.4s infinite" }}>
              Loading…
            </div>
          ))
        ) : items.length === 0 ? (
          <div className="shop-box" style={{ textAlign: "center" }}>
            No items available.
          </div>
        ) : (
          items.map((it) => {
            const price = Number(it.priceCoins);
            const balance = Number(me?.money ?? 0);
            const canBuy = !!me && Number.isFinite(price) && balance >= price;

            const disabled = !me || buying === it.sku || !canBuy;
            const title = !me ? "Log in to purchase" : !canBuy ? "Not enough coins." : `Buy for $${price}`;

            return (
              <div className="shop-box" key={it.sku}>
                <div className="shop-icon">{iconFor(it.sku, it.type)}</div>
                <div className="shop-title">{it.name}</div>

                <button
                  className="buy-btn"
                  disabled={disabled}
                  title={title}
                  onClick={() => handleBuy(it.sku, price)}
                  // keep the look; ensure the event always hits the button
                  style={{ width: "auto" }}
                >
                  {buying === it.sku ? "Buying…" : `Buy for $${price}`}
                </button>

                {/* Show player's current count for this item */}
                <div style={{ fontSize: 12, opacity: 0.85, marginTop: 10 }}>
                  You have: <b>{userCountFor(it.type)}</b>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default ShopPage;
