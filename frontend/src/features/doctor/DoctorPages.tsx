import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText, ShieldCheck, Sparkles, Users } from 'lucide-react'
import type { MedicalRecord, User } from '../../types'
import { api } from '../../services/api'
import { useResource } from '../../hooks/useResource'
import { Badge, Card, EmptyState, Notice, PageTitle, SearchBox, StatCard } from '../../components/ui'

type PatientWithRecords = User & { records?: MedicalRecord[]; city?: string; age?: number }

export function DoctorDashboard() {
  const { data, loading, error } = useResource(() => api.dashboard('doctor'))
  const { data: patients } = useResource(() => api.patients())
  return <><PageTitle eyebrow="CLINICIAN WORKSPACE" title="Your patient workspace." description="A focused view of the records patients have chosen to share with you." action={<Link className="button button-primary" to="/doctor/patients"><Users size={16} /> View patients</Link>} />{error && <Notice tone="red">{error}</Notice>}<div className="stats-grid"><StatCard label="Authorized patients" value={loading ? '…' : String(data?.authorized_patient_count ?? patients?.length ?? '—')} note="Active patient-granted access" icon={Users} /><StatCard label="Reports reviewed" value={loading ? '…' : String(data?.reports_reviewed ?? '—')} note="In this workspace" icon={FileText} tone="teal" /><StatCard label="Recent activity" value={String(data?.recent_activity?.length ?? '—')} note="Events in your care workspace" icon={ShieldCheck} tone="violet" /><StatCard label="Access model" value="Patient-led" note="Permission verified per request" icon={ShieldCheck} tone="amber" /></div><div className="doctor-dashboard-grid"><Card><div className="card-heading"><div><h2>Patients who shared with you</h2><p>Only patients with active access appear here.</p></div><Link className="text-link" to="/doctor/patients">All patients <ArrowRight size={15} /></Link></div>{patients?.length ? <div className="patient-preview-list">{patients.slice(0, 4).map(patient => <Link className="patient-preview-row" key={patient.id} to={`/doctor/patients/${patient.id}`}><span className="avatar avatar-patient">{patient.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span><span><b>{patient.name}</b><small>{patient.email}</small></span><Badge tone="green">Access active</Badge><ArrowRight size={15} /></Link>)}</div> : <EmptyState title="No shared patients yet" text="Patients who grant access will appear in this list." />}</Card><Card className="doctor-context-card"><span className="doctor-context-icon"><ShieldCheck size={20} /></span><span className="eyebrow">PATIENT-CONTROLLED ACCESS</span><h2>Shared means shared with you.</h2><p>Patient access is validated by the backend on every protected request. Revoked or expired access cannot retrieve private reports.</p><div className="context-check"><i /> Only active grants</div><div className="context-check"><i /> No public patient directory</div></Card></div><RecentActivity events={data?.recent_activity ?? []} /></>
}

export function DoctorPatients() {
  const { data, loading, error } = useResource(() => api.patients())
  const [search, setSearch] = useState('')
  const patients = useMemo(() => (data ?? []).filter(patient => `${patient.name} ${patient.email}`.toLowerCase().includes(search.toLowerCase())), [data, search])
  return <><PageTitle eyebrow="PATIENT SHARING" title="My patients" description="Patients with current, active permission to share records with you." /><Card className="table-card"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search shared patients..." /><span className="filter-helper"><ShieldCheck size={15} /> Active access only</span></div>{error && <Notice tone="red">{error}</Notice>}{loading ? <div className="loading-line" /> : patients.length ? <div className="responsive-table"><table><thead><tr><th>Patient</th><th>Email</th><th>Access</th><th /></tr></thead><tbody>{patients.map(patient => <tr key={patient.id}><td><Link className="table-primary" to={`/doctor/patients/${patient.id}`}><span className="avatar avatar-patient table-avatar">{patient.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span>{patient.name}</Link></td><td>{patient.email}</td><td><Badge tone="green">Granted</Badge></td><td><Link className="table-open" aria-label={`View ${patient.name}`} to={`/doctor/patients/${patient.id}`}><ArrowUpRight size={16} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title={search ? 'No patients found' : 'No shared patients yet'} text={search ? 'Try another search.' : 'Patients will appear here after they grant access.'} />}</Card><Notice>Only active, unexpired patient grants are returned by this endpoint. Patient permissions are checked again for every detail and report request.</Notice></>
}

export function DoctorPatientDetail() {
  const { patientId = '' } = useParams()
  const { data, loading, error } = useResource(() => api.patientDetail(patientId), [patientId])
  if (loading) return <PageTitle title="Loading patient…" />
  if (error || !data) return <><Link className="back-link" to="/doctor/patients"><ArrowLeft size={15} /> Back to patients</Link><Notice tone="red">{error || 'Patient not available.'} Access may have been revoked or expired.</Notice></>
  const patient = data as PatientWithRecords
  const reports = patient.records ?? []
  return <><Link className="back-link" to="/doctor/patients"><ArrowLeft size={15} /> Back to patients</Link><PageTitle eyebrow="AUTHORIZED PATIENT" title={patient.name} description="Details and reports shared through active patient permission." /><div className="patient-detail-summary"><Card className="patient-profile-summary"><span className="patient-profile-avatar">{patient.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span><div><h2>{patient.name}</h2><p>{patient.email}</p><Badge tone="green">Active access</Badge></div><div className="patient-summary-meta"><span>Patient record</span><b>{patient.id}</b></div></Card><Card className="patient-access-note"><ShieldCheck size={20} /><div><b>Permission verified</b><p>This patient’s current access is required for every report view.</p></div></Card></div><Card className="table-card"><div className="card-heading"><div><h2>Shared medical records</h2><p>Only records available under this active grant are shown.</p></div></div>{reports.length ? <div className="record-list">{reports.map(report => <Link key={report.id} className="record-row" to={`/doctor/records/${report.id}`}><span className="record-icon"><FileText size={17} /></span><span className="record-row-info"><b>{report.name}</b><small>{report.category} <span>·</span> {report.reportDate}</small></span><Badge tone="green">{report.status}</Badge><ArrowRight size={16} /></Link>)}</div> : <EmptyState title="No shared reports" text="This patient hasn’t shared any records available to this account." />}</Card></>
}

export function DoctorRecordDetail() {
  const { recordId = '' } = useParams()
  const { data, loading, error } = useResource(() => api.record(recordId), [recordId])
  if (loading) return <PageTitle title="Loading report…" />
  if (error || !data) return <><Link className="back-link" to="/doctor/patients"><ArrowLeft size={15} /> Back to patients</Link><Notice tone="red">{error || 'Report not available.'} The patient may have changed access permissions.</Notice></>
  return <><Link className="back-link" to="/doctor/patients"><ArrowLeft size={15} /> Back to patients</Link><PageTitle eyebrow="PATIENT-SHARED REPORT" title={data.name} description={`${data.category} · ${data.provider}`} /><div className="detail-layout"><Card className="report-preview"><div className="report-preview-head"><span className="report-doc-icon"><FileText size={24} /></span><div><strong>{data.name}</strong><small>Shared report preview</small></div><Badge tone="green">{data.status}</Badge></div><div className="paper-preview"><div className="paper-brand"><FileText size={16} /> SHARED RECORD</div><div className="paper-rule" /><div className="paper-title">{data.name}</div><div className="paper-subtitle">{data.provider} · {data.reportDate}</div><div className="paper-rule" /><p>{data.summary}</p>{data.parameters.map(parameter => <div key={parameter.name} className="paper-row"><span>{parameter.name}</span><b>{parameter.value} {parameter.unit}</b></div>)}<div className="paper-foot">Fictional example content — not a real medical report</div></div></Card><div className="detail-side"><Card><div className="card-heading"><div><h2>AI summary preview</h2><p>Example interface only</p></div><span className="ai-preview-icon"><SparkleIcon /></span></div><p className="ai-preview-copy">This sample record includes {data.parameters.length} example field{data.parameters.length === 1 ? '' : 's'}. Review the original report with the patient and use your clinical judgment.</p><Notice tone="amber">No AI analysis is connected. This is placeholder copy, not a medical summary.</Notice></Card><Card><h2 className="side-heading">Report details</h2><InfoRow label="Report date" value={data.reportDate} /><InfoRow label="Category" value={data.category} /><InfoRow label="Provider" value={data.provider} /></Card></div></div></>
}

function RecentActivity({ events }: { events: NonNullable<Awaited<ReturnType<typeof api.dashboard>>['recent_activity']> }) {
  return <Card className="recent-records-card"><div className="card-heading"><div><h2>Recent activity</h2><p>Audit events in your workspace</p></div></div>{events.length ? <div className="activity-list">{events.slice(0, 4).map(event => <div key={event.id} className="activity-item"><span className="activity-icon"><FileText size={15} /></span><div><strong>{event.action}</strong><p>{event.target}</p><small>{event.time}</small></div></div>)}</div> : <EmptyState title="No recent events" text="Workspace activity will appear here." />}</Card>
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="info-row"><span>{label}</span><b>{value}</b></div>
}

function SparkleIcon() {
  return <Sparkles size={16} />
}
