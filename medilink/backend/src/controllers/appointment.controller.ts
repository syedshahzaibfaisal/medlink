import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/config/prisma";
import { ApiError, asyncHandler } from "@/middleware/errorHandler";
import { notifyAppointmentEvent } from "@/services/notification.service";

const bookSchema = z.object({
  doctorId: z.string().uuid(),
  hospitalId: z.string().uuid().optional(),
  slotStart: z.coerce.date(),
  type: z.enum(["IN_PERSON", "VIDEO"]).default("IN_PERSON"),
  reasonForVisit: z.string().max(500).optional(),
});

// POST /api/appointments — patient books a slot
export const bookAppointment = asyncHandler(async (req: Request, res: Response) => {
  const data = bookSchema.parse(req.body);

  const patient = await prisma.patient.findUnique({ where: { userId: req.auth!.userId } });
  if (!patient) throw ApiError.forbidden("Only patients can book appointments");

  const doctor = await prisma.doctor.findUnique({ where: { id: data.doctorId } });
  if (!doctor || doctor.verificationStatus !== "VERIFIED") {
    throw ApiError.notFound("Doctor not found");
  }

  const slotMinutes = 15;
  const scheduledEnd = new Date(data.slotStart.getTime() + slotMinutes * 60000);

  if (data.slotStart.getTime() < Date.now()) {
    throw ApiError.badRequest("Cannot book a slot in the past");
  }

  // The unique @@index([doctorId, scheduledStart]) on Appointment guarantees
  // atomically that two patients can never double-book the exact same slot.
  try {
    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        hospitalId: data.hospitalId,
        scheduledStart: data.slotStart,
        scheduledEnd,
        type: data.type,
        reasonForVisit: data.reasonForVisit,
        fee: data.type === "VIDEO" && doctor.videoConsultFee ? doctor.videoConsultFee : doctor.consultationFee,
        status: "PENDING",
      },
    });

    await notifyAppointmentEvent(appointment.id, "APPOINTMENT_REQUEST");

    res.status(201).json({ data: appointment });
  } catch (err: any) {
    if (err.code === "P2002") {
      throw ApiError.conflict("This slot was just booked by someone else. Please pick another.");
    }
    throw err;
  }
});

// PATCH /api/appointments/:id/confirm — doctor confirms
export const confirmAppointment = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await prisma.doctor.findUnique({ where: { userId: req.auth!.userId } });
  const appt = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appt || !doctor || appt.doctorId !== doctor.id) throw ApiError.notFound("Appointment not found");
  if (appt.status !== "PENDING") throw ApiError.badRequest("Only pending appointments can be confirmed");

  const updated = await prisma.appointment.update({
    where: { id: appt.id },
    data: { status: "CONFIRMED" },
  });
  await notifyAppointmentEvent(updated.id, "APPOINTMENT_CONFIRMED");
  res.json({ data: updated });
});

// PATCH /api/appointments/:id/reject — doctor rejects
export const rejectAppointment = asyncHandler(async (req: Request, res: Response) => {
  const { reason } = z.object({ reason: z.string().optional() }).parse(req.body);
  const doctor = await prisma.doctor.findUnique({ where: { userId: req.auth!.userId } });
  const appt = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appt || !doctor || appt.doctorId !== doctor.id) throw ApiError.notFound("Appointment not found");
  if (appt.status !== "PENDING") throw ApiError.badRequest("Only pending appointments can be rejected");

  const updated = await prisma.appointment.update({
    where: { id: appt.id },
    data: { status: "REJECTED", cancelReason: reason },
  });
  await notifyAppointmentEvent(updated.id, "APPOINTMENT_REJECTED");
  res.json({ data: updated });
});

// PATCH /api/appointments/:id/cancel — patient or doctor cancels
export const cancelAppointment = asyncHandler(async (req: Request, res: Response) => {
  const { reason } = z.object({ reason: z.string().optional() }).parse(req.body);
  const appt = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appt) throw ApiError.notFound("Appointment not found");
  if (!["PENDING", "CONFIRMED"].includes(appt.status)) {
    throw ApiError.badRequest("This appointment can no longer be cancelled");
  }

  const updated = await prisma.appointment.update({
    where: { id: appt.id },
    data: { status: "CANCELLED", cancelReason: reason },
  });
  await notifyAppointmentEvent(updated.id, "APPOINTMENT_CANCELLED");
  res.json({ data: updated });
});

// PATCH /api/appointments/:id/complete — doctor marks visit done (enables review + prescription)
export const completeAppointment = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await prisma.doctor.findUnique({ where: { userId: req.auth!.userId } });
  const appt = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appt || !doctor || appt.doctorId !== doctor.id) throw ApiError.notFound("Appointment not found");
  if (appt.status !== "CONFIRMED") throw ApiError.badRequest("Only confirmed appointments can be completed");

  const updated = await prisma.appointment.update({
    where: { id: appt.id },
    data: { status: "COMPLETED" },
  });
  await notifyAppointmentEvent(updated.id, "REVIEW_REQUEST");
  res.json({ data: updated });
});

// GET /api/appointments/me — role-aware list (patient sees own, doctor sees own)
export const listMyAppointments = asyncHandler(async (req: Request, res: Response) => {
  const { role, userId } = req.auth!;

  if (role === "PATIENT") {
    const patient = await prisma.patient.findUnique({ where: { userId } });
    if (!patient) throw ApiError.notFound();
    const data = await prisma.appointment.findMany({
      where: { patientId: patient.id },
      orderBy: { scheduledStart: "desc" },
      include: { doctor: { select: { firstName: true, lastName: true, specialization: true } } },
    });
    return res.json({ data });
  }

  if (role === "DOCTOR") {
    const doctor = await prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw ApiError.notFound();
    const data = await prisma.appointment.findMany({
      where: { doctorId: doctor.id },
      orderBy: { scheduledStart: "desc" },
      include: { patient: { select: { firstName: true, lastName: true } } },
    });
    return res.json({ data });
  }

  throw ApiError.forbidden();
});
