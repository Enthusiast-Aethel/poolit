import crypto from "crypto";
import Chama from "../models/Chama.js";
import ChamaMember from "../models/ChamaMember.js";
import User from "../models/User.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";

/**
 * Get all chamas that the user belongs to (workspace switcher)
 */
export const listUserChamas = asyncHandler(async (req, res) => {
  const chamas = await ChamaMember.aggregate([
    { $match: { user: req.user._id, status: "active" } },
    {
      $lookup: {
        from: "chamas",
        localField: "chama",
        foreignField: "_id",
        as: "chama",
      },
    },
    { $unwind: "$chama" },
    {
      $project: {
        chama: "$chama",
        role: 1,
        status: 1,
        joinedAt: 1,
      },
    },
    { $sort: { joinedAt: 1 } },
  ]);

  res.json(chamas);
});

/**
 * Create a new Chama (user becomes chairperson)
 */
export const createChama = asyncHandler(async (req, res) => {
  const { name, description, contributionAmount, contributionFrequency, currency } = req.body;

  if (!name?.trim()) {
    throw new HttpError(400, "Chama name is required");
  }

  const chama = await Chama.create({
    name: name.trim(),
    description: description?.trim() || "",
    contributionAmount: contributionAmount || 0,
    contributionFrequency: contributionFrequency || "monthly",
    currency: currency || "KES",
    createdBy: req.user._id,
  });

  // Automatically assign creator as chairperson
  const chamaMember = await ChamaMember.create({
    chama: chama._id,
    user: req.user._id,
    role: "chairperson",
    status: "active",
    joinedAt: new Date(),
  });

  res.status(201).json({
    chama,
    member: {
      role: chamaMember.role,
      status: chamaMember.status,
      joinedAt: chamaMember.joinedAt,
    },
  });
});

/**
 * Get Chama details
 */
export const getChama = asyncHandler(async (req, res) => {
  const chama = await Chama.findById(req.params.chamaId);
  if (!chama) {
    throw new HttpError(404, "Chama not found");
  }
  res.json(chama);
});

/**
 * Update Chama settings
 */
export const updateChama = asyncHandler(async (req, res) => {
  const chama = await Chama.findById(req.params.chamaId);
  if (!chama) {
    throw new HttpError(404, "Chama not found");
  }

  const { name, description, contributionAmount, contributionFrequency, currency } = req.body;
  
  if (name !== undefined) chama.name = name.trim();
  if (description !== undefined) chama.description = description?.trim() || "";
  if (contributionAmount !== undefined) chama.contributionAmount = contributionAmount;
  if (contributionFrequency !== undefined) chama.contributionFrequency = contributionFrequency;
  if (currency !== undefined) chama.currency = currency;

  await chama.save();
  res.json(chama);
});