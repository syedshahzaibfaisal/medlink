import { z } from "zod";

export const registerPatientSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().min(7).optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  city: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
});

export const registerDoctorSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(7).optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  specialization: z.string().min(1),
  registrationNumber: z.string().min(1, "PMC/regulatory registration number is required"),
  experienceYears: z.number().int().min(0).default(0),
  consultationFee: z.number().nonnegative(),
  city: z.string().min(1),
  qualifications: z.array(z.string()).default([]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});
