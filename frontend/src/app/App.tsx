import { useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { User } from '../types'
import { api, tokenStore } from '../services/api'
import { LandingPage, LoginPage, RegisterPage } from '../features/public/PublicPages'
import { PatientDashboard, PatientProfile, PatientRecords, PatientUpload, PatientAssistant, PatientComparison, PatientAccess, PatientRecordDetail } from '../features/patient/PatientPages'
import { DoctorDashboard, DoctorPatients, DoctorPatientDetail, DoctorRecordDetail } from '../features/doctor/DoctorPages'
import { AdminDashboard, AdminUsers, AdminActivity } from '../features/admin/AdminPages'
import { AppShell } from '../components/Shell'
import { Toast } from '../components/ui'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const toastTimer = useRef<number | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => {
    if (!tokenStore.get()) { setInitializing(false); return }
    api.me().then(setUser).catch(() => { tokenStore.clear(); setUser(null) }).finally(() => setInitializing(false))
  }, [])
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      navigate('/login', { replace: true })
    }
    window.addEventListener('carefolio:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('carefolio:unauthorized', handleUnauthorized)
  }, [navigate])
  const onAuthenticated = (nextUser: User) => setUser(nextUser)
  const signOut = () => {
    tokenStore.clear()
    setUser(null)
    navigate('/')
  }
  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }
  if (initializing) return <div className="app-loading"><span className="brand-mark"><span>♥</span></span><p>Opening your workspace…</p></div>
  return <>
    <Routes>
      <Route path="/" element={<LandingPage user={user} />} />
      <Route path="/login" element={user ? <Navigate to={`/${user.role}/dashboard`} replace /> : <LoginPage onLogin={onAuthenticated} />} />
      <Route path="/register" element={user ? <Navigate to={`/${user.role}/dashboard`} replace /> : <RegisterPage onRegister={onAuthenticated} />} />
      <Route element={user ? <AppShell user={user} onSignOut={signOut} /> : <Navigate to="/login" replace state={{ from: location.pathname }} />}>
        <Route path="/patient/dashboard" element={<RoleGuard user={user} role="patient"><PatientDashboard /></RoleGuard>} />
        <Route path="/patient/profile" element={<RoleGuard user={user} role="patient"><PatientProfile onNotify={notify} /></RoleGuard>} />
        <Route path="/patient/records" element={<RoleGuard user={user} role="patient"><PatientRecords /></RoleGuard>} />
        <Route path="/patient/records/:recordId" element={<RoleGuard user={user} role="patient"><PatientRecordDetail /></RoleGuard>} />
        <Route path="/patient/upload" element={<RoleGuard user={user} role="patient"><PatientUpload onNotify={notify} /></RoleGuard>} />
        <Route path="/patient/assistant" element={<RoleGuard user={user} role="patient"><PatientAssistant /></RoleGuard>} />
        <Route path="/patient/comparison" element={<RoleGuard user={user} role="patient"><PatientComparison /></RoleGuard>} />
        <Route path="/patient/access" element={<RoleGuard user={user} role="patient"><PatientAccess onNotify={notify} /></RoleGuard>} />
        <Route path="/doctor/dashboard" element={<RoleGuard user={user} role="doctor"><DoctorDashboard /></RoleGuard>} />
        <Route path="/doctor/patients" element={<RoleGuard user={user} role="doctor"><DoctorPatients /></RoleGuard>} />
        <Route path="/doctor/patients/:patientId" element={<RoleGuard user={user} role="doctor"><DoctorPatientDetail /></RoleGuard>} />
        <Route path="/doctor/records/:recordId" element={<RoleGuard user={user} role="doctor"><DoctorRecordDetail /></RoleGuard>} />
        <Route path="/admin/dashboard" element={<RoleGuard user={user} role="admin"><AdminDashboard /></RoleGuard>} />
        <Route path="/admin/users" element={<RoleGuard user={user} role="admin"><AdminUsers onNotify={notify} /></RoleGuard>} />
        <Route path="/admin/activity" element={<RoleGuard user={user} role="admin"><AdminActivity /></RoleGuard>} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
  </>
}

function RoleGuard({ user, role, children }: { user: User | null; role: User['role']; children: ReactNode }) {
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={`/${user.role}/dashboard`} replace />
  return children
}

function NotFound() {
  return <main className="not-found"><div className="not-found-mark">404</div><h1>This page wandered off.</h1><p>The page may have moved, or the link may be out of date.</p><a className="button button-primary" href="/">Back to Carefolio</a></main>
}
