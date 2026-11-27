import Fine from "../models/Fine.js";
import ChamaMember from "../models/ChamaMember.js";
import Settings from "../models/Settings.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { calcFine } from "../utils/rules.js";
import { nextNo } from "../utils/nextNo.js";
import { notifyLater } from "../services/notify.js";

const REASON = {
  late_contribution: "late contribution",
  missed_meeting: "missed meeting",
  late_repayment: "late loan repayment",
  other: "other",
};

const RULE_KEY = {
  late_contribution: "lateContribution",
  missed_meeting: "missedMeeting",
  late_repayment: "lateRepayment",
};

async function queryFines({ status, member, chamaId }) {
  const filter = {};
  if (status) filter.status = status;

  if (chamaId) {
    const chamaMemberIds = await ChamaMember.find({
      chama: chamaId,
      status: "active",
    }).distinct("user");

    if (member) {
      const isInChama = chamaMemberIds.some(
        (id) => id.toString() === member.toString()
      );
      filter.member = isInChama ? member : null;
    } else {
      filter.member = { $in: chamaMemberIds };
    }
  } else if (member) {
    filter.member = member;
  }

  return Fine.find(filter).populate("member", "name memberNo").sort("-dateIssued");
}

// If "amount" is omitted we calculate it from the chairperson's fine rules
export const issueFine = asyncHandler(async (req, res) => {
  const { member, reason, baseAmount, dueDate, note, dateIssued } = req.body;

  let final = Number(req.body.amount) || 0;
  if (!final) {
    const key = RULE_KEY[reason];
    if (!key) throw new HttpError(400, "Amount is required for this reason");
    const rule = (await Settings.get()).fines[key];
    if (rule.mode === "percentage" && !Number(baseAmount))
      throw new HttpError(400, "Enter the overdue amount the percentage applies to");
    final = calcFine({ rule, baseAmount: Number(baseAmount) || 0, dueDate });
    if (final <= 0) throw new HttpError(400, "Still inside the grace period, or no fine is set in Settings");
  }

  const fine = await Fine.create({
    member,
    reason,
    amount: final,
    note,
    dateIssued,
    fineNo: await nextNo(Fine, "FN"),
    issuedBy: req.user._id,
  });
  notifyLater("fineIssued", member, {
    amount: Math.round(final).toLocaleString("en-KE"),
    reason: REASON[reason] || "other",
  });
  res.status(201).json(fine);
});

export const listFines = asyncHandler(async (req, res) => {
  const { status, member, chamaId } = req.query;
  res.json(await queryFines({ status, member, chamaId }));
});

export const listChamaFines = asyncHandler(async (req, res) => {
  const { status, member } = req.query;
  const chamaId = req.params.chamaId || req.params.id;
  if (!chamaId) throw new HttpError(400, "chamaId is required");
  res.json(await queryFines({ status, member, chamaId }));
});

export const updateFine = asyncHandler(async (req, res) => {
  const { status, note } = req.body; // paid | waived | unpaid
  const fine = await Fine.findById(req.params.id);
  if (!fine) throw new HttpError(404, "Fine not found");
  if (status) {
    fine.status = status;
    fine.paidOn = status === "paid" ? new Date() : undefined;
  }
  if (note !== undefined) fine.note = note;
  await fine.save();
  res.json(fine);
});