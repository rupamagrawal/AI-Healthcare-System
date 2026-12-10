import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { trendData } from '../data/demo'

export function TrendChart({ compact = false }: { compact?: boolean }) {
  return <div className={`chart-wrap ${compact ? 'chart-compact' : ''}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={trendData} margin={{ top: 8, right: 12, left: -22, bottom: 0 }}><CartesianGrid stroke="#edf1f6" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8b98a9', fontSize: 11 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b98a9', fontSize: 11 }} /><Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e8edf3', boxShadow: '0 8px 25px #132a4d14' }} /><Line type="monotone" dataKey="vitaminD" name="Vitamin D" stroke="#2869db" strokeWidth={2.5} dot={{ r: 3, fill: '#2869db', strokeWidth: 0 }} activeDot={{ r: 5 }} /><Line type="monotone" dataKey="hemoglobin" name="Hemoglobin" stroke="#21a38b" strokeWidth={2.5} dot={{ r: 3, fill: '#21a38b', strokeWidth: 0 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div>
}
