import express from "express";
import { getAdminTest } from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every admin route requires a logged-in admin
router.use(protect, authorize("admin"));

router.get("/test", getAdminTest);

export default router;