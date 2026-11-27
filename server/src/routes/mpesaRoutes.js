import { Router } from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import {
  initiateStkPush,
  checkStkStatus,
  stkCallback,
  registerC2BUrls,
  c2bValidation,
  c2bConfirmation,
  listTransactions,
} from "../controllers/mpesaController.js";

const router = Router();

// Public Safaricom Webhooks (no JWT token)
router.post("/callback", stkCallback);
router.post("/c2b/validation", c2bValidation);
router.post("/c2b/confirmation", c2bConfirmation);

// Authenticated Member Endpoints
router.post("/stkpush", protect, initiateStkPush);
router.get("/status/:checkoutRequestID", protect, checkStkStatus);

// Admin Endpoints
router.get("/transactions", protect, adminOnly, listTransactions);
router.post("/c2b/register", protect, adminOnly, registerC2BUrls);

export default router;