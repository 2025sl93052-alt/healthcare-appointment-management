import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { toast } from './interactive'

export function LoginPage({ onLogin, pendingDoctor }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient', age: '', gender: '', phone: '', license_no: '' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    if (!form.email || !form.password) return toast('Email and password are required.', 'error')
    if (mode === 'register' && !form.name) return toast('Name is required.', 'error')
    setLoading(true)
    try {
      if (mode === 'login') {
        const res = await api.auth.login({ email: form.email, password: form.password })
        localStorage.setItem('clinic_token', res.token)
        localStorage.setItem('clinic_user', JSON.stringify(res.user))
        toast(`Welcome back, ${res.user.name}!`)
        onLogin(res.user)
      } else {
        await api.auth.register({
          name:     form.name,
          email:    form.email,
          password: form.password,
          role:     'patient',
          age:      form.age ? parseInt(form.age) : undefined,
          gender:   form.gender || undefined,
          phone:    form.phone || undefined,
        })
        toast('Account created! Please log in.')
        setMode('login')
        setForm(f => ({ ...f, password: '' }))
      }
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">

      {/* Back to home — fixed top-left corner */}
      <div className="absolute top-4 left-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-xl border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Back to Home
        </button>
      </div>

      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-500/30">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">Clinic Portal</h1>
          <p className="text-slate-400 text-sm mt-1">Healthcare Appointment System</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
        {/* Pending doctor banner */}
          {pendingDoctor && (
            <div className="mb-5 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3">
              <svg className="w-5 h-5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <div>
                <p className="text-xs font-semibold text-blue-800">Booking with {pendingDoctor.name}</p>
                <p className="text-xs text-blue-600">Sign in to confirm your appointment</p>
              </div>
            </div>
          )}

          {/* Tab toggle */}
          <div className="flex border border-slate-200 rounded-xl p-1 mb-6 bg-slate-50">
            {['login', 'register'].map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer capitalize ${
                  mode === m ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* Register fields */}
          {mode === 'register' && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name <span className="text-red-500">*</span></label>
                <input className={inputCls} placeholder="e.g. John Doe" value={form.name} onChange={e => set('name', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Age</label>
                  <input className={inputCls} type="number" placeholder="25" value={form.age} onChange={e => set('age', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Gender</label>
                  <select className={inputCls} value={form.gender} onChange={e => set('gender', e.target.value)}>
                    <option value="">— select —</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone</label>
                <input className={inputCls} placeholder="+1-555-0100" value={form.phone} onChange={e => set('phone', e.target.value)} />
              </div>
            </>
          )}

          {/* Email + Password */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email <span className="text-red-500">*</span></label>
            <input className={inputCls} type="email" placeholder="you@clinic.com" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password <span className="text-red-500">*</span></label>
            <input className={inputCls} type="password" placeholder="••••••••" value={form.password} onChange={e => set('password', e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>

          <button
            onClick={submit}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </div>
    </div>
  )
}

const inputCls = 'w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors bg-white'
