// Shared UI primitives

export function Badge({ children, color = 'gray' }) {
  const colors = {
    green:  'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    blue:   'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
    yellow: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    red:    'bg-red-50 text-red-700 ring-1 ring-red-200',
    gray:   'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
    teal:   'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
  }
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide ${colors[color]}`}>
      {children}
    </span>
  )
}

export function Alert({ message, type = 'success', onDismiss }) {
  if (!message) return null
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    info:    'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
  }
  const icons = {
    success: (
      <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
      </svg>
    ),
    error: (
      <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
      </svg>
    ),
    info: (
      <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
      </svg>
    ),
    warning: (
      <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
      </svg>
    ),
  }
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm mb-4 ${styles[type]}`}>
      {icons[type]}
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="ml-auto opacity-60 hover:opacity-100 cursor-pointer">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/>
          </svg>
        </button>
      )}
    </div>
  )
}

export function Card({ children, className = '', noPad }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-xl shadow-sm ${noPad ? '' : 'p-6'} ${className}`}>
      {children}
    </div>
  )
}

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled, loading, type = 'button' }) {
  const base = 'inline-flex items-center gap-2 font-semibold rounded-lg transition-all active:scale-[.97] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none'
  const variants = {
    primary: 'bg-blue-700 text-white hover:bg-blue-800 shadow-sm',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
    outline: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm',
    ghost:   'bg-transparent text-slate-600 hover:bg-slate-100',
    danger:  'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  }
  const sizes = {
    xs: 'px-2.5 py-1 text-xs',
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  }
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
      )}
      {children}
    </button>
  )
}

export function FormField({ label, required, hint, error, children }) {
  return (
    <div className="mb-4">
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

export function Input({ label, required, hint, error, ...props }) {
  return (
    <FormField label={label} required={required} hint={hint} error={error}>
      <input
        className={`w-full px-3.5 py-2.5 border rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors ${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
        {...props}
      />
    </FormField>
  )
}

export function Select({ label, required, hint, error, children, ...props }) {
  return (
    <FormField label={label} required={required} hint={hint} error={error}>
      <select
        className={`w-full px-3.5 py-2.5 border rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 transition-colors bg-white appearance-none cursor-pointer ${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
        {...props}
      >
        {children}
      </select>
    </FormField>
  )
}

export function Table({ headers, children }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {headers.map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  )
}

export function Tr({ children, onClick }) {
  return (
    <tr
      onClick={onClick}
      className={`bg-white transition-colors ${onClick ? 'cursor-pointer hover:bg-blue-50/60' : 'hover:bg-slate-50/80'}`}
    >
      {children}
    </tr>
  )
}

export function Td({ children, className = '' }) {
  return <td className={`px-4 py-3.5 text-slate-700 ${className}`}>{children}</td>
}

export function EmptyRow({ cols = 6, message = 'No records found' }) {
  return (
    <tr>
      <td colSpan={cols} className="text-center py-14 text-slate-400">
        <div className="flex flex-col items-center gap-2">
          <svg className="w-10 h-10 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
          <span className="text-sm">{message}</span>
        </div>
      </td>
    </tr>
  )
}

export function SkeletonRow({ cols = 4 }) {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className={`h-3.5 bg-slate-200 rounded-full ${i === 0 ? 'w-3/4' : i === cols - 1 ? 'w-1/2' : 'w-full'}`} />
        </td>
      ))}
    </tr>
  )
}

export function TableSkeleton({ cols = 4, rows = 5 }) {
  return <>{Array.from({ length: rows }).map((_, i) => <SkeletonRow key={i} cols={cols} />)}</>
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-base font-semibold text-slate-800">{children}</h2>
      {action}
    </div>
  )
}

export function StatCard({ icon, label, value, accent = 'blue', trend }) {
  const accents = {
    blue:    { bg: 'bg-blue-50',    icon: 'text-blue-600',    bar: 'bg-blue-500' },
    teal:    { bg: 'bg-teal-50',    icon: 'text-teal-600',    bar: 'bg-teal-500' },
    emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', bar: 'bg-emerald-500' },
    amber:   { bg: 'bg-amber-50',   icon: 'text-amber-600',   bar: 'bg-amber-500' },
    violet:  { bg: 'bg-violet-50',  icon: 'text-violet-600',  bar: 'bg-violet-500' },
  }
  const a = accents[accent] ?? accents.blue
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-1 h-full ${a.bar} rounded-l-xl`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{label}</p>
          <p className="text-3xl font-bold text-slate-900">{value ?? '—'}</p>
          {trend && <p className="text-xs text-slate-400 mt-1">{trend}</p>}
        </div>
        <div className={`${a.bg} ${a.icon} p-2.5 rounded-lg`}>{icon}</div>
      </div>
    </div>
  )
}

export function Divider() {
  return <hr className="border-slate-100 my-5" />
}
