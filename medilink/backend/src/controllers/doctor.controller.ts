import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "@/config/prisma";
import { ApiError, asyncHandler } from "@/middleware/errorHandler";
import { z } from "zod";

const searchSchema = z.object({
  specialty: z.string().optional(),
  city: z.string().optional(),
  hospitalId: z.string().uuid().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  minFee: z.coerce.number().nonnegative().optional(),
  maxFee: z.coerce.number().nonnegative().optional(),
  availableOn: z.coerce.date().optional(), // filter to doctors with a slot open that date
  query: z.string().optional(), // free-text name search
  sortBy: z.enum(["rating", "fee_asc", "fee_desc", "experience"]).default("rating"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

// GET /api/doctors  — search with filters
export const searchDoctors = asyncHandler(async (req: Request, res: Response) => {
  const q = searchSchema.parse(req.query);

  const where: Prisma.DoctorWhereInput = {
    verificationStatus: "VERIFIED",
    ...(q.specialty && { specialization: { equals: q.specialty, mode: "insensitive" } }),
    ...(q.city && { city: { equals: q.city, mode: "insensitive" } }),
    ...(q.gender && { gender: q.gender }),
    ...(q.hospitalId && { hospitalLinks: { some: { hospitalId: q.hospitalId } } }),
    ...(q.query && {
      OR: [
        { firstName: { contains: q.query, mode: "insensitive" } },
        { lastName: { contains: q.query, mode: "insensitive" } },
        { specialization: { contains: q.query, mode: "insensitive" } },
      ],
    }),
    ...((q.minFee !== undefined || q.maxFee !== undefined) && {
      consultationFee: {
        ...(q.minFee !== undefined && { gte: q.minFee }),
        ...(q.maxFee !== undefined && { lte: q.maxFee }),
      },
    }),
  };

  const orderBy: Prisma.DoctorOrderByWithRelationInput =
    q.sortBy === "fee_asc"
      ? { consultationFee: "asc" }
      : q.sortBy === "fee_desc"
      ? { consultationFee: "desc" }
      : q.sortBy === "experience"
      ? { experienceYears: "desc" }
      : { ratingAvg: "desc" };

  const [doctors, total] = await Promise.all([
    prisma.doctor.findMany({
      where,
      orderBy,
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        specialization: true,
        profileImage: true,
        experienceYears: true,
        consultationFee: true,
        city: true,
        ratingAvg: true,
        ratingCount: true,
        gender: true,
        isAcceptingOnline: true,
        hospitalLinks: {
          take: 1,
          select: { hospital: { select: { id: true, name: true, city: true } } },
        },
      },
    }),
    prisma.doctor.count({ where }),
  ]);

  // Optional: filter down to doctors who have an open slot on `availableOn`
  let results = doctors;
  if (q.availableOn) {
    const dayOfWeek = q.availableOn.getDay();
    const doctorIds = doctors.map((d) => d.id);
    const withSchedule = await prisma.schedule.findMany({
      where: { doctorId: { in: doctorIds }, dayOfWeek, isActive: true },
      select: { doctorId: true },
    });
    const availableSet = new Set(withSchedule.map((s) => s.doctorId));
    results = doctors.filter((d) => availableSet.has(d.id));
  }

  res.json({
    data: results,
    pagination: { page: q.page, pageSize: q.pageSize, total },
  });
});

// GET /api/doctors/:id — full profile with reviews summary
export const getDoctorProfile = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await prisma.doctor.findUnique({
    where: { id: req.params.id },
    include: {
      hospitalLinks: { include: { hospital: true } },
      reviews: {
        where: { isHidden: false },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { patient: { select: { firstName: true, lastName: true } } },
      },
      schedules: { where: { isActive: true } },
    },
  });

  if (!doctor || doctor.verificationStatus !== "VERIFIED") {
    throw ApiError.notFound("Doctor not found");
  }

  res.json({ data: doctor });
});

// GET /api/doctors/:id/slots?date=YYYY-MM-DD — computed open slots for a given day
export const getDoctorSlots = asyncHandler(async (req: Request, res: Response) => {
  const dateStr = z.string().parse(req.query.date);
  const date = new Date(dateStr + "T00:00:00");
  const dayOfWeek = date.getDay();

  const [schedules, override, bookedAppointments] = await Promise.all([
    prisma.schedule.findMany({
      where: { doctorId: req.params.id, dayOfWeek, isActive: true },
    }),
    prisma.scheduleOverride.findFirst({
      where: { doctorId: req.params.id, date },
    }),
    prisma.appointment.findMany({
      where: {
        doctorId: req.params.id,
        scheduledStart: { gte: date, lt: new Date(date.getTime() + 86400000) },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      select: { scheduledStart: true },
    }),
  ]);

  if (override?.isBlocked) {
    return res.json({ data: [] }); // doctor blocked the whole day off
  }

  const bookedTimes = new Set(bookedAppointments.map((a) => a.scheduledStart.toISOString()));
  const slots: string[] = [];

  for (const sched of schedules) {
    const [startH, startM] = sched.startTime.split(":").map(Number);
    const [endH, endM] = sched.endTime.split(":").map(Number);
    let cursor = new Date(date);
    cursor.setHours(startH, startM, 0, 0);
    const end = new Date(date);
    end.setHours(endH, endM, 0, 0);

    while (cursor < end) {
      if (!bookedTimes.has(cursor.toISOString()) && cursor.getTime() > Date.now()) {
        slots.push(cursor.toISOString());
      }
      cursor = new Date(cursor.getTime() + sched.slotMinutes * 60000);
    }
  }

  res.json({ data: slots.sort() });
});
