import { Router } from "express";
import { searchDoctors, getDoctorProfile, getDoctorSlots } from "@/controllers/doctor.controller";
import { listDoctorReviews } from "@/controllers/review.controller";

const router = Router();

router.get("/", searchDoctors);
router.get("/:id", getDoctorProfile);
router.get("/:id/slots", getDoctorSlots);
router.get("/:id/reviews", listDoctorReviews);

export default router;
