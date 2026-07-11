import { Router } from "express";
import { requireAuth, requireRole } from "@/middleware/auth";
import { verifyDoctor, verifyHospital, suspendUser, getDashboard } from "@/controllers/admin.controller";
import { hideReview } from "@/controllers/review.controller";

const router = Router();

router.use(requireAuth, requireRole("ADMIN"));

router.get("/dashboard", getDashboard);
router.patch("/doctors/:id/verify", verifyDoctor);
router.patch("/hospitals/:id/verify", verifyHospital);
router.patch("/users/:id/suspend", suspendUser);
router.patch("/reviews/:id/hide", hideReview);

export default router;
