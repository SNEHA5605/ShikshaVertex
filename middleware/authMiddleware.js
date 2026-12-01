function requireAuth(req, res, next) {
  if (!req.session || !req.session.admin) return res.status(401).json({ success: false, message: "Unauthorized. Please log in." });
  req.admin = req.session.admin;
  next();
}
module.exports = { requireAuth };
