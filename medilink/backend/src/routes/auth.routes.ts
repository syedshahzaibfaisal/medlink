import { Router } from "express";
import { registerPatient, registerDoctor, login, refresh, logout } from "@/controllers/auth.controller";

const router = Router();

router.post("/register/patient", registerPatient);
router.post("/register/doctor", registerDoctor);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);

export default router;
