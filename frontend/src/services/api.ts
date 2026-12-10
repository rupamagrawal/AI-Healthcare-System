import type { AccessGrant, AuthResponse, DashboardSummary, Doctor, MedicalRecord, User } from '../types'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'
const TOKEN_KEY = 'carefolio_access_token'

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (!(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (response.status === 401 && !path.startsWith('/auth/login')) {
    tokenStore.clear()
    window.dispatchEvent(new Event('carefolio:unauthorized'))
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null
    throw new ApiError(body?.detail ?? `Request failed (${response.status})`, response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (body: { name: string; email: string; password: string; role: 'patient' | 'doctor'; specialty?: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<User>('/auth/me'),
  patientProfile: () => request<Record<string, string>>('/patients/me'),
  updateProfile: (body: Record<string, string>) =>
    request<User>('/patients/me', { method: 'PUT', body: JSON.stringify(body) }),
  dashboard: (role: 'patient' | 'doctor' | 'admin') =>
    request<DashboardSummary>(`/dashboard/${role}`),
  records: () => request<MedicalRecord[]>('/records'),
  record: (id: string) => request<MedicalRecord>(`/records/${encodeURIComponent(id)}`),
  uploadRecord: (form: FormData) => request<MedicalRecord>('/records', { method: 'POST', body: form }),
  grants: () => request<AccessGrant[]>('/access-grants'),
  grantAccess: (doctorId: string) =>
    request<AccessGrant>('/access-grants', { method: 'POST', body: JSON.stringify({ doctor_id: doctorId }) }),
  revokeAccess: (id: string) =>
    request<void>(`/access-grants/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  users: () => request<User[]>('/admin/users'),
  setUserStatus: (id: string, status: 'Active' | 'Inactive') =>
    request<User>(`/admin/users/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  activity: () => request<DashboardSummary['recent_activity']>('/admin/activity'),
  patients: () => request<User[]>('/doctors/me/patients'),
  patientDetail: (id: string) => request<User & { records: MedicalRecord[] }>(`/doctors/me/patients/${encodeURIComponent(id)}`),
  doctors: () => request<Doctor[]>('/doctors/directory'),
}
