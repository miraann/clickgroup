'use client'

// Form building blocks shared by the newer admin pages (same look as Products).

export function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{title}</h3>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

export function Field({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">{label}</label>
      {children}
    </div>
  )
}

export function Input({ value, onChange, placeholder, rtl = false, mono = false, type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rtl?: boolean; mono?: boolean; type?: string
}) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} dir={rtl ? 'rtl' : undefined} placeholder={placeholder}
      className={`w-full px-3 py-2.5 rounded-xl text-sm bg-slate-50 border border-slate-200 focus:outline-none focus:border-yellow-400 focus:bg-white transition-all placeholder-slate-400 text-slate-900 ${rtl ? 'font-ku text-right' : ''} ${mono ? 'font-mono' : ''}`} />
  )
}

export function Textarea({ value, onChange, placeholder, rtl = false, rows = 3 }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rtl?: boolean; rows?: number
}) {
  return (
    <textarea value={value} onChange={e => onChange(e.target.value)} dir={rtl ? 'rtl' : undefined} placeholder={placeholder} rows={rows}
      className={`w-full px-3 py-2.5 rounded-xl text-sm bg-slate-50 border border-slate-200 focus:outline-none focus:border-yellow-400 focus:bg-white transition-all resize-none placeholder-slate-400 text-slate-900 ${rtl ? 'font-ku text-right' : ''}`} />
  )
}

export function Toast({ toast }: { toast: { msg: string; ok: boolean } | null }) {
  if (!toast) return null
  return (
    <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-xl text-sm font-semibold shadow-xl z-[200] ${
      toast.ok ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
    }`}>
      {toast.msg}
    </div>
  )
}

export const primaryButtonStyle: React.CSSProperties = {
  background: 'linear-gradient(135deg, #facc15, #eab308)',
  color: '#1e3a8a',
}
