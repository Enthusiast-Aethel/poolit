import mongoose from "mongoose";
import Contribution from "../models/Contribution.js";
import Fine from "../models/Fine.js";
import ContributionType from "../models/ContributionType.js";
import User from "../models/User.js";
import ChamaMember from "../models/ChamaMember.js";
import Repayment from "../models/Repayment.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { notifyLater } from "../services/notify.js";
import { getSavings } from "../utils/savings.js";

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const n = (v) => Math.round(v).toLocaleString("en-KE");

// Payment type mapping to contribution type codes
const PAYMENT_TYPES = {
  contribution: "monthly",
  loan_repayment: "loan",
  welfare: "welfare",
  fine_payment: "fine",
};

/**
 * Bulk record contributions for multiple members
 * POST /api/chamas/:chamaId/contributions/bulk
 */
export const bulkRecordContributions = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const { paymentDate, contributionType, month, year, rows } = req.body;

  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    throw new HttpError(400, "At least one contribution row is required");
  }

  const userId = req.user._id;
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();

    // Verify user is admin of this chama
    const chamaMember = await ChamaMember.findOne({
      chama: chamaId,
      user: userId,
      role: { $in: ["chairperson", "treasurer"] },
      status: "active",
    }).session(session);

    if (!chamaMember) {
      throw new HttpError(403, "You are not authorized to perform bulk operations for this Chama");
    }

    const typeCode = PAYMENT_TYPES[contributionType] || contributionType;
    const contribType = await ContributionType.findOne({ code: typeCode, isActive: true }).session(session);
    
    if (!contribType) {
      throw new HttpError(400, `Invalid or inactive contribution type: ${contributionType}`);
    }

    const parsedPaymentDate = new Date(paymentDate);
    if (isNaN(parsedPaymentDate.getTime())) {
      throw new HttpError(400, "Invalid payment date");
    }

    const parsedYear = year ? Number(year) : parsedPaymentDate.getFullYear();
    const parsedMonth = month ? Number(month) : parsedPaymentDate.getMonth() + 1;

    const errors = [];
    const createdContributions = [];

    // Validate each row and collect valid contributions
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const { memberId, amount, referenceCode, notes } = row;

      // Check required fields
      if (!memberId) {
        errors.push({ row: i + 1, message: "Member ID is required" });
        continue;
      }

      if (!(Number(amount) > 0)) {
        errors.push({ row: i + 1, message: "Valid amount is required" });
        continue;
      }

      // Verify member belongs to the same chama
      const memberChamaMember = await ChamaMember.findOne({
        chama: chamaId,
        user: memberId,
        status: "active",
      }).session(session);

      if (!memberChamaMember) {
        errors.push({ row: i + 1, message: "Member does not belong to this Chama or is not active" });
        continue;
      }

      const user = await User.findById(memberId).session(session);
      if (!user || !user.isActive) {
        errors.push({ row: i + 1, message: "Member not found or not active" });
        continue;
      }

      // Check for duplicate reference code
      const ref = referenceCode ? referenceCode.trim().toUpperCase() : undefined;
      if (ref) {
        const existing = await Contribution.findOne({ reference: ref }).session(session);
        if (existing) {
          errors.push({ row: i + 1, message: `Reference code ${referenceCode} has already been recorded` });
          continue;
        }
      }

      // Handle loan repayments - find active loan
      if (typeCode === "loan") {
        const Loan = (await import("../models/Loan.js")).default;
        const loan = await Loan.findOne({
          member: memberId,
          status: "active",
        }).session(session);

        if (!loan) {
          errors.push({ row: i + 1, message: "No active loan found for this member" });
          continue;
        }

        // Create repayment record
        const repayment = await Repayment.create([{
          loan: loan._id,
          member: memberId,
          amount: Number(amount),
          paidOn: parsedPaymentDate,
          reference: ref,
          recordedBy: userId,
        }], { session });

        createdContributions.push(repayment[0]);
      } else {
        // Create contribution record
        const contribution = await Contribution.create([{
          member: memberId,
          type: contribType._id,
          amount: Number(amount),
          year: parsedYear,
          month: contribType.frequency === "monthly" ? parsedMonth : undefined,
          paidOn: parsedPaymentDate,
          reference: ref,
          notes: notes,
          recordedBy: userId,
        }], { session });

        createdContributions.push(contribution[0]);
      }
    }

    // If there were validation errors and no contributions were created, abort
    if (errors.length > 0 && createdContributions.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({ recordedCount: 0, totalAmount: 0, errors });
    }

    await session.commitTransaction();

    // Calculate totals
    const totalAmount = createdContributions.reduce((sum, c) => sum + (c.amount || 0), 0);

    // Send notifications for successful recordings
    for (const contrib of createdContributions) {
      // Check if this is a repayment (no type field) or contribution
      const isRepayment = !contrib.type;
      
      if (isRepayment) {
        await notifyLater("repaymentReceived", contrib.member, {
          amount: n(contrib.amount),
          loanNo: "your loan",
          balance: n(0),
        });
      } else {
        notifyLater("contributionReceived", contrib.member, async () => ({
          amount: n(contrib.amount),
          type: contribType.name,
          period: contrib.month ? ` for ${MONTH[contrib.month - 1]} ${contrib.year}` : "",
          savings: n(await getSavings(contrib.member)),
        }));
      }
    }

    res.json({
      recordedCount: createdContributions.length,
      totalAmount,
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

// Fine reasons mapping for UI
export const FINE_REASONS = {
  late_contribution: "Late contribution",
  missed_meeting: "Missed meeting",
  late_repayment: "Late loan repayment",
  other: "Other",
};

/**
 * Bulk resolve fines (settle or waive multiple fines)
 * PATCH /api/chamas/:chamaId/fines/bulk-resolve
 */
export const bulkResolveFines = asyncHandler(async (req, res) => {
  const { chamaId } = req.params;
  const { action, fineIds, referenceCode, paymentMethod, waivedReason } = req.body;

  // Validate input
  if (!fineIds || !Array.isArray(fineIds) || fineIds.length === 0) {
    throw new HttpError(400, "At least one fine ID is required");
  }

  const userId = req.user._id;
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();

    // Verify user is admin of this chama
    const chamaMember = await ChamaMember.findOne({
      chama: chamaId,
      user: userId,
      role: { $in: ["chairperson", "treasurer"] },
      status: "active",
    }).session(session);

    if (!chamaMember) {
      throw new HttpError(403, "You are not authorized to perform bulk operations for this Chama");
    }

    // Validate action
    if (!['settle', 'waive'].includes(action)) {
      throw new HttpError(400, "Action must be 'settle' or 'waive'");
    }

    if (action === 'settle' && !referenceCode) {
      throw new HttpError(400, "Reference code is required when settling fines");
    }

    const now = new Date();
    const resolvedFines = [];
    const errors = [];

    // Process each fine
    for (let i = 0; i < fineIds.length; i++) {
      const fineId = fineIds[i];

      const fine = await Fine.findById(fineId).session(session);
      if (!fine) {
        errors.push({ index: i + 1, id: fineId, message: "Fine not found" });
        continue;
      }

      // Verify fine belongs to this chama (via member)
      const memberChamaMember = await ChamaMember.findOne({
        chama: chamaId,
        user: fine.member,
        status: "active",
      }).session(session);

      if (!memberChamaMember) {
        errors.push({ index: i + 1, id: fineId, message: "Fine does not belong to this Chama" });
        continue;
      }

      // Check if fine is already resolved
      if (fine.status !== "unpaid") {
        errors.push({ index: i + 1, id: fineId, message: `Fine is already ${fine.status}` });
        continue;
      }

      // Update fine
      fine.status = action === 'settle' ? 'paid' : 'waived';
      fine.paidOn = action === 'settle' ? now : undefined;
      fine.paymentMethod = paymentMethod;
      fine.paymentReference = action === 'settle' ? referenceCode : undefined;
      fine.resolvedBy = userId;
      fine.resolvedAt = now;
      
      if (action === 'waive') {
        fine.waivedReason = waivedReason;
        fine.note = fine.note 
          ? `${fine.note} | Waived: ${waivedReason}` 
          : `Waived: ${waivedReason}`;
      }
      
      if (referenceCode && action === 'settle') {
        fine.note = fine.note 
          ? `${fine.note} | Paid via ${paymentMethod || 'M-Pesa'} (${referenceCode})` 
          : `Paid via ${paymentMethod || 'M-Pesa'} (${referenceCode})`;
      }

      await fine.save({ session });
      resolvedFines.push(fine);

      // Notify member
      await notifyLater(action === 'settle' ? 'finePaid' : 'fineWaived', fine.member, {
        amount: Math.round(fine.amount).toLocaleString("en-KE"),
        reason: fine.reason,
      });
    }

    await session.commitTransaction();

    const settledCount = resolvedFines.filter(f => f.status === 'paid').length;
    const waivedCount = resolvedFines.filter(f => f.status === 'waived').length;

    res.json({
      settledCount,
      waivedCount,
      totalResolved: resolvedFines.length,
      totalAmount: resolvedFines.reduce((sum, f) => sum + f.amount, 0),
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});