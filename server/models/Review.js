import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true, // one review per booking
    },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workerUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workerProfile: { type: mongoose.Schema.Types.ObjectId, ref: "WorkerProfile", required: true },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be between 1 and 5"],
      max: [5, "Rating must be between 1 and 5"],
      validate: { validator: Number.isInteger, message: "Rating must be a whole number" },
    },
    comment: { type: String, trim: true, maxlength: [500, "Comment max 500 characters"] },
  },
  { timestamps: true }
);

reviewSchema.index({ workerProfile: 1, createdAt: -1 });

export default mongoose.model("Review", reviewSchema);