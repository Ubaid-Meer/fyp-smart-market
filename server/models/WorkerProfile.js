import mongoose from "mongoose";
import { WORKER_CATEGORIES } from "../utils/constants.js";

const workerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one profile per worker
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: { values: WORKER_CATEGORIES, message: "Invalid category" },
    },
    skills: {
      type: [String],
      default: [],
      validate: [(v) => v.length <= 10, "Maximum 10 skills allowed"],
    },
    bio: { type: String, trim: true, maxlength: [500, "Bio max 500 characters"] },
    hourlyRate: {
      type: Number,
      required: [true, "Hourly rate is required"],
      min: [0, "Rate cannot be negative"],
    },
    experienceYears: { type: Number, default: 0, min: 0, max: 60 },
    city: { type: String, trim: true, default: "Peshawar" },
    area: { type: String, trim: true },
    isAvailable: { type: Boolean, default: true },

    // Verification (only admins will be able to change the status, later)
    cnic: {
      type: String,
      match: [/^\d{5}-\d{7}-\d$/, "CNIC format must be 12345-1234567-1"],
      select: false, // hidden from public queries
    },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
    },
        verificationNote: { type: String, trim: true, maxlength: 200 },

    // Filled by the reviews module later
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("WorkerProfile", workerProfileSchema);