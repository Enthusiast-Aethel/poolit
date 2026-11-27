import mongoose from "mongoose";

const mpesaTransactionSchema = new mongoose.Schema(
  {
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    phone: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    category: { type: String, default: "monthly" }, // contributionType.code | "loan" | "fine"
    contributionType: { type: mongoose.Schema.Types.ObjectId, ref: "ContributionType" },
    month: { type: Number, min: 1, max: 12 },
    year: { type: Number },
    loan: { type: mongoose.Schema.Types.ObjectId, ref: "Loan" },
    fine: { type: mongoose.Schema.Types.ObjectId, ref: "Fine" },

    channel: { type: String, enum: ["stk", "c2b"], required: true },
    merchantRequestID: { type: String, index: true },
    checkoutRequestID: { type: String, unique: true, sparse: true },
    mpesaReceiptNumber: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    accountReference: { type: String, trim: true },
    transactionDate: Date,

    status: {
      type: String,
      enum: ["pending", "completed", "failed", "unmatched"],
      default: "pending",
    },
    resultDesc: String,
    rawPayload: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

export default mongoose.model("MpesaTransaction", mpesaTransactionSchema);