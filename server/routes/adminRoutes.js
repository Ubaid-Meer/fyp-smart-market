import express from "express";
import {
  getStats,
  getVerifications,
  reviewVerification,
  getUsers,
  setUserActive,
  getAllBookings,
  getAllReviews,
  deleteReview,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every admin route requires a logged-in admin
router.use(protect, authorize("admin"));

router.get("/stats", getStats);

router.get("/verifications", getVerifications);
router.patch("/workers/:id/verification", reviewVerification);

router.get("/users", getUsers);
router.patch("/users/:id/active", setUserActive);

router.get("/bookings", getAllBookings);

router.get("/reviews", getAllReviews);
router.delete("/reviews/:id", deleteReview);

export default router;