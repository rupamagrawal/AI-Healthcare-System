import type { ButtonHTMLAttributes, ElementType, ReactElement, ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronDown, CircleAlert, Info, Search, X } from 'lucide-react'

export function Button({ children, variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

export function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="page-title-action">{action}</div>}</div>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function StatCard({ label, value, note, icon: Icon, tone = 'blue' }: { label: string; value: string; note: string; icon: ElementType; tone?: string }) {
  return <Card className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></Card>
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
  return <span className={`badge badge-${tone}`}><span className="badge-dot" />{children}</span>
}

export function SearchBox({ value, onChange, placeholder = 'Search...' }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="search-box"><Search size={16} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />{value && <button type="button" className="clear-search" onClick={() => onChange('')} aria-label="Clear search"><X size={14} /></button>}</label>
}

export function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: string[]; label: string }) {
  return <label className="select-wrap"><span className="sr-only">{label}</span><select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>{options.map(option => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={14} /></label>
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Info size={20} /></div><strong>{title}</strong><p>{text}</p>{action}</div>
}

export function Toast({ message, type = 'success', onClose }: { message: string; type?: 'success' | 'error'; onClose: () => void }) {
  return <div className={`toast toast-${type}`} role="status">{type === 'success' ? <Check size={17} /> : <CircleAlert size={17} />}{message}<button aria-label="Dismiss notification" onClick={onClose}><X size={16} /></button></div>
}

export function Change({ amount }: { amount: number }) {
  return <span className={`change ${amount >= 0 ? 'change-up' : 'change-down'}`}>{amount >= 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{Math.abs(amount)}%</span>
}

export function Modal({ title, text, confirmText = 'Confirm', onConfirm, onCancel }: { title: string; text: string; confirmText?: string; onConfirm: () => void; onCancel: () => void }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onCancel() }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={onCancel} aria-label="Close"><X size={18} /></button><div className="modal-icon"><Info size={21} /></div><h2 id="modal-title">{title}</h2><p>{text}</p><div className="modal-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button onClick={onConfirm}>{confirmText}</Button></div></section></div>
}

export function Notice({ children, tone = 'blue' }: { children: ReactNode; tone?: string }) {
  return <div className={`notice notice-${tone}`}><Info size={17} /><span>{children}</span></div>
}

export function Field({ label, children }: { label: string; children: ReactElement }) {
  return <label className="field"><span>{label}</span>{children}</label>
}
