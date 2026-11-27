import { Router } from "express";
import {
  bulkRecordContributions,
  bulkResolveFines,
  FINE_REASONS,
} from "../controllers/quickRecordController.js";
import { protect } from "../middleware/auth.js";
import { requireChama } from "../middleware/tenant.js";
import { chamaAdminRoles } from "../middleware/tenant.js";

const router = Router();

// Middleware chain: auth -> chama context -> admin role check
const isChamaAdmin = (req, res, next) => {
  if (!req.chamaMember) {
    return res.status(500).json({ message: "Tenant context not initialized" });
  }
  if (!chamaAdminRoles.includes(req.chamaMember.role)) {
    return res.status(403).json({ message: "Chairperson or Treasurer access only" });
  }
  next();
};

/**
 * POST /api/chamas/:chamaId/contributions/bulk
 * Bulk record contributions for multiple members
 */
router.post(
  "/:chamaId/contributions/bulk",
  protect,
  requireChama,
  isChamaAdmin,
  bulkRecordContributions
);

/**
 * PATCH /api/chamas/:chamaId/fines/bulk-resolve
 * Bulk resolve (settle or waive) multiple fines
 */
router.patch(
  "/:chamaId/fines/bulk-resolve",
  protect,
  requireChama,
  isChamaAdmin,
  bulkResolveFines
);

export { FINE_REASONS };
export default router;