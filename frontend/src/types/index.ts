export type Role = 'patient' | 'doctor' | 'admin'
export type RecordStatus = 'Ready' | 'Processing' | 'Needs review'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  status: 'Active' | 'Inactive'
}

export interface Patient extends User {
  role: 'patient'
  age: number
  bloodType: string
  city: string
  memberSince: string
}

export interface Doctor extends User {
  role: 'doctor'
  specialty: string
  organization: string
}

export interface ReportParameter {
  name: string
  value: number
  unit: string
  reference: string
}

export interface MedicalRecord {
  id: string
  name: string
  category: string
  reportDate: string
  uploadDate: string
  status: RecordStatus
  provider: string
  summary: string
  parameters: ReportParameter[]
}

export interface AccessGrant {
  id: string
  doctorId: string
  patientId: string
  status: 'Granted' | 'Revoked'
  grantedAt: string
  expiresAt: string
}

export interface AuditLog {
  id: string
  actor: string
  action: string
  target: string
  message: string
  time: string
  category: 'Access' | 'Account' | 'Record'
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

export interface DashboardSummary {
  total_records?: number
  recent_reports?: MedicalRecord[]
  doctor_access_count?: number
  authorized_patient_count?: number
  reports_reviewed?: number
  total_patients?: number
  total_doctors?: number
  total_users?: number
  active_users?: number
  recent_activity?: AuditLog[]
}
