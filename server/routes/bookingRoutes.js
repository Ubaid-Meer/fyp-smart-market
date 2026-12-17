import express from "express";
import {
  createBooking,
  getMyBookings,
  updateBookingStatus,
} from "../controllers/bookingController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("client"), createBooking);
router.get("/mine", protect, authorize("client", "worker"), getMyBookings);
router.patch("/:id/status", protect, authorize("client", "worker"), updateBookingStatus);

export default router;