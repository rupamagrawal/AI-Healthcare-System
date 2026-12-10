import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, Clock3, FilePlus2, FileText, HeartPulse, MessageCircle, MoreHorizontal, Send, ShieldCheck, Sparkles, Stethoscope, UploadCloud, X } from 'lucide-react'
import type { AccessGrant, ChatMessage, MedicalRecord } from '../../types'
import { api } from '../../services/api'
import { useResource } from '../../hooks/useResource'
import { TrendChart } from '../../components/Charts'
import { Badge, Button, Card, EmptyState, Field, Modal, Notice, PageTitle, SearchBox, Select, StatCard } from '../../components/ui'

export function PatientDashboard() {
  const { data, loading, error } = useResource(() => api.dashboard('patient'))
  const records = data?.recent_reports ?? []
  return <><PageTitle eyebrow="PATIENT WORKSPACE" title="Your health, at a glance." description="A clear home for the details that make up your health story." action={<Link className="button button-primary" to="/patient/upload"><FilePlus2 size={16} /> Add a report</Link>} />
    {error && <Notice tone="red">Dashboard data couldn’t load: {error}</Notice>}
    {loading ? <LoadingGrid /> : <div className="stats-grid"><StatCard label="Medical records" value={String(data?.total_records ?? '—')} note="In your health timeline" icon={FileText} /><StatCard label="Recently added" value={String(records.length)} note="Latest records shared with you" icon={Clock3} tone="teal" /><StatCard label="Care team access" value={String(data?.doctor_access_count ?? '—')} note="You control this access" icon={ShieldCheck} tone="violet" /><StatCard label="Health categories" value={String(new Set(records.map(r => r.category)).size || '—')} note="Across your records" icon={Activity} tone="amber" /></div>}
    <div className="dashboard-grid"><Card className="chart-card"><div className="card-heading"><div><h2>Health trends</h2><p>Illustrative example values · not clinical analysis</p></div><span className="chart-range">Sample view <ChevronRight size={14} /></span></div><TrendChart /><div className="chart-legend"><span><i className="legend-blue" />Vitamin D (ng/mL)</span><span><i className="legend-teal" />Hemoglobin (g/dL)</span></div></Card><Card className="activity-card"><div className="card-heading"><div><h2>Recent activity</h2><p>Account and sharing changes</p></div><MoreHorizontal size={19} className="muted-icon" /></div><div className="activity-list">{data?.recent_activity?.length ? data.recent_activity.slice(0, 4).map((event, index) => <div className="activity-item" key={event.id}><span className={`activity-icon activity-${index}`}><Activity size={15} /></span><div><strong>{event.message}</strong><small>{event.time}</small></div></div>) : <EmptyState title="No recent activity" text="Workspace events will appear here as you use the app." />}</div></Card></div>
    <Card className="recent-records-card"><div className="card-heading"><div><h2>Recent records</h2><p>Keep up with the latest additions to your timeline.</p></div><Link className="text-link" to="/patient/records">View all <ArrowRight size={15} /></Link></div>{loading ? <div className="loading-line" /> : records.length ? <div className="record-list">{records.slice(0, 4).map(record => <RecordRow key={record.id} record={record} />)}</div> : <EmptyState title="No records yet" text="Add a report to begin building your health timeline." action={<Link className="button button-secondary" to="/patient/upload">Upload a report</Link>} />}</Card>
    <div className="quick-actions"><div><span className="eyebrow">KEEP THINGS MOVING</span><h2>What would you like to do?</h2></div><Link to="/patient/upload" className="quick-action"><span className="quick-icon blue"><FilePlus2 size={19} /></span><span><b>Add a report</b><small>Bring a health document together</small></span><ArrowUpRight size={17} /></Link><Link to="/patient/comparison" className="quick-action"><span className="quick-icon teal"><Activity size={19} /></span><span><b>Compare reports</b><small>Review your history over time</small></span><ArrowUpRight size={17} /></Link><Link to="/patient/access" className="quick-action"><span className="quick-icon violet"><ShieldCheck size={19} /></span><span><b>Manage access</b><small>Choose who can view records</small></span><ArrowUpRight size={17} /></Link></div>
  </>
}

export function PatientProfile({ onNotify }: { onNotify: (message: string, type?: 'success' | 'error') => void }) {
  const { data, loading, error, reload } = useResource(() => api.patientProfile())
  const [form, setForm] = useState({ name: '', email: '', city: '', phone: '', date_of_birth: '' })
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (data) setForm({ name: data.name ?? '', email: data.email ?? '', city: data.city ?? '', phone: data.phone ?? '', date_of_birth: data.date_of_birth ?? '' })
  }, [data])
  const update = (key: keyof typeof form, value: string) => setForm(prev => ({ ...prev, [key]: value }))
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try { await api.updateProfile(form); await reload(); onNotify('Profile changes saved.') }
    catch (reason) { onNotify(reason instanceof Error ? `Could not save profile: ${reason.message}` : 'Could not save profile.', 'error') }
    finally { setSaving(false) }
  }
  return <><PageTitle eyebrow="YOUR ACCOUNT" title="Personal profile" description="Keep the basics up to date. You decide what to share." /><div className="profile-layout"><Card className="profile-card">{error && <Notice tone="red">{error}</Notice>}{loading ? <div className="loading-line" /> : <form onSubmit={save} className="profile-form"><div className="profile-form-head"><span className="profile-large-avatar">AM</span><div><h2>Profile details</h2><p>Only include information you’re comfortable sharing.</p></div></div><div className="form-grid"><Field label="Full name"><input required value={form.name} onChange={e => update('name', e.target.value)} /></Field><Field label="Email address"><input type="email" required value={form.email} onChange={e => update('email', e.target.value)} /></Field><Field label="City"><input value={form.city} onChange={e => update('city', e.target.value)} placeholder="City, State" /></Field><Field label="Phone number (optional)"><input value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="Add a contact number" /></Field><Field label="Date of birth (optional)"><><input type="date" max={getLocalToday()} value={form.date_of_birth} onChange={e => update('date_of_birth', e.target.value)} /><small className="field-hint">Choose today or an earlier date.</small></></Field></div><div className="form-actions"><Button type="button" variant="secondary" onClick={() => { if (data) { setForm({ name: data.name ?? '', email: data.email ?? '', city: data.city ?? '', phone: data.phone ?? '', date_of_birth: data.date_of_birth ?? '' }); onNotify('Unsaved changes discarded.') } }}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'} <Check size={15} /></Button></div></form>}</Card><div className="profile-side"><Card className="profile-side-card"><span className="side-card-icon"><ShieldCheck size={19} /></span><h3>Your information, your choice</h3><p>Only share records when you choose to. You can review or revoke doctor access at any time.</p><Link className="text-link" to="/patient/access">Manage access <ArrowRight size={15} /></Link></Card><Card className="profile-side-card"><span className="side-card-icon teal"><HeartPulse size={19} /></span><h3>Account preferences</h3><p>Sign-in and security settings are managed by your account provider.</p><span className="muted-text">Coming soon</span></Card></div></div></>
}

export function PatientRecords() {
  const { data, loading, error } = useResource(() => api.records())
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [sort, setSort] = useState('Newest first')
  const categories = ['All categories', ...new Set((data ?? []).map(record => record.category))]
  const filtered = useMemo(() => (data ?? []).filter(record => (category === 'All categories' || record.category === category) && `${record.name} ${record.category} ${record.provider}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'Newest first' ? b.reportDate.localeCompare(a.reportDate) : a.reportDate.localeCompare(b.reportDate)), [data, category, search, sort])
  return <><PageTitle eyebrow="YOUR HEALTH TIMELINE" title="Medical records" description="A searchable home for the documents you’ve brought together." action={<Link className="button button-primary" to="/patient/upload"><FilePlus2 size={16} /> Add a report</Link>} /><Card className="table-card"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search reports, providers..." /><Select value={category} onChange={setCategory} options={categories} label="Filter by category" /><Select value={sort} onChange={setSort} options={['Newest first', 'Oldest first']} label="Sort records" /></div>{error && <Notice tone="red">{error}</Notice>}{loading ? <div className="loading-line" /> : filtered.length ? <div className="responsive-table"><table><thead><tr><th>Report</th><th>Category</th><th>Report date</th><th>Added</th><th>Status</th><th /></tr></thead><tbody>{filtered.map(record => <tr key={record.id}><td><Link className="table-primary" to={`/patient/records/${record.id}`}><span className="table-file-icon"><FileText size={16} /></span>{record.name}</Link></td><td>{record.category}</td><td>{formatDate(record.reportDate)}</td><td>{formatDate(record.uploadDate)}</td><td><Badge tone={record.status === 'Ready' ? 'green' : 'amber'}>{record.status}</Badge></td><td><Link className="table-open" to={`/patient/records/${record.id}`} aria-label={`Open ${record.name}`}><ChevronRight size={17} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title="No matching reports" text="Try another search or clear the category filter." action={<Button variant="secondary" onClick={() => { setSearch(''); setCategory('All categories') }}>Clear filters</Button>} />}</Card><div className="records-note"><ShieldCheck size={16} /> Your records are only visible to clinicians when you grant access.</div></>
}

export function PatientRecordDetail() {
  const { recordId = '' } = useParams()
  const { data: record, loading, error } = useResource(() => api.record(recordId), [recordId])
  if (loading) return <PageTitle title="Loading report…" />
  if (error || !record) return <><Link className="back-link" to="/patient/records"><ArrowLeft size={15} /> Back to records</Link><Notice tone="red">{error || 'This report could not be found.'}</Notice></>
  return <><Link className="back-link" to="/patient/records"><ArrowLeft size={15} /> Back to records</Link><PageTitle eyebrow="MEDICAL RECORD" title={record.name} description={`${record.category} · ${record.provider}`} action={<div className="detail-actions"><Link className="button button-secondary" to="/patient/comparison"><Activity size={16} /> Compare</Link><Link className="button button-primary" to="/patient/assistant"><MessageCircle size={16} /> Ask about a report</Link></div>} /><div className="detail-layout"><Card className="report-preview"><div className="report-preview-head"><span className="report-doc-icon"><FileText size={24} /></span><div><strong>{record.name}</strong><small>Report preview · metadata only</small></div><Badge tone="green">{record.status}</Badge></div><div className="paper-preview"><div className="paper-brand"><HeartPulse size={17} /><span>CARE RECORD</span></div><div className="paper-rule" /><div className="paper-title">{record.name}</div><div className="paper-subtitle">{record.provider} · {formatDate(record.reportDate)}</div><div className="paper-rule" /><p>{record.summary}</p>{record.parameters.map(param => <div className="paper-row" key={param.name}><span>{param.name}</span><b>{param.value} {param.unit}</b></div>)}<div className="paper-foot">Fictional example content — not a real medical report</div></div></Card><div className="detail-side"><Card><div className="card-heading"><div><h2>Report details</h2><p>Document information</p></div></div><InfoRow label="Category" value={record.category} /><InfoRow label="Report date" value={formatDate(record.reportDate)} /><InfoRow label="Added on" value={formatDate(record.uploadDate)} /><InfoRow label="Provider" value={record.provider} /></Card><Notice>This preview contains fictional sample data for demonstration only. It is not a medical interpretation.</Notice></div></div></>
}

export function PatientUpload({ onNotify }: { onNotify: (message: string, type?: 'success' | 'error') => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Lab results')
  const [reportDate, setReportDate] = useState('')
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const selectFile = (selected?: File) => {
    setError('')
    if (!selected) return
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
    if (!allowed.includes(selected.type)) { setError('Choose a PDF, PNG, JPG or WebP file.'); return }
    if (selected.size > 15 * 1024 * 1024) { setError('This file is larger than the 15 MB upload limit.'); return }
    setFile(selected)
    if (!name) setName(selected.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '))
    setDone(false)
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) { setError('Choose a file before uploading.'); return }
    if (!name.trim() || !reportDate) { setError('Add a report name and report date.'); return }
    setBusy(true); setError('')
    const body = new FormData()
    body.append('file', file)
    body.append('name', prefixedCategoryName(name, category))
    body.append('category', category)
    body.append('report_date', reportDate)
    try { await api.uploadRecord(body); setDone(true); setFile(null); onNotify('Report added to your records.') }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'The upload could not be completed.') }
    finally { setBusy(false) }
  }
  return <><PageTitle eyebrow="ADD TO YOUR TIMELINE" title="Upload a report" description="Bring a health document together with your other records." /><div className="upload-layout"><Card className="upload-card"><form onSubmit={submit}><div className={`drop-zone ${dragging ? 'drop-zone-active' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); selectFile(e.dataTransfer.files[0]) }}><input ref={inputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp" className="sr-only" onChange={e => selectFile(e.target.files?.[0])} /><span className="drop-icon"><UploadCloud size={23} /></span><h3>Drop your file here</h3><p>or <button type="button" className="inline-link" onClick={() => inputRef.current?.click()}>browse files</button> from your device</p><small>PDF, PNG, JPG or WebP · up to 15 MB</small></div>{file && <div className="selected-file"><span className="file-selected-icon"><FileText size={18} /></span><span><b>{category}: {file.name}</b><small>{formatSize(file.size)}</small></span><button type="button" aria-label="Remove selected file" onClick={() => setFile(null)}><X size={17} /></button></div>}<div className="form-grid upload-fields"><Field label="Report name"><><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Annual wellness panel" required /><small className="field-hint">Saved as “{prefixedCategoryName(name || 'Report', category)}”.</small></></Field><Field label="Category"><select value={category} onChange={e => setCategory(e.target.value)}>{['Lab results', 'Imaging', 'Visit notes', 'Prescriptions', 'Other'].map(v => <option key={v}>{v}</option>)}</select></Field><Field label="Report date"><input type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} required /></Field></div>{error && <Notice tone="red">{error}</Notice>}{done && <Notice tone="green">Your report was uploaded successfully.</Notice>}<div className="form-actions"><Link className="button button-secondary" to="/patient/records">Cancel</Link><Button type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Upload report'} <ArrowRight size={15} /></Button></div></form></Card><div className="upload-aside"><div className="upload-aside-icon"><ShieldCheck size={20} /></div><h3>About your upload</h3><p>Your document is sent to the configured backend and stored locally by this development app. Use fictional files only.</p><div className="upload-tip"><Check size={15} /> PDF and common image formats</div><div className="upload-tip"><Check size={15} /> 15 MB maximum file size</div><div className="upload-tip"><Check size={15} /> Access stays under your control</div><Notice tone="amber">This prototype has no cloud storage or report analysis.</Notice></div></div></>
}

const firstReply = 'I can help explain general terms and help you prepare questions for your care team. I can’t diagnose or recommend treatment. Which part of the report would you like to understand?'
const respond = (message: string) => {
  const lower = message.toLowerCase()
  if (lower.includes('vitamin d')) return 'Vitamin D is a nutrient that helps the body use calcium. Your report’s sample value is shown for demonstration only. A clinician can interpret any real result in your personal context.'
  if (lower.includes('cholesterol')) return 'A lipid panel measures different kinds of fats in blood. The numbers shown in this prototype are fictional and should not be used to guide health decisions. Your clinician can explain what real results mean for you.'
  if (lower.includes('compare') || lower.includes('change')) return 'You can view the comparison page to see how fictional sample values are laid out over time. Changes in real results need clinical context—consider discussing them with your care team.'
  return firstReply
}

export function PatientAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 'welcome', role: 'assistant', content: 'Hi Aarav. I can help explain general report terminology and suggest questions for your clinician. What would you like to explore?', time: 'Now' }])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const send = (content = text) => {
    const trimmed = content.trim()
    if (!trimmed || busy) return
    setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'user', content: trimmed, time: 'Now' }])
    setText(''); setBusy(true)
    window.setTimeout(() => {
      setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'assistant', content: respond(trimmed), time: 'Now' }])
      setBusy(false)
    }, 650)
  }
  return <><PageTitle eyebrow="REPORT ASSISTANT" title="A little more clarity." description="Explore general explanations and plan a better conversation with your clinician." /><div className="assistant-layout"><Card className="chat-card"><div className="chat-top"><div className="assistant-avatar"><Sparkles size={17} /></div><div><b>Carefolio assistant</b><small><span className="online-dot" /> Simulated experience</small></div><button className="icon-button" aria-label="More options"><MoreHorizontal size={19} /></button></div><div className="chat-messages">{messages.map(message => <div className={`chat-message ${message.role}`} key={message.id}>{message.role === 'assistant' && <span className="assistant-mini"><Sparkles size={13} /></span>}<div className="message-bubble">{message.content}<small>{message.time}</small></div></div>)}{busy && <div className="chat-message assistant"><span className="assistant-mini"><Sparkles size={13} /></span><div className="typing-indicator"><i /><i /><i /></div></div>}</div><div className="suggested-prompts"><span>Try asking</span>{['What does vitamin D measure?', 'Help me prepare questions', 'How do I compare reports?'].map(prompt => <button key={prompt} onClick={() => send(prompt)}>{prompt}</button>)}</div><form className="chat-input" onSubmit={e => { e.preventDefault(); send() }}><input aria-label="Ask a question" value={text} onChange={e => setText(e.target.value)} placeholder="Ask a general question…" /><Button type="submit" disabled={!text.trim() || busy} aria-label="Send message"><Send size={17} /></Button></form></Card><aside className="assistant-aside"><div className="assistant-aside-icon"><Sparkles size={19} /></div><span className="eyebrow">A HELPFUL STARTING POINT</span><h3>Make space for the right questions.</h3><p>Use this simulated assistant to explore general terms in a sample report. It is not connected to AI or your medical records.</p><div className="assistant-resource"><span><FileText size={16} /></span><div><b>Annual wellness panel</b><small>Fictional sample report</small></div><Link to="/patient/records/r-104" aria-label="View sample report"><ArrowUpRight size={16} /></Link></div><div className="medical-disclaimer"><ShieldCheck size={16} /><span>AI responses are simulated for this prototype. This is not medical advice.</span></div></aside></div></>
}

export function PatientComparison() {
  const { data, loading, error } = useResource(() => api.records())
  const available = (data ?? []).filter(record => record.parameters.length)
  const [firstId, setFirst] = useState('')
  const [secondId, setSecond] = useState('')
  const first = available.find(item => item.id === firstId) ?? available[0]
  const second = available.find(item => item.id === secondId) ?? available[1]
  const params = first && second ? first.parameters.map(a => ({ a, b: second.parameters.find(value => value.name === a.name) })).filter(row => row.b) : []
  return <><PageTitle eyebrow="YOUR HEALTH OVER TIME" title="Compare reports" description="Review sample values from two reports side by side." /><Notice>Comparison values are shown as provided; differences are not a diagnosis or clinical interpretation.</Notice><Card className="comparison-card"><div className="compare-selectors"><Field label="Earlier report"><select value={first?.id ?? ''} onChange={e => setFirst(e.target.value)}>{available.map(item => <option key={item.id} value={item.id}>{item.name} · {formatDate(item.reportDate)}</option>)}</select></Field><span className="compare-arrow"><ArrowRight size={17} /></span><Field label="Later report"><select value={second?.id ?? ''} onChange={e => setSecond(e.target.value)}>{available.map(item => <option key={item.id} value={item.id}>{item.name} · {formatDate(item.reportDate)}</option>)}</select></Field></div>{error && <Notice tone="red">{error}</Notice>}{loading ? <div className="loading-line" /> : params.length ? <div className="responsive-table comparison-table"><table><thead><tr><th>Parameter</th><th>{formatDate(first.reportDate)}</th><th>{formatDate(second.reportDate)}</th><th>Change</th><th>Reference</th></tr></thead><tbody>{params.map(({ a, b }) => <tr key={a.name}><td><b>{a.name}</b></td><td>{a.value} <span>{a.unit}</span></td><td>{b!.value} <span>{b!.unit}</span></td><td><span className={a.value === b!.value ? 'change-flat' : 'change-neutral'}>{a.value === b!.value ? 'No change' : `${b!.value > a.value ? '+' : ''}${Number((b!.value - a.value).toFixed(1))} ${a.unit}`}</span></td><td>{a.reference}</td></tr>)}</tbody></table></div> : <EmptyState title="Not enough sample data" text="Two reports with matching parameters are needed to compare." />}</Card><div className="comparison-insight"><div className="insight-icon"><Sparkles size={18} /></div><div><span className="eyebrow">DEMO NOTE</span><h3>A side-by-side view, not a medical conclusion.</h3><p>This prototype displays matching sample fields when available. It does not interpret real results; ask a clinician about changes in your health history.</p></div></div><Card className="comparison-chart"><div className="card-heading"><div><h2>Illustrative trend view</h2><p>Sample values · not derived from your reports</p></div><Badge tone="blue">Demo visualization</Badge></div><TrendChart compact /></Card></>
}

export function PatientAccess({ onNotify }: { onNotify: (message: string, type?: 'success' | 'error') => void }) {
  const grants = useResource(() => api.grants())
  const doctors = useResource(() => api.doctors())
  const [confirming, setConfirming] = useState<AccessGrant | null>(null)
  const [selectedDoctor, setSelectedDoctor] = useState('')
  const [busy, setBusy] = useState(false)
  const granted = grants.data?.filter(grant => grant.status === 'Granted') ?? []
  const doctorById = new Map((doctors.data ?? []).map(doctor => [doctor.id, doctor]))
  const grant = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedDoctor) return
    setBusy(true)
    try { await api.grantAccess(selectedDoctor); await grants.reload(); onNotify('Doctor access was granted.') }
    catch (reason) { onNotify(reason instanceof Error ? `Could not grant access: ${reason.message}` : 'Could not grant access.', 'error') }
    finally { setBusy(false) }
  }
  const revoke = async () => {
    if (!confirming) return
    setBusy(true)
    try { await api.revokeAccess(confirming.id); await grants.reload(); onNotify('Doctor access was revoked.') }
    catch (reason) { onNotify(reason instanceof Error ? `Could not revoke access: ${reason.message}` : 'Could not revoke access.', 'error') }
    finally { setBusy(false); setConfirming(null) }
  }
  return <><PageTitle eyebrow="YOUR SHARING PREFERENCES" title="Doctor access" description="You decide which clinicians can view the records you share." /><Notice>Permissions are checked by the backend on every protected patient-record request. Revoke access here at any time.</Notice><Card className="access-summary"><div className="access-summary-icon"><ShieldCheck size={20} /></div><div><b>{grants.loading ? '…' : granted.length} active {granted.length === 1 ? 'clinician' : 'clinicians'}</b><small>Only active permissions can view your shared records</small></div><span className="access-status"><i /> Access controls active</span></Card><div className="access-layout"><Card className="access-list-card"><div className="card-heading"><div><h2>People with access</h2><p>Review and update your sharing preferences.</p></div></div>{grants.error && <Notice tone="red">{grants.error}</Notice>}{grants.loading ? <div className="loading-line" /> : grants.data?.length ? grants.data.map(item => { const doctor = doctorById.get(item.doctorId); return <div className="access-doctor" key={item.id}><span className="doctor-avatar">{doctor?.name.split(' ').map(part => part[0]).slice(0, 2).join('') ?? 'DR'}</span><div className="access-doctor-info"><b>{doctor?.name ?? 'Care clinician'}</b><small>{doctor?.specialty ?? 'Healthcare professional'}{doctor?.organization ? ` · ${doctor.organization}` : ''}</small><small>Granted {formatDate(item.grantedAt)} · Expires {formatDate(item.expiresAt)}</small></div><Badge tone={item.status === 'Granted' ? 'green' : 'neutral'}>{item.status}</Badge>{item.status === 'Granted' && <Button variant="secondary" onClick={() => setConfirming(item)}>Revoke</Button>}</div> }) : <EmptyState title="No access grants yet" text="When you grant access to a clinician, they’ll appear here." />}</Card><Card className="grant-card"><span className="grant-icon"><Stethoscope size={19} /></span><h2>Share with a clinician</h2><p>Grant a doctor access to your records. You can revoke this permission at any time.</p><form onSubmit={grant}><Field label="Choose a doctor"><select value={selectedDoctor} onChange={e => setSelectedDoctor(e.target.value)} required><option value="">Select a doctor</option>{(doctors.data ?? []).map(doctor => <option key={doctor.id} value={doctor.id}>{doctor.name} · {doctor.email}</option>)}</select></Field><Button type="submit" disabled={busy || doctors.loading || !selectedDoctor}>{busy ? 'Saving…' : 'Grant access'} <ArrowRight size={15} /></Button></form><small>Access is tied to your account and can be changed here.</small></Card></div>{confirming && <Modal title="Revoke doctor access?" text="This clinician will no longer be able to access records covered by this permission." confirmText={busy ? 'Revoking…' : 'Revoke access'} onCancel={() => setConfirming(null)} onConfirm={revoke} />}</>
}

function RecordRow({ record }: { record: MedicalRecord }) {
  return <Link to={`/patient/records/${record.id}`} className="record-row"><span className="record-icon"><FileText size={17} /></span><span className="record-row-info"><b>{record.name}</b><small>{record.category} <span>·</span> {formatDate(record.reportDate)}</small></span><Badge tone={record.status === 'Ready' ? 'green' : 'amber'}>{record.status}</Badge><ChevronRight size={16} className="record-chevron" /></Link>
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="info-row"><span>{label}</span><b>{value}</b></div>
}

function LoadingGrid() {
  return <div className="stats-grid">{[1, 2, 3, 4].map(key => <Card className="skeleton-card" key={key}><span /><i /><small /></Card>)}</div>
}

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function getLocalToday() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function prefixedCategoryName(name: string, category: string) {
  const trimmedName = name.trim()
  return trimmedName.toLocaleLowerCase().startsWith(`${category.toLocaleLowerCase()}:`)
    ? trimmedName
    : `${category}: ${trimmedName}`
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
