import mongoose from "mongoose";
import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import WorkerProfile from "../models/WorkerProfile.js";

// "Ali Khan" -> "Ali K."
const publicName = (name = "") => {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.length ? rest[rest.length - 1][0] : "";
  return last ? `${first} ${last.toUpperCase()}.` : first || "Client";
};

// Recalculate a worker's average from all of their reviews
// const updateWorkerRating = async (workerProfileId) => {
export const updateWorkerRating = async (workerProfileId) => {

  const [stats] = await Review.aggregate([
    { $match: { workerProfile: workerProfileId } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  await WorkerProfile.findByIdAndUpdate(workerProfileId, {
    ratingAverage: stats ? Math.round(stats.avg * 10) / 10 : 0,
    ratingCount: stats ? stats.count : 0,
  });
};

// POST /api/reviews  (client)
export const createReview = async (req, res) => {
  try {
    const bookingId = String(req.body.bookingId ?? "");
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment ?? "").trim();

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({ message: "Invalid booking" });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be a whole number from 1 to 5" });
    }
    if (comment.length > 500) {
      return res.status(400).json({ message: "Comment can be at most 500 characters" });
    }

    const booking = await Booking.findById(bookingId);

    // Same "not found" for strangers, so booking ids can't be probed
    if (!booking || !booking.client.equals(req.user._id)) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "completed") {
      return res.status(400).json({ message: "You can only review a completed booking" });
    }

    let review;
    try {
      review = await Review.create({
        booking: booking._id,
        client: req.user._id,
        workerUser: booking.workerUser,
        workerProfile: booking.workerProfile,
        rating,
        comment: comment || undefined,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: "You have already reviewed this booking" });
      }
      throw err;
    }

    await updateWorkerRating(booking.workerProfile);

    res.status(201).json({ review });
  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors).map((e) => e.message).join(", ");
      return res.status(400).json({ message });
    }
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/workers/:id/reviews  (public)
export const getWorkerReviews = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid worker id" });
    }

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 5, 1), 20);
    const filter = { workerProfile: req.params.id };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("client", "name"),
      Review.countDocuments(filter),
    ]);

    res.json({
      reviews: reviews.map((r) => ({
        _id: r._id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        clientName: publicName(r.client?.name),
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};