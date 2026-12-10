import { useMemo, useState } from 'react'
import { ArrowDownUp, ArrowUpRight, Users } from 'lucide-react'
import type { AuditLog, User } from '../../types'
import { api } from '../../services/api'
import { useResource } from '../../hooks/useResource'
import { Badge, Button, Card, EmptyState, Modal, Notice, PageTitle, SearchBox, Select, StatCard } from '../../components/ui'

export function AdminDashboard() {
  const { data, loading, error } = useResource(() => api.dashboard('admin'))
  const people = data?.recent_activity ?? []
  return <><PageTitle eyebrow="ADMINISTRATION" title="Workspace overview" description="A high-level view of accounts and platform activity." action={<a className="button button-secondary" href="/admin/activity">View activity log <ArrowUpRight size={15} /></a>} />{error && <Notice tone="red">{error}</Notice>}<div className="stats-grid"><StatCard label="Total users" value={loading ? '…' : String(data?.total_users ?? '—')} note="Registered accounts" icon={Users} /><StatCard label="Patients" value={loading ? '…' : String(data?.total_patients ?? '—')} note="Patient accounts" icon={Users} tone="teal" /><StatCard label="Doctors" value={loading ? '…' : String(data?.total_doctors ?? '—')} note="Clinician accounts" icon={Users} tone="violet" /><StatCard label="Active accounts" value={loading ? '…' : String(data?.active_users ?? '—')} note="Currently enabled" icon={Users} tone="amber" /></div><div className="admin-dashboard-grid"><Card><div className="card-heading"><div><h2>Recent platform activity</h2><p>Administrative events only; private report contents are excluded.</p></div><a className="text-link" href="/admin/activity">View all <ArrowUpRight size={15} /></a></div>{people.length ? <AuditRows events={people.slice(0, 5)} /> : <EmptyState title="No activity yet" text="Account-level audit events will appear here." />}</Card><Card className="admin-privacy-card"><div className="admin-privacy-icon"><span>◎</span></div><span className="eyebrow">PRIVACY BY DEFAULT</span><h2>Admin views stay high-level.</h2><p>User management and activity pages do not expose medical report content.</p><div className="privacy-separation"><span>Account metadata</span><i /><span>Separate from patient records</span></div></Card></div></>
}

export function AdminUsers({ onNotify }: { onNotify: (message: string, type?: 'success' | 'error') => void }) {
  const { data, loading, error, reload } = useResource(() => api.users())
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('All roles')
  const [status, setStatus] = useState('All statuses')
  const [sort, setSort] = useState('Name A–Z')
  const [target, setTarget] = useState<User | null>(null)
  const [busy, setBusy] = useState(false)
  const filtered = useMemo(() => (data ?? []).filter(user => (role === 'All roles' || user.role === role.toLowerCase()) && (status === 'All statuses' || user.status === status) && `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'Name A–Z' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)), [data, role, status, search, sort])
  const changeStatus = async () => {
    if (!target) return
    const newStatus = target.status === 'Active' ? 'Inactive' : 'Active'
    setBusy(true)
    try { await api.setUserStatus(target.id, newStatus); await reload(); onNotify(`${target.name} is now ${newStatus.toLowerCase()}.`) }
    catch (reason) { onNotify(reason instanceof Error ? `Could not update account: ${reason.message}` : 'Could not update account.', 'error') }
    finally { setBusy(false); setTarget(null) }
  }
  return <><PageTitle eyebrow="ACCOUNT DIRECTORY" title="User management" description="Review and manage account access. Medical records are never shown here." /><Card className="table-card"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search users..." /><Select value={role} onChange={setRole} options={['All roles', 'Patient', 'Doctor', 'Admin']} label="Filter by role" /><Select value={status} onChange={setStatus} options={['All statuses', 'Active', 'Inactive']} label="Filter by status" /><Select value={sort} onChange={setSort} options={['Name A–Z', 'Name Z–A']} label="Sort users" /></div>{error && <Notice tone="red">{error}</Notice>}{loading ? <div className="loading-line" /> : filtered.length ? <div className="responsive-table"><table><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Account ID</th><th>Action</th></tr></thead><tbody>{filtered.map(user => <tr key={user.id}><td><div className="user-cell"><span className={`avatar avatar-${user.role}`}>{user.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span><span><b>{user.name}</b><small>{user.email}</small></span></div></td><td><span className="role-text">{capitalize(user.role)}</span></td><td><Badge tone={user.status === 'Active' ? 'green' : 'neutral'}>{user.status}</Badge></td><td className="account-id">{user.id}</td><td><Button className="table-action-button" variant={user.status === 'Active' ? 'secondary' : 'primary'} onClick={() => setTarget(user)}>{user.status === 'Active' ? 'Deactivate' : 'Activate'}</Button></td></tr>)}</tbody></table></div> : <EmptyState title="No users found" text="Try a different search or clear your filters." action={<Button variant="secondary" onClick={() => { setSearch(''); setRole('All roles'); setStatus('All statuses') }}>Clear filters</Button>} />}</Card>{target && <Modal title={`${target.status === 'Active' ? 'Deactivate' : 'Activate'} this account?`} text={`${target.name} will ${target.status === 'Active' ? 'lose access to' : 'regain access to'} the application. This action is recorded in the audit log.`} confirmText={busy ? 'Saving…' : target.status === 'Active' ? 'Deactivate account' : 'Activate account'} onConfirm={changeStatus} onCancel={() => setTarget(null)} />}</>
}

export function AdminActivity() {
  const { data, loading, error } = useResource(() => api.activity())
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All event types')
  const events = useMemo(() => (data ?? []).filter(event => (category === 'All event types' || event.category === category) && `${event.message} ${event.actor} ${event.action} ${event.target}`.toLowerCase().includes(search.toLowerCase())), [data, category, search])
  return <><PageTitle eyebrow="AUDIT TRAIL" title="Activity log" description="A timeline of account changes, report uploads, and sharing permissions. Medical report contents are never included." /><Card className="table-card"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search activity..." /><Select value={category} onChange={setCategory} options={['All event types', 'Access', 'Account', 'Record']} label="Filter by event type" /></div>{error && <Notice tone="red">{error}</Notice>}{loading ? <div className="loading-line" /> : events.length ? <div className="responsive-table"><table><thead><tr><th>What happened</th><th>When</th></tr></thead><tbody>{events.map(event => <tr key={event.id}><td><b className="activity-action">{event.message}</b></td><td className="activity-time">{event.time}</td></tr>)}</tbody></table></div> : <EmptyState title="No matching activity" text="Try a different search or event type." />}</Card><p className="audit-footnote">The activity log records important account, report, and access changes so you can understand what happened and when.</p></>
}

function AuditRows({ events }: { events: AuditLog[] }) {
  return <div className="activity-list">{events.map(event => <div className="activity-item" key={event.id}><span className={`activity-icon activity-${event.category.toLowerCase()}`}><ArrowDownUp size={15} /></span><div><strong>{event.message}</strong><small>{event.time}</small></div></div>)}</div>
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
