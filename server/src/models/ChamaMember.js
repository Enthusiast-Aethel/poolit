import mongoose from "mongoose";

const chamaMemberSchema = new mongoose.Schema(
  {
    chama: { type: mongoose.Schema.Types.ObjectId, ref: "Chama", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: {
      type: String,
      enum: ["chairperson", "treasurer", "secretary", "member", "supervisory", "vice_chairperson"],
      default: "member",
    },
    status: {
      type: String,
      enum: ["active", "invited", "suspended"],
      default: "active",
    },
    joinedAt: { type: Date },
  },
  { timestamps: true }
);

// Ensure a user can only be active member once per chama
chamaMemberSchema.index({ chama: 1, user: 1 }, { unique: true });

export default mongoose.model("ChamaMember", chamaMemberSchema);