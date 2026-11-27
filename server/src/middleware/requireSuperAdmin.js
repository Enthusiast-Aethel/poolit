/**
 * Middleware that strictly verifies req.user.isSuperAdmin === true.
 * This is independent of any chama_id header - it's platform-wide access control.
 * Must be used after the auth middleware (which sets req.user).
 */
export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.isSuperAdmin !== true) {
    return res.status(403).json({ message: "Super admin access required" });
  }
  next();
};