import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api",
});

// Attach access token from local storage on every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, attempt a single silent refresh using the stored refresh token
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem("refreshToken");
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${api.defaults.baseURL}/auth/refresh`, { refreshToken });
          localStorage.setItem("accessToken", data.accessToken);
          localStorage.setItem("refreshToken", data.refreshToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
        }
      }
    }
    return Promise.reject(error);
  }
);

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  specialization: string;
  profileImage?: string;
  experienceYears: number;
  consultationFee: string;
  city: string;
  ratingAvg: number;
  ratingCount: number;
  gender?: string;
}

export const doctorApi = {
  search: (params: Record<string, string | number | undefined>) =>
    api.get<{ data: Doctor[]; pagination: any }>("/doctors", { params }),
  getProfile: (id: string) => api.get(`/doctors/${id}`),
  getSlots: (id: string, date: string) => api.get<{ data: string[] }>(`/doctors/${id}/slots`, { params: { date } }),
};

export const appointmentApi = {
  book: (payload: { doctorId: string; slotStart: string; type: string; reasonForVisit?: string }) =>
    api.post("/appointments", payload),
  mine: () => api.get("/appointments/me"),
  cancel: (id: string, reason?: string) => api.patch(`/appointments/${id}/cancel`, { reason }),
};

export const authApi = {
  loginPatient: (email: string, password: string) => api.post("/auth/login", { email, password }),
  registerPatient: (payload: object) => api.post("/auth/register/patient", payload),
};
