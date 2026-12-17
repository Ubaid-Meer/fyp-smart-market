import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    workerUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workerProfile: { type: mongoose.Schema.Types.ObjectId, ref: "WorkerProfile", required: true },
    category: { type: String, required: true },

    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    durationHours: { type: Number, required: true, min: 1, max: 12 },

    address: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 500 },

    // Price is saved at booking time, so later rate changes don't affect it
    hourlyRate: { type: Number, required: true },
    estimatedTotal: { type: Number, required: true },

    status: {
      type: String,
      enum: ["pending", "accepted", "in_progress", "completed", "rejected", "cancelled"],
      default: "pending",
    },
    statusReason: { type: String, trim: true, maxlength: 200 },
    statusHistory: [
      {
        _id: false,
        status: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Speeds up the double-booking check
bookingSchema.index({ workerUser: 1, status: 1, startAt: 1 });

export default mongoose.model("Booking", bookingSchema);