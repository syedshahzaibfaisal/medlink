import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "@/config/prisma";
import { ApiError, asyncHandler } from "@/middleware/errorHandler";
import { signAccessToken, issueRefreshToken, rotateRefreshToken } from "@/services/token.service";
import {
  registerPatientSchema,
  registerDoctorSchema,
  loginSchema,
  refreshSchema,
} from "@/utils/validators/auth.validators";

const SALT_ROUNDS = 12;

export const registerPatient = asyncHandler(async (req: Request, res: Response) => {
  const data = registerPatientSchema.parse(req.body);

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw ApiError.conflict("An account with this email already exists");

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email: data.email,
      phone: data.phone,
      passwordHash,
      role: "PATIENT",
      patient: {
        create: {
          firstName: data.firstName,
          lastName: data.lastName,
          city: data.city,
          gender: data.gender,
        },
      },
    },
    include: { patient: true },
  });

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = await issueRefreshToken(user.id);

  res.status(201).json({
    user: { id: user.id, email: user.email, role: user.role, profile: user.patient },
    accessToken,
    refreshToken,
  });
});

export const registerDoctor = asyncHandler(async (req: Request, res: Response) => {
  const data = registerDoctorSchema.parse(req.body);

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw ApiError.conflict("An account with this email already exists");

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email: data.email,
      phone: data.phone,
      passwordHash,
      role: "DOCTOR",
      doctor: {
        create: {
          firstName: data.firstName,
          lastName: data.lastName,
          specialization: data.specialization,
          registrationNumber: data.registrationNumber,
          experienceYears: data.experienceYears,
          consultationFee: data.consultationFee,
          city: data.city,
          qualifications: data.qualifications,
          verificationStatus: "PENDING", // Admin must verify PMC registration before going live
        },
      },
    },
    include: { doctor: true },
  });

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = await issueRefreshToken(user.id);

  res.status(201).json({
    user: { id: user.id, email: user.email, role: user.role, profile: user.doctor },
    accessToken,
    refreshToken,
    message: "Registration received. Your profile will be visible after admin verification.",
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { email: data.email },
    include: { patient: true, doctor: true, hospitalAdmin: true },
  });
  if (!user) throw ApiError.unauthorized("Invalid email or password");
  if (user.isSuspended) throw ApiError.forbidden("This account has been suspended");

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) throw ApiError.unauthorized("Invalid email or password");

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = await issueRefreshToken(user.id);

  res.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      profile: user.patient ?? user.doctor ?? user.hospitalAdmin,
    },
    accessToken,
    refreshToken,
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = refreshSchema.parse(req.body);

  const userId = await rotateRefreshToken(refreshToken);
  if (!userId) throw ApiError.unauthorized("Invalid or expired refresh token");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.unauthorized();

  const accessToken = signAccessToken(user.id, user.role);
  const newRefreshToken = await issueRefreshToken(user.id);

  res.json({ accessToken, refreshToken: newRefreshToken });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = refreshSchema.parse(req.body);
  await prisma.refreshToken.updateMany({
    where: { token: refreshToken },
    data: { revoked: true },
  });
  res.status(204).send();
});
