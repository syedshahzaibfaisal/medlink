"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", city: "" });
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const { data } = await authApi.registerPatient(form);
      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      router.push("/appointments");
    } catch (err: any) {
      setError(err.response?.data?.error ?? "Registration failed");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4 rounded-lg border bg-white p-6">
      <h1 className="text-xl font-bold">Create your patient account</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <input
          placeholder="First name"
          required
          className="w-1/2 rounded border px-3 py-2"
          onChange={(e) => setForm({ ...form, firstName: e.target.value })}
        />
        <input
          placeholder="Last name"
          required
          className="w-1/2 rounded border px-3 py-2"
          onChange={(e) => setForm({ ...form, lastName: e.target.value })}
        />
      </div>
      <input
        type="email"
        placeholder="Email"
        required
        className="w-full rounded border px-3 py-2"
        onChange={(e) => setForm({ ...form, email: e.target.value })}
      />
      <input
        placeholder="City"
        className="w-full rounded border px-3 py-2"
        onChange={(e) => setForm({ ...form, city: e.target.value })}
      />
      <input
        type="password"
        placeholder="Password (min 8 characters)"
        required
        className="w-full rounded border px-3 py-2"
        onChange={(e) => setForm({ ...form, password: e.target.value })}
      />
      <button className="w-full rounded-md bg-primary py-2 font-medium text-white hover:bg-primary-dark">
        Create account
      </button>
    </form>
  );
}
