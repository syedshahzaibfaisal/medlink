"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doctorApi, Doctor } from "@/lib/api";

export default function SearchPage() {
  const [filters, setFilters] = useState({ specialty: "", city: "", gender: "", maxFee: "" });
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(false);

  async function runSearch() {
    setLoading(true);
    try {
      const { data } = await doctorApi.search({
        specialty: filters.specialty || undefined,
        city: filters.city || undefined,
        gender: filters.gender || undefined,
        maxFee: filters.maxFee || undefined,
      });
      setDoctors(data.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
      <aside className="space-y-4 rounded-lg border bg-white p-4 md:col-span-1">
        <h2 className="font-semibold">Filters</h2>
        <div>
          <label className="text-sm text-gray-600">Specialty</label>
          <input
            className="mt-1 w-full rounded border px-3 py-2"
            value={filters.specialty}
            onChange={(e) => setFilters({ ...filters, specialty: e.target.value })}
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">City</label>
          <input
            className="mt-1 w-full rounded border px-3 py-2"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">Gender</label>
          <select
            className="mt-1 w-full rounded border px-3 py-2"
            value={filters.gender}
            onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
          >
            <option value="">Any</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
          </select>
        </div>
        <div>
          <label className="text-sm text-gray-600">Max fee (PKR)</label>
          <input
            type="number"
            className="mt-1 w-full rounded border px-3 py-2"
            value={filters.maxFee}
            onChange={(e) => setFilters({ ...filters, maxFee: e.target.value })}
          />
        </div>
        <button
          onClick={runSearch}
          className="w-full rounded-md bg-primary py-2 font-medium text-white hover:bg-primary-dark"
        >
          Apply filters
        </button>
      </aside>

      <section className="space-y-4 md:col-span-3">
        {loading && <p className="text-gray-500">Searching…</p>}
        {!loading && doctors.length === 0 && <p className="text-gray-500">No doctors match those filters.</p>}
        {doctors.map((d) => (
          <Link
            key={d.id}
            href={`/doctors/${d.id}`}
            className="flex items-center justify-between rounded-lg border bg-white p-4 hover:shadow-sm"
          >
            <div>
              <p className="font-semibold">
                Dr. {d.firstName} {d.lastName}
              </p>
              <p className="text-sm text-gray-600">
                {d.specialization} · {d.experienceYears} yrs experience · {d.city}
              </p>
              <p className="text-sm text-yellow-600">
                ★ {d.ratingAvg.toFixed(1)} ({d.ratingCount} reviews)
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-primary">PKR {d.consultationFee}</p>
              <span className="text-sm text-gray-500">View profile →</span>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
