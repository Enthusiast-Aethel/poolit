import crypto from "crypto";
import Chama from "../models/Chama.js";
import ChamaMember from "../models/ChamaMember.js";
import User from "../models/User.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { normalizePhone } from "../utils/phone.js";

/**
 * Invite a member to a Chama
 * Only chairperson, treasurer, and secretary can invite
 */
export const inviteMember = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const { name, phone, email, role = "member" } = req.body;

  if (!name?.trim()) {
    throw new HttpError(400, "Name is required");
  }

  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    throw new HttpError(400, "Enter a valid Kenyan phone number");
  }

  // Check if user is trying to invite themselves or already a member
  const existingMember = await ChamaMember.findOne({
    chama: chamaId,
    user: { $in: [req.user._id] },
  });
  if (existingMember) {
    throw new HttpError(400, "You are already a member of this Chama");
  }

  // Check if phone already belongs to this chama member
  const existingChamaMember = await ChamaMember.findOne({
    chama: chamaId,
    status: "active",
  }).populate("user");
  
  let user;
  let tempPassword;

  // Find or create user
  const existingUser = await User.findOne({ phone: normalizedPhone });
  
  if (existingUser) {
    user = existingUser;
    // Check if already active member
    if (existingChamaMember?.user._id.toString() === user._id.toString()) {
      throw new HttpError(400, "This user is already an active member");
    }
  } else {
    // Create new user with temporary password
    tempPassword = crypto.randomBytes(6).toString("base64url");
    user = await User.create({
      name: name.trim(),
      phone: normalizedPhone,
      email: email?.trim() || undefined,
      password: tempPassword,
      mustChangePassword: true,
    });
  }

  // Create the chama member record
  const chamaMember = await ChamaMember.create({
    chama: chamaId,
    user: user._id,
    role,
    status: email ? "active" : "invited", // If no email, they need to accept invitation
    joinedAt: email ? new Date() : undefined,
  });

  res.status(201).json({
    member: {
      id: user._id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: chamaMember.role,
      status: chamaMember.status,
      ...(tempPassword && { temporaryPassword: tempPassword }),
    },
  });
});

/**
 * Accept invitation to a Chama
 */
export const acceptInvitation = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const userId = req.user._id;

  const chamaMember = await ChamaMember.findOne({
    chama: chamaId,
    user: userId,
    status: "invited",
  });

  if (!chamaMember) {
    throw new HttpError(400, "No pending invitation found");
  }

  chamaMember.status = "active";
  if (!chamaMember.joinedAt) {
    chamaMember.joinedAt = new Date();
  }
  chamaMember.mustChangePassword = true;
  
  await chamaMember.save();

  res.json({
    message: "Invitation accepted successfully",
    member: {
      chama: chamaMember.chama,
      role: chamaMember.role,
      status: chamaMember.status,
      joinedAt: chamaMember.joinedAt,
    },
  });
});

/**
 * Leave a Chama
 */
export const leaveChama = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const userId = req.user._id;

  const chamaMember = await ChamaMember.findOne({
    chama: chamaId,
    user: userId,
    role: { $ne: "chairperson" }, // Chairperson cannot leave, must transfer ownership
  });

  if (!chamaMember) {
    throw new HttpError(403, "You cannot leave this Chama");
  }

  await chamaMember.remove();
  res.json({ message: "You have left the Chama" });
});

/**
 * List members of a Chama (with optional filtering)
 */
export const listChamaMembers = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const { status } = req.query;

  const filter = { chama: chamaId };
  if (status) {
    filter.status = status;
  }

  const members = await ChamaMember.find(filter)
    .populate("user", "name email phone memberNo role isActive joinDate avatarUrl")
    .sort("user.name");

  res.json(members);
});