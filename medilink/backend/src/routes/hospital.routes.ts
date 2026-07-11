import { Router } from "express";
import { requireAuth, requireRole } from "@/middleware/auth";
import { searchHospitals, getHospitalProfile, registerHospital } from "@/controllers/hospital.controller";

const router = Router();

router.get("/", searchHospitals);
router.get("/:id", getHospitalProfile);
router.post("/", requireAuth, requireRole("HOSPITAL_ADMIN"), registerHospital);

export default router;
