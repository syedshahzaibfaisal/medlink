import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 12);

  await prisma.user.upsert({
    where: { email: "admin@medilink.app" },
    update: {},
    create: {
      email: "admin@medilink.app",
      passwordHash,
      role: "ADMIN",
      emailVerified: true,
    },
  });

  const hospital = await prisma.hospital.create({
    data: {
      name: "City General Hospital",
      city: "Karachi",
      address: "Shahrah-e-Faisal, Karachi",
      verificationStatus: "VERIFIED",
      departments: { create: [{ name: "Cardiology" }, { name: "Dermatology" }, { name: "Pediatrics" }] },
    },
  });

  const doctorUser = await prisma.user.create({
    data: {
      email: "dr.amina@medilink.app",
      passwordHash,
      role: "DOCTOR",
      emailVerified: true,
      doctor: {
        create: {
          firstName: "Amina",
          lastName: "Khan",
          gender: "FEMALE",
          specialization: "Cardiology",
          qualifications: ["MBBS", "FCPS Cardiology"],
          experienceYears: 9,
          registrationNumber: "PMC-12345",
          verificationStatus: "VERIFIED",
          consultationFee: 2500,
          city: "Karachi",
          schedules: {
            create: [
              { dayOfWeek: 1, startTime: "09:00", endTime: "13:00", slotMinutes: 15 },
              { dayOfWeek: 3, startTime: "14:00", endTime: "17:00", slotMinutes: 15 },
            ],
          },
        },
      },
    },
    include: { doctor: true },
  });

  await prisma.doctorHospital.create({
    data: { doctorId: doctorUser.doctor!.id, hospitalId: hospital.id },
  });

  await prisma.user.create({
    data: {
      email: "patient@medilink.app",
      passwordHash,
      role: "PATIENT",
      emailVerified: true,
      patient: {
        create: { firstName: "Ali", lastName: "Raza", city: "Karachi", gender: "MALE" },
      },
    },
  });

  console.log("Seed complete. Sample logins (password: Password123!):");
  console.log("  admin@medilink.app");
  console.log("  dr.amina@medilink.app");
  console.log("  patient@medilink.app");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
