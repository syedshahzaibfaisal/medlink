import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/config/prisma";
import { ApiError, asyncHandler } from "@/middleware/errorHandler";

const createReviewSchema = z.object({
  appointmentId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

// POST /api/reviews — only allowed for the patient's own COMPLETED appointment
export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const data = createReviewSchema.parse(req.body);

  const patient = await prisma.patient.findUnique({ where: { userId: req.auth!.userId } });
  if (!patient) throw ApiError.forbidden();

  const appt = await prisma.appointment.findUnique({ where: { id: data.appointmentId } });
  if (!appt || appt.patientId !== patient.id) throw ApiError.notFound("Appointment not found");
  if (appt.status !== "COMPLETED") {
    throw ApiError.badRequest("You can only review a completed appointment");
  }

  const existing = await prisma.review.findUnique({ where: { appointmentId: appt.id } });
  if (existing) throw ApiError.conflict("You already reviewed this appointment");

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        appointmentId: appt.id,
        patientId: patient.id,
        doctorId: appt.doctorId,
        hospitalId: appt.hospitalId,
        rating: data.rating,
        comment: data.comment,
        isVerified: true, // always tied to a real completed appointment
      },
    });

    // Recompute rolling average for the doctor
    const agg = await tx.review.aggregate({
      where: { doctorId: appt.doctorId, isHidden: false },
      _avg: { rating: true },
      _count: true,
    });
    await tx.doctor.update({
      where: { id: appt.doctorId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });

    if (appt.hospitalId) {
      const hAgg = await tx.review.aggregate({
        where: { hospitalId: appt.hospitalId, isHidden: false },
        _avg: { rating: true },
        _count: true,
      });
      await tx.hospital.update({
        where: { id: appt.hospitalId },
        data: { ratingAvg: hAgg._avg.rating ?? 0, ratingCount: hAgg._count },
      });
    }

    return created;
  });

  res.status(201).json({ data: review });
});

// GET /api/doctors/:doctorId/reviews
export const listDoctorReviews = asyncHandler(async (req: Request, res: Response) => {
  const reviews = await prisma.review.findMany({
    where: { doctorId: req.params.doctorId, isHidden: false },
    orderBy: { createdAt: "desc" },
    include: { patient: { select: { firstName: true, lastName: true } } },
  });
  res.json({ data: reviews });
});

// PATCH /api/admin/reviews/:id/hide — admin moderation (removes fake reviews from public view)
export const hideReview = asyncHandler(async (req: Request, res: Response) => {
  const review = await prisma.review.update({
    where: { id: req.params.id },
    data: { isHidden: true },
  });
  res.json({ data: review });
});
