import { Router } from "express";
import {
  listUserChamas,
  createChama,
  getChama,
  updateChama,
} from "../controllers/chamaController.js";
import {
  inviteMember,
  acceptInvitation,
  leaveChama,
  listChamaMembers,
} from "../controllers/chamaMemberController.js";
import { uploadMemberAvatar } from "../controllers/avatarController.js";
import { uploadChamaBanner, deleteChamaBanner } from "../controllers/bannerController.js";
import { protect } from "../middleware/auth.js";
import { requireChama, requireChamaAdmin, chamaAdminRoles } from "../middleware/tenant.js";
import { requireSuperAdmin } from "../middleware/requireSuperAdmin.js";
import { uploadAvatar } from "../utils/avatarUpload.js";
import { uploadBanner } from "../utils/bannerUpload.js";

const router = Router();

// User's Chamas (workspace list) - requires auth but no chama context yet
router.get("/", protect, listUserChamas);
// Only super admins can create new chamas directly (chama admins create chamas for themselves via super admin API)
router.post("/", protect, requireSuperAdmin, createChama);

// Individual Chama operations
router.get("/:chamaId", protect, getChama);
router.put("/:chamaId", protect, updateChama);

// Chama banner upload (chairperson, treasurer, secretary only)
router.post(
  "/:chamaId/banner",
  protect,
  requireChama,
  requireChamaAdmin,
  uploadBanner.single("banner"),
  uploadChamaBanner
);
router.delete(
  "/:chamaId/banner",
  protect,
  requireChama,
  requireChamaAdmin,
  deleteChamaBanner
);

// Member invitation and management (requires chama context)
router.post(
  "/:chamaId/members",
  protect,
  requireChama,
  inviteMember
);
router.post(
  "/:chamaId/members/accept",
  protect,
  acceptInvitation
);
router.post(
  "/:chamaId/members/leave",
  protect,
  requireChama,
  leaveChama
);
router.get(
  "/:chamaId/members",
  protect,
  requireChama,
  listChamaMembers
);

// Admin member avatar upload (chairperson, treasurer, secretary only)
router.patch(
  "/:chamaId/members/:userId/avatar",
  protect,
  requireChama,
  requireChamaAdmin,
  uploadAvatar.single("avatar"),
  uploadMemberAvatar
);

export default router;