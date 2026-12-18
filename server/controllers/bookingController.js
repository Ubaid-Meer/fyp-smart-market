import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import WorkerProfile from "../models/WorkerProfile.js";
import Review from "../models/Review.js";

const PKT_OFFSET = "+05:00"; // Pakistan has no daylight saving time
const BLOCKING = ["accepted", "in_progress"]; // statuses that occupy a worker's time
const HOUR = 60 * 60 * 1000;

const POPULATE = [
  { path: "client", select: "name phone" },
  { path: "workerUser", select: "name phone" },
];
const PHONE_VISIBLE = ["accepted", "in_progress", "completed"];

// Who may move a booking from one status to which others
const TRANSITIONS = {
  worker: {
    pending: ["accepted", "rejected"],
    accepted: ["in_progress", "cancelled"],
    in_progress: ["completed"],
  },
  client: {
    pending: ["cancelled"],
    accepted: ["cancelled"],
  },
};

// Hide phone numbers until the booking is accepted
const shape = (doc) => {
  const b = doc.toObject();
  if (!PHONE_VISIBLE.includes(b.status)) {
    delete b.client?.phone;
    delete b.workerUser?.phone;
  }
  return b;
};

// Turns "2026-12-20" + "14:30" into a real Date in Pakistan time (or null if invalid)
const parseStart = (date, time) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;

  const [y, m, d] = date.split("-").map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null; // e.g. 31 February
  }

  return new Date(`${date}T${time}:00${PKT_OFFSET}`);
};

// POST /api/bookings  (client)
export const createBooking = async (req, res) => {
  try {
    const workerId = String(req.body.workerId ?? "");
    const date = String(req.body.date ?? "");
    const time = String(req.body.time ?? "");
    const duration = Number(req.body.durationHours);
    const address = String(req.body.address ?? "").trim();
    const description = String(req.body.description ?? "").trim();

    if (!mongoose.isValidObjectId(workerId)) {
      return res.status(400).json({ message: "Invalid worker" });
    }
    if (address.length < 5 || description.length < 10) {
      return res.status(400).json({
        message: "Please enter a full address and a job description (at least 10 characters)",
      });
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 12) {
      return res.status(400).json({ message: "Duration must be between 1 and 12 hours" });
    }

    const startAt = parseStart(date, time);
    if (!startAt) {
      return res.status(400).json({ message: "Invalid date or time" });
    }

    const now = Date.now();
    if (startAt.getTime() < now + HOUR) {
      return res.status(400).json({ message: "Bookings must be made at least 1 hour in advance" });
    }
    if (startAt.getTime() > now + 90 * 24 * HOUR) {
      return res.status(400).json({ message: "Bookings can be made up to 90 days ahead" });
    }
    const endAt = new Date(startAt.getTime() + duration * HOUR);

    const profile = await WorkerProfile.findById(workerId).populate("user", "isActive");
    if (!profile || !profile.user?.isActive || profile.verificationStatus === "rejected") {
      return res.status(404).json({ message: "Worker not found" });
    }
    if (!profile.isAvailable) {
      return res.status(400).json({ message: "This worker is not accepting bookings right now" });
    }

    const workerUserId = profile.user._id;
    const overlap = { startAt: { $lt: endAt }, endAt: { $gt: startAt } };

    // 1. Is the worker already committed at this time?
    const busy = await Booking.findOne({
      workerUser: workerUserId,
      status: { $in: BLOCKING },
      ...overlap,
    });
    if (busy) {
      return res.status(409).json({
        message: "This worker is already booked at that time. Please choose another time.",
      });
    }

    // 2. Did this client already send a request for this slot?
    const duplicate = await Booking.findOne({
      client: req.user._id,
      workerUser: workerUserId,
      status: "pending",
      ...overlap,
    });
    if (duplicate) {
      return res.status(409).json({
        message: "You already have a pending request with this worker for that time",
      });
    }

    const booking = await Booking.create({
      client: req.user._id,
      workerUser: workerUserId,
      workerProfile: profile._id,
      category: profile.category,
      startAt,
      endAt,
      durationHours: duration,
      address,
      description,
      hourlyRate: profile.hourlyRate,
      estimatedTotal: profile.hourlyRate * duration,
      statusHistory: [{ status: "pending" }],
    });

    await booking.populate(POPULATE);
    res.status(201).json({ booking: shape(booking) });
  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors).map((e) => e.message).join(", ");
      return res.status(400).json({ message });
    }
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/bookings/mine  (client or worker)
export const getMyBookings = async (req, res) => {
  try {
    const filter =
      req.user.role === "client"
        ? { client: req.user._id }
        : { workerUser: req.user._id };

        const bookings = await Booking.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate(POPULATE);

    const list = bookings.map(shape);

    // Attach each booking's review (if any) so the UI knows what to show
    const reviews = await Review.find({
      booking: { $in: list.map((b) => b._id) },
    }).select("booking rating comment");
    const byBooking = new Map(reviews.map((r) => [String(r.booking), r]));

    list.forEach((b) => {
      const r = byBooking.get(String(b._id));
      b.review = r ? { rating: r.rating, comment: r.comment } : null;
    });

    res.json({ bookings: list });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/bookings/:id/status  (client or worker)
export const updateBookingStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking id" });
    }

    const newStatus = String(req.body.status ?? "");
    const reason = String(req.body.reason ?? "").trim().slice(0, 200);

    const booking = await Booking.findById(req.params.id);

    // Same "not found" message for strangers, so booking ids can't be probed
    const isParty =
      booking &&
      (req.user.role === "client"
        ? booking.client.equals(req.user._id)
        : booking.workerUser.equals(req.user._id));
    if (!isParty) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const allowed = TRANSITIONS[req.user.role]?.[booking.status] || [];
    if (!allowed.includes(newStatus)) {
      return res.status(400).json({
        message: `You cannot change a ${booking.status.replace("_", " ")} booking to ${newStatus.replace("_", " ")}`,
      });
    }

    if (newStatus === "accepted") {
      if (booking.startAt.getTime() < Date.now()) {
        return res.status(400).json({ message: "This booking time has already passed" });
      }

      const clash = await Booking.findOne({
        _id: { $ne: booking._id },
        workerUser: booking.workerUser,
        status: { $in: BLOCKING },
        startAt: { $lt: booking.endAt },
        endAt: { $gt: booking.startAt },
      });
      if (clash) {
        return res.status(409).json({
          message: "You already have another accepted booking at this time",
        });
      }
    }

    booking.status = newStatus;
    if (["rejected", "cancelled"].includes(newStatus) && reason) {
      booking.statusReason = reason;
    }
    booking.statusHistory.push({ status: newStatus });

    await booking.save();
    await booking.populate(POPULATE);
    res.json({ booking: shape(booking) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};