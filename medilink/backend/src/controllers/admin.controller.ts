import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/config/prisma";
import { asyncHandler } from "@/middleware/errorHandler";

const verifySchema = z.object({ status: z.enum(["VERIFIED", "REJECTED"]) });

// PATCH /api/admin/doctors/:id/verify
export const verifyDoctor = asyncHandler(async (req: Request, res: Response) => {
  const { status } = verifySchema.parse(req.body);
  const doctor = await prisma.doctor.update({
    where: { id: req.params.id },
    data: { verificationStatus: status },
  });
  res.json({ data: doctor });
});

// PATCH /api/admin/hospitals/:id/verify
export const verifyHospital = asyncHandler(async (req: Request, res: Response) => {
  const { status } = verifySchema.parse(req.body);
  const hospital = await prisma.hospital.update({
    where: { id: req.params.id },
    data: { verificationStatus: status },
  });
  res.json({ data: hospital });
});

// PATCH /api/admin/users/:id/suspend
export const suspendUser = asyncHandler(async (req: Request, res: Response) => {
  const { suspended } = z.object({ suspended: z.boolean() }).parse(req.body);
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { isSuspended: suspended },
  });
  res.json({ data: { id: user.id, isSuspended: user.isSuspended } });
});

// GET /api/admin/dashboard — headline metrics
export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const [
    totalPatients,
    totalDoctors,
    pendingDoctorVerifications,
    totalHospitals,
    pendingHospitalVerifications,
    appointmentsByStatus,
    revenueAgg,
  ] = await Promise.all([
    prisma.patient.count(),
    prisma.doctor.count(),
    prisma.doctor.count({ where: { verificationStatus: "PENDING" } }),
    prisma.hospital.count(),
    prisma.hospital.count({ where: { verificationStatus: "PENDING" } }),
    prisma.appointment.groupBy({ by: ["status"], _count: true }),
    prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
  ]);

  res.json({
    data: {
      totalPatients,
      totalDoctors,
      pendingDoctorVerifications,
      totalHospitals,
      pendingHospitalVerifications,
      appointmentsByStatus,
      totalRevenue: revenueAgg._sum.amount ?? 0,
    },
  });
});
