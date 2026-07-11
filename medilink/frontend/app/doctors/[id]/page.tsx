"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, appointmentApi } from "@/lib/api";

export default function DoctorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [doctor, setDoctor] = useState<any>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<string[]>([]);
  const [booking, setBooking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api.get(`/doctors/${id}`).then((res) => setDoctor(res.data.data));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    api.get(`/doctors/${id}/slots`, { params: { date } }).then((res) => setSlots(res.data.data));
  }, [id, date]);

  async function handleBook(slot: string) {
    setBooking(slot);
    setMessage(null);
    try {
      await appointmentApi.book({ doctorId: id, slotStart: slot, type: "IN_PERSON" });
      setMessage("Appointment requested! You'll be notified once the doctor confirms.");
      setSlots((s) => s.filter((x) => x !== slot));
    } catch (err: any) {
      setMessage(err.response?.data?.error ?? "Could not book that slot. Please try another.");
    } finally {
      setBooking(null);
    }
  }

  if (!doctor) return <p className="text-gray-500">Loading…</p>;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <section className="rounded-lg border bg-white p-6 md:col-span-2">
        <h1 className="text-2xl font-bold">
          Dr. {doctor.firstName} {doctor.lastName}
        </h1>
        <p className="text-gray-600">{doctor.specialization}</p>
        <p className="mt-1 text-sm text-gray-500">
          {doctor.qualifications?.join(", ")} · {doctor.experienceYears} yrs experience
        </p>
        <p className="mt-1 text-sm text-gray-500">PMC Reg. #{doctor.registrationNumber}</p>
        <p className="mt-2 text-yellow-600">
          ★ {doctor.ratingAvg?.toFixed(1)} ({doctor.ratingCount} reviews)
        </p>
        <p className="mt-2 font-semibold text-primary">Consultation fee: PKR {doctor.consultationFee}</p>

        <h2 className="mt-6 font-semibold">Verified reviews</h2>
        <div className="mt-2 space-y-3">
          {doctor.reviews?.length === 0 && <p className="text-sm text-gray-500">No reviews yet.</p>}
          {doctor.reviews?.map((r: any) => (
            <div key={r.id} className="border-b pb-2 text-sm">
              <p className="font-medium">
                {"★".repeat(r.rating)} — {r.patient.firstName} {r.patient.lastName[0]}.
              </p>
              {r.comment && <p className="text-gray-600">{r.comment}</p>}
            </div>
          ))}
        </div>
      </section>

      <aside className="rounded-lg border bg-white p-4">
        <h2 className="font-semibold">Book an appointment</h2>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-2 w-full rounded border px-3 py-2"
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {slots.length === 0 && <p className="col-span-3 text-sm text-gray-500">No open slots this day.</p>}
          {slots.map((slot) => (
            <button
              key={slot}
              disabled={booking === slot}
              onClick={() => handleBook(slot)}
              className="rounded border px-2 py-1 text-sm hover:bg-primary hover:text-white disabled:opacity-50"
            >
              {new Date(slot).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </button>
          ))}
        </div>
        {message && <p className="mt-3 text-sm text-primary-dark">{message}</p>}
      </aside>
    </div>
  );
}
