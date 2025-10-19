// server/routes/shop.js
import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import User from "../models/User.js";

const router = express.Router();

/**
 * Items:
 *  - Remove one answer choice (eliminate)  => 25
 *  - 1 Hint                                => 50
 *  - Skip                                  => 100
 */
const ITEMS = [
  { sku: "eliminate-1", name: "Remove One Answer Choice", priceCoins: 25, type: "eliminate" },
  { sku: "hint-1",      name: "1 Hint",                    priceCoins: 50, type: "hint" },
  { sku: "skip-1",      name: "Skip",                      priceCoins: 100, type: "skip" },
];

// GET /shop/items
router.get("/shop/items", (_req, res) => {
  res.json({ items: ITEMS });
});

// POST /shop/purchase
router.post("/shop/purchase", requireAuth, async (req, res) => {
  try {
    const { sku } = req.body || {};
    if (!sku) return res.status(400).json({ error: "Missing sku." });

    const item = ITEMS.find(i => i.sku === sku);
    if (!item) return res.status(400).json({ error: "Invalid item." });

    // Load user fields we need
    const user = await User.findById(req.userId).select("money hintCount skipCount dooCount");
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Balance check
    const balance = user.money || 0;
    if (balance < item.priceCoins) {
      return res.status(400).json({ error: "Not enough coins." });
    }

    // Build $inc update based on item type
    const inc = { money: -item.priceCoins };
    if (item.type === "hint") {
      inc.hintCount = 1;
    } else if (item.type === "skip") {
      inc.skipCount = 1;
    } else if (item.type === "eliminate") {
      inc.dooCount = 1; // "remove one answer choice"
    }

    const updated = await User.findByIdAndUpdate(
      user._id,
      { $inc: inc },
      { new: true, select: "money hintCount skipCount dooCount" }
    );

    return res.json({
      ok: true,
      balance: updated.money,
      hintCount: updated.hintCount,
      skipCount: updated.skipCount,
      dooCount: updated.dooCount,
    });
  } catch (err) {
    console.error("Purchase error:", err);
    return res.status(500).json({ error: "Failed to complete purchase." });
  }
});

export default router;
