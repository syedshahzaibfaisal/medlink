import { NotificationType } from "@prisma/client";
import { prisma } from "@/config/prisma";

const MESSAGES: Record<NotificationType, (patientName: string, doctorName: string) => { title: string; body: string }> = {
  APPOINTMENT_REQUEST: (p, d) => ({
    title: "New appointment request",
    body: `${p} requested an appointment with Dr. ${d}.`,
  }),
  APPOINTMENT_CONFIRMED: (p, d) => ({
    title: "Appointment confirmed",
    body: `Your appointment with Dr. ${d} has been confirmed.`,
  }),
  APPOINTMENT_REJECTED: (p, d) => ({
    title: "Appointment declined",
    body: `Dr. ${d} was unable to accept your appointment request.`,
  }),
  APPOINTMENT_REMINDER: (p, d) => ({
    title: "Appointment reminder",
    body: `Reminder: you have an appointment with Dr. ${d} soon.`,
  }),
  APPOINTMENT_CANCELLED: (p, d) => ({
    title: "Appointment cancelled",
    body: `Your appointment with Dr. ${d} was cancelled.`,
  }),
  REVIEW_REQUEST: (p, d) => ({
    title: "How was your visit?",
    body: `Please leave a verified review for Dr. ${d}.`,
  }),
  PAYMENT_RECEIPT: () => ({ title: "Payment received", body: "Your payment was processed successfully." }),
  SYSTEM: () => ({ title: "MediLink", body: "System notification." }),
};

/**
 * Creates in-app Notification rows for both patient and doctor, and dispatches
 * via email/SMS/push. Real send integrations (SMTP/Twilio/FCM) plug in here —
 * kept as a single seam so providers can be swapped without touching callers.
 */
export async function notifyAppointmentEvent(appointmentId: string, type: NotificationType) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: { include: { user: true } },
      doctor: { include: { user: true } },
    },
  });
  if (!appt) return;

  const patientName = `${appt.patient.firstName} ${appt.patient.lastName}`;
  const doctorName = `${appt.doctor.firstName} ${appt.doctor.lastName}`;
  const { title, body } = MESSAGES[type](patientName, doctorName);

  const recipients = [appt.patient.userId, appt.doctor.userId];

  await prisma.notification.createMany({
    data: recipients.map((userId) => ({
      userId,
      appointmentId,
      type,
      channel: "PUSH" as const,
      title,
      body,
    })),
  });

  // TODO: wire real senders, e.g.:
  // await sendEmail(appt.patient.user.email, title, body);
  // await sendSms(appt.patient.user.phone, body);
  console.log(`[notify] ${type} -> ${recipients.join(", ")}: ${title}`);
}
