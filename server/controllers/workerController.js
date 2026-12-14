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

    // A new or changed CNIC goes back to "pending" for admin review
    const cnic = typeof req.body.cnic === "string" ? req.body.cnic.trim() : "";
    if (cnic && cnic !== profile.cnic) {
      profile.cnic = cnic;
      profile.verificationStatus = "pending";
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

// GET /api/workers/:id  (public)
export const getWorkerById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid worker id" });
    }

    const profile = await WorkerProfile.findById(req.params.id).populate("user", "name");
    if (!profile) {
      return res.status(404).json({ message: "Worker not found" });
    }

    res.json({ profile });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};