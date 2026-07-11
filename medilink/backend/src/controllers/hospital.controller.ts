import { Request, Response } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/config/prisma";
import { ApiError, asyncHandler } from "@/middleware/errorHandler";

const searchSchema = z.object({
  city: z.string().optional(),
  query: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const searchHospitals = asyncHandler(async (req: Request, res: Response) => {
  const q = searchSchema.parse(req.query);
  const where: Prisma.HospitalWhereInput = {
    verificationStatus: "VERIFIED",
    ...(q.city && { city: { equals: q.city, mode: "insensitive" } }),
    ...(q.query && { name: { contains: q.query, mode: "insensitive" } }),
  };

  const [data, total] = await Promise.all([
    prisma.hospital.findMany({
      where,
      orderBy: { ratingAvg: "desc" },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      include: { departments: true },
    }),
    prisma.hospital.count({ where }),
  ]);

  res.json({ data, pagination: { page: q.page, pageSize: q.pageSize, total } });
});

export const getHospitalProfile = asyncHandler(async (req: Request, res: Response) => {
  const hospital = await prisma.hospital.findUnique({
    where: { id: req.params.id },
    include: {
      departments: true,
      doctors: { include: { doctor: true } },
      reviews: { where: { isHidden: false }, take: 10, orderBy: { createdAt: "desc" } },
    },
  });
  if (!hospital || hospital.verificationStatus !== "VERIFIED") throw ApiError.notFound("Hospital not found");
  res.json({ data: hospital });
});

// POST /api/hospitals — hospital admin registers a new hospital (goes to PENDING)
const createHospitalSchema = z.object({
  name: z.string().min(1),
  city: z.string().min(1),
  address: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  description: z.string().optional(),
});

export const registerHospital = asyncHandler(async (req: Request, res: Response) => {
  const data = createHospitalSchema.parse(req.body);
  const hospital = await prisma.hospital.create({ data: { ...data, verificationStatus: "PENDING" } });

  await prisma.hospitalStaff.create({
    data: {
      userId: req.auth!.userId,
      hospitalId: hospital.id,
      fullName: req.body.adminFullName ?? "Hospital Admin",
      title: "Hospital Administrator",
    },
  });

  res.status(201).json({ data: hospital, message: "Hospital submitted for verification." });
});
