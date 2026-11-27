import { Router } from "express";
import {
  listAllChamas,
  registerChama,
  updateChamaStatus,
} from "../controllers/superAdminController.js";
import { protect } from "../middleware/auth.js";
import { requireSuperAdmin } from "../middleware/requireSuperAdmin.js";

const router = Router();

// Super Admin routes - require authentication and super admin role
router.use(protect, requireSuperAdmin);

/**
 * GET /api/super-admin/chamas
 * List all registered Chamas on the platform
 */
router.get("/chamas", listAllChamas);

/**
 * POST /api/super-admin/chamas
 * Register a new Chama and assign its initial Chairperson
 */
router.post("/chamas", registerChama);

/**
 * PATCH /api/super-admin/chamas/:chamaId/status
 * Activate or suspend a Chama
 */
router.patch("/chamas/:chamaId/status", updateChamaStatus);

export default router;