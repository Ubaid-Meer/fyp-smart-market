import express from "express";
import {
  getCategories,
  getMyProfile,
  saveMyProfile,
  getWorkerById,
  getWorkers,
} from "../controllers/workerController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Order matters: fixed paths must come before "/:id"
router.get("/",getWorkers)
router.get("/categories", getCategories);


router
  .route("/me/profile")
  .get(protect, authorize("worker"), getMyProfile)
  .put(protect, authorize("worker"), saveMyProfile);

router.get("/:id", getWorkerById);

export default router;