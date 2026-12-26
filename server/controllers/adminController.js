import mongoose from "mongoose";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import { updateWorkerRating } from "./reviewController.js";

const ROLES = ["client", "worker", "admin"];
const BOOKING_STATUSES = ["pending", "accepted", "in_progress", "completed", "rejected", "cancelled"];
const VERIFICATION_STATUSES = ["unverified", "pending", "verified", "rejected"];

// Only accept plain strings from the query (blocks NoSQL injection)
const str = (v) => (typeof v === "string" ? v.trim() : "");
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getPaging = (req, defaultLimit = 10) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || defaultLimit, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};

const countBy = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
const withDefaults = (keys, counts) =>
  Object.fromEntries(keys.map((k) => [k, counts[k] || 0]));

// GET /api/admin/stats
export const getStats = async (req, res) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const groupCount = (field) => [{ $group: { _id: field, count: { $sum: 1 } } }];

    const [roles, inactive, newThisWeek, verification, bookings, completed, reviews] =
      await Promise.all([
        User.aggregate(groupCount("$role")),
        User.countDocuments({ isActive: false }),
        User.countDocuments({ createdAt: { $gte: weekAgo } }),
        WorkerProfile.aggregate(groupCount("$verificationStatus")),
        Booking.aggregate(groupCount("$status")),
        Booking.aggregate([
          { $match: { status: "completed" } },
          { $group: { _id: null, total: { $sum: "$estimatedTotal" } } },
        ]),
        Review.aggregate([
          { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
        ]),
      ]);

    const roleCounts = countBy(roles);
    const bookingCounts = withDefaults(BOOKING_STATUSES, countBy(bookings));

    res.json({
      users: {
        clients: roleCounts.client || 0,
        workers: roleCounts.worker || 0,
        admins: roleCounts.admin || 0,
        inactive,
        newThisWeek,
      },
      workerVerification: withDefaults(VERIFICATION_STATUSES, countBy(verification)),
      bookings: bookingCounts,
      totalBookings: Object.values(bookingCounts).reduce((a, b) => a + b, 0),
      completedValue: completed[0]?.total || 0,
      reviews: {
        count: reviews[0]?.count || 0,
        average: reviews[0] ? Math.round(reviews[0].avg * 10) / 10 : 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/verifications?status=pending
export const getVerifications = async (req, res) => {
  try {
    const requested = str(req.query.status);
    const status = ["pending", "verified", "rejected"].includes(requested) ? requested : "pending";
    const { page, limit, skip } = getPaging(req);
    const filter = { verificationStatus: status };

    const [profiles, total] = await Promise.all([
      WorkerProfile.find(filter)
        .select("+cnic")
        .sort({ updatedAt: status === "pending" ? 1 : -1 }) // oldest requests first
        .skip(skip)
        .limit(limit)
        .populate("user", "name email phone isActive"),
      WorkerProfile.countDocuments(filter),
    ]);

    res.json({ profiles, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/admin/workers/:id/verification   body: { status, reason }
export const reviewVerification = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid worker id" });
    }

    const status = str(req.body.status);
    const reason = str(req.body.reason).slice(0, 200);

    if (!["verified", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be verified or rejected" });
    }
    if (status === "rejected" && reason.length < 3) {
      return res.status(400).json({ message: "Please give a reason (at least 3 characters)" });
    }

    const profile = await WorkerProfile.findById(req.params.id).select("+cnic");
    if (!profile) {
      return res.status(404).json({ message: "Worker not found" });
    }
    if (!profile.cnic) {
      return res.status(400).json({ message: "This worker has not submitted a CNIC yet" });
    }

    profile.verificationStatus = status;
    profile.verificationNote = status === "rejected" ? reason : undefined;
    await profile.save();

    await profile.populate("user", "name email phone isActive");
    res.json({ profile });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/users?q=&role=&active=&page=
export const getUsers = async (req, res) => {
  try {
    const q = str(req.query.q);
    const role = str(req.query.role);
    const active = str(req.query.active);
    const { page, limit, skip } = getPaging(req);

    const filter = {};
    if (ROLES.includes(role)) filter.role = role;
    if (active === "true") filter.isActive = true;
    if (active === "false") filter.isActive = false;
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/admin/users/:id/active   body: { isActive: true|false }
export const setUserActive = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    if (typeof req.body.isActive !== "boolean") {
      return res.status(400).json({ message: "isActive must be true or false" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role === "admin") {
      return res.status(400).json({ message: "Admin accounts cannot be deactivated here" });
    }

    user.isActive = req.body.isActive;
    await user.save();

    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/bookings?status=&page=
export const getAllBookings = async (req, res) => {
  try {
    const status = str(req.query.status);
    const { page, limit, skip } = getPaging(req);

    const filter = {};
    if (BOOKING_STATUSES.includes(status)) filter.status = status;

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("client", "name phone")
        .populate("workerUser", "name phone"),
      Booking.countDocuments(filter),
    ]);

    res.json({ bookings, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/reviews?rating=&page=
export const getAllReviews = async (req, res) => {
  try {
    const rating = parseInt(req.query.rating);
    const { page, limit, skip } = getPaging(req);

    const filter = {};
    if (rating >= 1 && rating <= 5) filter.rating = rating;

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("client", "name")
        .populate("workerUser", "name"),
      Review.countDocuments(filter),
    ]);

    res.json({ reviews, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/admin/reviews/:id
export const deleteReview = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid review id" });
    }

    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    await updateWorkerRating(review.workerProfile);
    res.json({ message: "Review deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};