"use client";

import { useEffect, useState } from "react";
import { appointmentApi } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-600",
  COMPLETED: "bg-blue-100 text-blue-800",
  NO_SHOW: "bg-red-100 text-red-800",
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);

  async function load() {
    const { data } = await appointmentApi.mine();
    setAppointments(data.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCancel(id: string) {
    await appointmentApi.cancel(id, "Cancelled by patient");
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">My appointments</h1>
      {appointments.length === 0 && <p className="text-gray-500">No appointments yet.</p>}
      {appointments.map((a) => (
        <div key={a.id} className="flex items-center justify-between rounded-lg border bg-white p-4">
          <div>
            <p className="font-medium">
              Dr. {a.doctor.firstName} {a.doctor.lastName} — {a.doctor.specialization}
            </p>
            <p className="text-sm text-gray-500">{new Date(a.scheduledStart).toLocaleString()}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLORS[a.status]}`}>
              {a.status}
            </span>
            {["PENDING", "CONFIRMED"].includes(a.status) && (
              <button onClick={() => handleCancel(a.id)} className="text-sm text-red-600 hover:underline">
                Cancel
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
