import Chama from "../models/Chama.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { deleteBannerFile } from "../utils/bannerUpload.js";

/**
 * Upload a custom banner for a Chama
 * POST /api/chamas/:chamaId/banner
 * Only chairperson, treasurer, and secretary can perform this action
 */
export const uploadChamaBanner = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;

  if (!req.file) {
    throw new HttpError(400, "No image file provided");
  }

  const chama = await Chama.findById(chamaId);
  if (!chama) {
    throw new HttpError(404, "Chama not found");
  }

  // Delete old banner if exists
  if (chama.bannerUrl) {
    deleteBannerFile(chama.bannerUrl);
  }

  // Update Chama with new banner URL
  const bannerUrl = `/uploads/banners/${req.file.filename}`;
  chama.bannerUrl = bannerUrl;
  await chama.save();

  res.json({
    message: "Banner uploaded successfully",
    bannerUrl,
  });
});

/**
 * Delete a Chama's custom banner
 * DELETE /api/chamas/:chamaId/banner
 * Only chairperson, treasurer, and secretary can perform this action
 */
export const deleteChamaBanner = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;

  const chama = await Chama.findById(chamaId);
  if (!chama) {
    throw new HttpError(404, "Chama not found");
  }

  // Delete old banner file if exists
  if (chama.bannerUrl) {
    deleteBannerFile(chama.bannerUrl);
  }

  // Clear banner URL
  chama.bannerUrl = null;
  await chama.save();

  res.json({
    message: "Banner removed successfully",
    bannerUrl: null,
  });
});