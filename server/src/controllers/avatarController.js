import User from "../models/User.js";
import ChamaMember from "../models/ChamaMember.js";
import Chama from "../models/Chama.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { deleteAvatarFile } from "../utils/avatarUpload.js";

/**
 * Upload/Update current user's avatar
 * POST /api/users/me/avatar
 */
export const uploadUserAvatar = asyncHandler(async (req, res) => {
  const user = req.user;
  
  if (!req.file) {
    throw new HttpError(400, "No image file provided");
  }

  // Delete old avatar if exists
  if (user.avatarUrl) {
    deleteAvatarFile(user.avatarUrl);
  }

  // Update user's avatar URL
  const avatarUrl = `/uploads/avatars/${req.file.filename}`;
  user.avatarUrl = avatarUrl;
  await user.save();

  res.json({ 
    message: "Avatar uploaded successfully", 
    avatarUrl,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      memberNo: user.memberNo,
      avatarUrl: user.avatarUrl,
    }
  });
});

/**
 * Delete current user's avatar (revert to initials)
 * DELETE /api/users/me/avatar
 */
export const deleteUserAvatar = asyncHandler(async (req, res) => {
  const user = req.user;

  if (user.avatarUrl) {
    deleteAvatarFile(user.avatarUrl);
    user.avatarUrl = null;
    await user.save();
  }

  res.json({ 
    message: "Avatar removed successfully",
    avatarUrl: null,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      memberNo: user.memberNo,
      avatarUrl: null,
    }
  });
});

/**
 * Admin uploads a member's avatar
 * PATCH /api/chamas/:chamaId/members/:userId/avatar
 * Only chairperson, treasurer, and secretary can perform this action
 */
export const uploadMemberAvatar = asyncHandler(async (req, res) => {
  const { chamaId, userId } = req.params;
  const isAdmin = ["chairperson", "treasurer", "secretary"].includes(req.chamaMember?.role);

  if (!isAdmin) {
    throw new HttpError(403, "Only chairperson, treasurer, or secretary can upload member avatars");
  }

  // Verify user is a member of this chama
  const chamaMember = await ChamaMember.findOne({
    chama: chamaId,
    user: userId,
  });

  if (!chamaMember) {
    throw new HttpError(404, "Member not found in this Chama");
  }

  if (!req.file) {
    throw new HttpError(400, "No image file provided");
  }

  // Find the actual user document
  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new HttpError(404, "User not found");
  }

  // Delete old avatar if exists
  if (targetUser.avatarUrl) {
    deleteAvatarFile(targetUser.avatarUrl);
  }

  // Update user's avatar URL
  const avatarUrl = `/uploads/avatars/${req.file.filename}`;
  targetUser.avatarUrl = avatarUrl;
  await targetUser.save();

  res.json({ 
    message: "Member avatar updated successfully", 
    avatarUrl,
    member: {
      id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      phone: targetUser.phone,
      role: targetUser.role,
      memberNo: targetUser.memberNo,
      avatarUrl: targetUser.avatarUrl,
    }
  });
});