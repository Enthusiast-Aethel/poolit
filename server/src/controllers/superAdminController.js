import crypto from "crypto";
import Chama from "../models/Chama.js";
import ChamaMember from "../models/ChamaMember.js";
import User from "../models/User.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { normalizePhone } from "../utils/phone.js";

/**
 * GET /api/super-admin/chamas
 * List all registered Chamas on the platform
 */
export const listAllChamas = asyncHandler(async (req, res) => {
  const chamas = await Chama.aggregate([
    {
      $lookup: {
        from: "chama_members",
        localField: "_id",
        foreignField: "chama",
        as: "members",
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "chairperson",
        foreignField: "_id",
        as: "chairpersonUser",
      },
    },
    {
      $project: {
        name: 1,
        registrationNumber: 1,
        contributionAmount: 1,
        contributionFrequency: 1,
        lateFineAmount: 1,
        absentFineAmount: 1,
        isActive: 1,
        createdAt: 1,
        updatedAt: 1,
        memberCount: { $sum: { $map: { input: "$members", as: "m", in: 1 } } },
        chairperson: { $arrayElemAt: ["$chairpersonUser.name", 0] },
        chairpersonPhone: { $arrayElemAt: ["$chairpersonUser.phone", 0] },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);

  res.json(chamas);
});

/**
 * POST /api/super-admin/chamas
 * Register a new Chama and assign its initial Chairperson
 */
export const registerChama = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    registrationNumber,
    contributionAmount,
    contributionFrequency,
    lateFineAmount,
    absentFineAmount,
    chairpersonName,
    chairpersonPhone,
    temporaryPassword,
  } = req.body;

  // Validate Chama details
  if (!name?.trim()) {
    throw new HttpError(400, "Chama name is required");
  }

  // Check for duplicate registration number
  if (registrationNumber) {
    const existingChama = await Chama.findOne({ registrationNumber: registrationNumber.trim() });
    if (existingChama) {
      throw new HttpError(400, "Registration number already in use");
    }
  }

  // Normalize and validate phone number
  const normalizedPhone = normalizePhone(chairpersonPhone);
  if (!normalizedPhone) {
    throw new HttpError(400, "Enter a valid Kenyan phone number for the chairperson");
  }

  // Find or create the chairperson user
  let chairpersonUser = await User.findOne({ phone: normalizedPhone });
  
  if (chairpersonUser) {
    // Link existing user as chairperson
    chairpersonUser.name = chairpersonName?.trim() || chairpersonUser.name;
    await chairpersonUser.save();
  } else {
    // Create new user for chairperson with temporary password
    const tempPassword = temporaryPassword || crypto.randomBytes(6).toString("base64url");
    chairpersonUser = await User.create({
      name: chairpersonName?.trim() || "Chairperson",
      phone: normalizedPhone,
      password: tempPassword,
      mustChangePassword: true,
    });
  }

  // Create the new Chama
  const chama = await Chama.create({
    name: name.trim(),
    description: description?.trim() || "",
    registrationNumber: registrationNumber?.trim() || undefined,
    contributionAmount: contributionAmount || 0,
    contributionFrequency: contributionFrequency || "monthly",
    lateFineAmount: lateFineAmount || 0,
    absentFineAmount: absentFineAmount || 0,
    createdBy: req.user._id,
    chairperson: chairpersonUser._id,
  });

  // Create the ChamaMember record for the chairperson
  const chamaMember = await ChamaMember.create({
    chama: chama._id,
    user: chairpersonUser._id,
    role: "chairperson",
    status: "active",
    joinedAt: new Date(),
  });

  res.status(201).json({
    chama: {
      id: chama._id,
      name: chama.name,
      registrationNumber: chama.registrationNumber,
      contributionAmount: chama.contributionAmount,
      contributionFrequency: chama.contributionFrequency,
      lateFineAmount: chama.lateFineAmount,
      absentFineAmount: chama.absentFineAmount,
      isActive: chama.isActive,
      createdAt: chama.createdAt,
    },
    chairperson: {
      id: chairpersonUser._id,
      name: chairpersonUser.name,
      phone: chairpersonUser.phone,
      mustChangePassword: chairpersonUser.mustChangePassword,
      ...(temporaryPassword && { temporaryPassword }),
    },
    member: {
      role: "chairperson",
      status: "active",
      joinedAt: chamaMember.joinedAt,
    },
  });
});

/**
 * PATCH /api/super-admin/chamas/:chamaId/status
 * Activate or suspend a Chama
 */
export const updateChamaStatus = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    throw new HttpError(400, "isActive must be true or false");
  }

  const chama = await Chama.findById(chamaId);
  if (!chama) {
    throw new HttpError(404, "Chama not found");
  }

  chama.isActive = isActive;
  await chama.save();

  // If suspending, also suspend all active members
  if (!isActive) {
    await ChamaMember.updateMany(
      { chama: chamaId, status: "active" },
      { status: "suspended" }
    );
  } else {
    // If reactivating, reactivate members
    await ChamaMember.updateMany(
      { chama: chamaId, status: "suspended" },
      { status: "active" }
    );
  }

  res.json({
    id: chama._id,
    name: chama.name,
    isActive: chama.isActive,
  });
});