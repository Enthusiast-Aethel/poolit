import mongoose from "mongoose";

const chamaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    registrationNumber: { type: String, trim: true, sparse: true, unique: true }, // unique registration number
    contributionAmount: { type: Number, default: 0, min: 0 },
    contributionFrequency: { 
      type: String, 
      enum: ["weekly", "monthly"], 
      default: "monthly" 
    },
    lateFineAmount: { type: Number, default: 0, min: 0 }, // fine for late contribution
    absentFineAmount: { type: Number, default: 0, min: 0 }, // fine for missing meeting
    currency: { type: String, default: "KES", trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isActive: { type: Boolean, default: true },
    chairperson: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // direct reference to chairperson
    bannerUrl: { type: String, default: null }, // URL/path to Chama's custom banner image
  },
  { timestamps: true }
);

export default mongoose.model("Chama", chamaSchema);