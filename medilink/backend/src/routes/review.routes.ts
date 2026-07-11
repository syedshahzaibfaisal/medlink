import { Router } from "express";
import { requireAuth, requireRole } from "@/middleware/auth";
import { createReview } from "@/controllers/review.controller";

const router = Router();

router.post("/", requireAuth, requireRole("PATIENT"), createReview);

export default router;
