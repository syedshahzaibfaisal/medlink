import { Router } from "express";
import { requireAuth, requireRole } from "@/middleware/auth";
import {
  bookAppointment,
  confirmAppointment,
  rejectAppointment,
  cancelAppointment,
  completeAppointment,
  listMyAppointments,
} from "@/controllers/appointment.controller";

const router = Router();

router.use(requireAuth);

router.get("/me", listMyAppointments);
router.post("/", requireRole("PATIENT"), bookAppointment);
router.patch("/:id/confirm", requireRole("DOCTOR"), confirmAppointment);
router.patch("/:id/reject", requireRole("DOCTOR"), rejectAppointment);
router.patch("/:id/complete", requireRole("DOCTOR"), completeAppointment);
router.patch("/:id/cancel", requireRole("PATIENT", "DOCTOR"), cancelAppointment);

export default router;
