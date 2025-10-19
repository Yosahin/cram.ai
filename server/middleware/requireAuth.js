// server/middleware/requireAuth.js
// Minimal session-based guard.
// If you're logged in, req.session.userId exists. That's it.
export default function requireAuth(req, res, next) {
  if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
  req.userId = req.session.userId;
  next();
}
