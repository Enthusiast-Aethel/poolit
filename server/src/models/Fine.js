import mongoose from "mongoose";

const fineSchema = new mongoose.Schema(
  {
    fineNo: { type: String, unique: true, sparse: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: {
      type: String,
      enum: ["late_contribution", "missed_meeting", "late_repayment", "other"],
      required: true,
    },
    amount: { type: Number, required: true, min: 1 },
    dateIssued: { type: Date, default: Date.now },
    status: { type: String, enum: ["unpaid", "paid", "waived"], default: "unpaid" },
    paidOn: Date,
    note: String,
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Audit trail for bulk resolution
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolvedAt: Date,
    resolutionMethod: { type: String, enum: ["payment", "waiver"] },
    paymentReference: String,
    paymentMethod: String,
    waivedReason: String,
  },
  { timestamps: true }
);

// Index for tenant-scoped queries by member's chama
fineSchema.index({ member: 1, status: 1 });

export default mongoose.model("Fine", fineSchema);
