import Chama from "../models/Chama.js";
import ChamaMember from "../models/ChamaMember.js";

/**
 * Middleware requires an active chama context on all chama-scoped routes.
 * Must be used after auth middleware (which sets req.user).
 * 
 * Usage:
 *   router.use('/chamas/:chamaId', requireChama, protectedRoutes)
 * 
 * Sets:
 *   - req.chama: The Chama document
 *   - req.chamaMember: The ChamaMember document
 */
export const requireChama = async (req, res, next) => {
  const { chamaId } = req.params;
  const userId = req.user._id;

  if (!chamaId) {
    return res.status(400).json({ message: "Chama ID is required" });
  }

  try {
    const chama = await Chama.findById(chamaId);
    if (!chama || !chama.isActive) {
      return res.status(404).json({ message: "Chama not found or inactive" });
    }

    const chamaMember = await ChamaMember.findOne({
      chama: chamaId,
      user: userId,
      status: "active",
    });

    if (!chamaMember) {
      return res.status(403).json({ 
        message: "You are not an active member of this Chama" 
      });
    }

    // Attach to request for use in route handlers
    req.chama = chama;
    req.chamaMember = chamaMember;
    next();
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid Chama ID format" });
    }
    next(err);
  }
};

/**
 * Require specific role within the chama
 * @param {...string} roles - One or more allowed roles
 */
export const requireChamaRole = (...roles) => (req, res, next) => {
  if (!req.chamaMember) {
    return res.status(500).json({ message: "Tenant context not initialized" });
  }

  if (!roles.includes(req.chamaMember.role)) {
    return res.status(403).json({ 
      message: `Access denied. Required role: ${roles.join(" or ")}` 
    });
  }
  next();
};

/**
 * Admin roles for a chama: chairperson and treasurer
 */
export const chamaAdminRoles = ["chairperson", "treasurer"];

/**
 * Check if user is admin of the current chama
 */
export const requireChamaAdmin = (req, res, next) => {
  if (!req.chamaMember) {
    return res.status(500).json({ message: "Tenant context not initialized" });
  }

  if (!chamaAdminRoles.includes(req.chamaMember.role)) {
    return res.status(403).json({ 
      message: "Chairperson or Treasurer access only" 
    });
  }
  next();
};