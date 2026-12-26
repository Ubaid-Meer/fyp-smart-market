import mongoose from "mongoose";
import WorkerProfile from "../models/WorkerProfile.js";
import { WORKER_CATEGORIES } from "../utils/constants.js";

// Fields a worker is allowed to edit (verificationStatus is NOT here on purpose)
const EDITABLE_FIELDS = [
  "category",
  "skills",
  "bio",
  "hourlyRate",
  "experienceYears",
  "city",
  "area",
  "isAvailable",
];

// GET /api/workers/categories  (public)
export const getCategories = (req, res) => {
  res.json({ categories: WORKER_CATEGORIES });
};

// GET /api/workers/me/profile  (worker)
export const getMyProfile = async (req, res) => {
  try {
    const profile = await WorkerProfile.findOne({ user: req.user._id }).select("+cnic");
    res.json({ profile }); // profile is null if not created yet
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/workers/me/profile  (worker) - creates or updates
export const saveMyProfile = async (req, res) => {
  try {
    let profile = await WorkerProfile.findOne({ user: req.user._id }).select("+cnic");
    if (!profile) profile = new WorkerProfile({ user: req.user._id });

    EDITABLE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) profile[field] = req.body[field];
    });

        // A new or changed CNIC (or a resubmit after rejection) goes to "pending"
    const cnic = typeof req.body.cnic === "string" ? req.body.cnic.trim() : "";
    if (cnic && (cnic !== profile.cnic || profile.verificationStatus === "rejected")) {
      profile.cnic = cnic;
      profile.verificationStatus = "pending";
      profile.verificationNote = undefined;
    }

    await profile.save();
    res.json({ profile });
  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors).map((e) => e.message).join(", ");
      return res.status(400).json({ message });
    }
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Only accept plain strings from the query (blocks NoSQL injection like ?city[$ne]=x)
const str = (v) => (typeof v === "string" ? v.trim() : "");

const SORT_OPTIONS = {
  rating: { ratingAverage: -1, ratingCount: -1, _id: 1 },
  price_low: { hourlyRate: 1, _id: 1 },
  price_high: { hourlyRate: -1, _id: 1 },
  experience: { experienceYears: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

// GET /api/workers  (public)
export const getWorkers = async (req, res) => {
  try {
    const q = str(req.query.q);
    const category = str(req.query.category);
    const city = str(req.query.city);
    const area = str(req.query.area);
    const minRate = Number(req.query.minRate);
    const maxRate = Number(req.query.maxRate);
    const minRating = Number(req.query.minRating);

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 9, 1), 50);
    const sort = SORT_OPTIONS[str(req.query.sort)] || SORT_OPTIONS.rating;

    const match = {};

    // Verified filter (rejected workers never appear)
    match.verificationStatus =
      req.query.verified === "true" ? "verified" : { $ne: "rejected" };

    if (category) match.category = category;
    if (city) match.city = new RegExp(`^${escapeRegex(city)}$`, "i");
    if (area) match.area = new RegExp(escapeRegex(area), "i");
    if (req.query.available === "true") match.isAvailable = true;

    if (Number.isFinite(minRate) || Number.isFinite(maxRate)) {
      match.hourlyRate = {};
      if (Number.isFinite(minRate) && req.query.minRate !== "") match.hourlyRate.$gte = minRate;
      if (Number.isFinite(maxRate) && req.query.maxRate !== "") match.hourlyRate.$lte = maxRate;
      if (Object.keys(match.hourlyRate).length === 0) delete match.hourlyRate;
    }

    if (Number.isFinite(minRating) && req.query.minRating !== "") {
      match.ratingAverage = { $gte: minRating };
    }

    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      match.$or = [{ skills: rx }, { bio: rx }, { category: rx }];
    }

    const [result] = await WorkerProfile.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "users",
          localField: "user",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: { "user.isActive": true } }, // hide deactivated accounts
      // aggregate() ignores select:false, so remove private data manually
      { $set: { user: { _id: "$user._id", name: "$user.name" } } },
      { $unset: ["cnic", "verificationNote"] },
       { $sort: sort },
      {
        $facet: {
          workers: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          total: [{ $count: "count" }],
        },
      },
    ]);

    const total = result.total[0]?.count || 0;

    res.json({
      workers: result.workers,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
// GET /api/workers/:id  (public)
// GET /api/workers/:id  (public)
export const getWorkerById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid worker id" });
    }

    const profile = await WorkerProfile.findById(req.params.id)
      .select("-verificationNote")
      .populate("user", "name isActive");

    // Rejected workers and deactivated accounts are hidden from the public
    if (!profile || !profile.user?.isActive || profile.verificationStatus === "rejected") {
      return res.status(404).json({ message: "Worker not found" });
    }

    const data = profile.toObject();
    data.user = { _id: data.user._id, name: data.user.name };

    res.json({ profile: data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};