import { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import { api } from '../api'
import { toast } from './interactive'

const BASE = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:80'

const FACILITIES = [
  { icon: '🩻', text: 'Digital X-Ray & Imaging' },
  { icon: '🏥', text: 'Advanced ICU & Critical Care' },
  { icon: '🤖', text: 'Robotic Surgery Suite' },
  { icon: '🚑', text: '24/7 Emergency Services' },
  { icon: '💊', text: 'In-House Pharmacy' },
  { icon: '🧪', text: 'Pathology & Diagnostics Lab' },
  { icon: '💻', text: 'Telemedicine Consultations' },
  { icon: '🦽', text: 'Physiotherapy & Rehabilitation' },
]

const SPEC_ICONS = {
  'Cardiology':       '🫀',
  'Neurology':        '🧠',
  'Pediatrics':       '👶',
  'Orthopedics':      '🦴',
  'Dermatology':      '🩺',
  'General Medicine': '💊',
  'Ophthalmology':    '👁️',
  'Gynecology':       '🌸',
  'Oncology':         '🔬',
  'Psychiatry':       '🧘',
  'Urology':          '⚕️',
  'ENT':              '👂',
}

const COLORS = ['bg-teal-500','bg-cyan-600','bg-blue-500','bg-violet-500','bg-emerald-500','bg-rose-500','bg-amber-500']

function renderDoctorGrid(loading, doctors, visible, handleBook) {
  if (loading) return [1,2,3,4].map(i => (
    <div key={i} className="bg-slate-50 rounded-2xl p-6 animate-pulse flex flex-col items-center gap-3">
      <div className="w-24 h-24 rounded-full bg-slate-200" />
      <div className="h-4 bg-slate-200 rounded w-3/4" />
      <div className="h-3 bg-slate-100 rounded w-1/2" />
      <div className="h-9 bg-slate-100 rounded w-full mt-2" />
    </div>
  ))
  if (doctors.length === 0) return (
    <div className="col-span-4 py-20 text-center">
      <div className="text-5xl mb-4">👨‍⚕️</div>
      <p className="text-slate-500">No doctors available. Make sure Docker services are running.</p>
    </div>
  )
  return visible.map(doc => <DoctorCard key={doc.id} doctor={doc} onBook={handleBook} />)
}

export function Homepage({ onEnter, onBookDoctor, currentUser, onLogout }) {
  const [doctors, setDoctors] = useState([])
  const [specializations, setSpecializations] = useState([])
  const [loading, setLoading] = useState(true)
  const [carouselIdx, setCarouselIdx] = useState(0)
  const [page, setPage] = useState('home')

  useEffect(() => {
    Promise.all([
      api.doctors.list().catch(() => []),
      api.specializations.list().catch(() => []),
    ]).then(([d, s]) => {
      setDoctors(d)
      setSpecializations(s.map(sp => ({ ...sp, icon: SPEC_ICONS[sp.name] || '⚕️' })))
    }).finally(() => setLoading(false))
  }, [])

  const perPage = 4
  const maxIdx = Math.max(0, doctors.length - perPage)
  const visible = doctors.slice(carouselIdx, carouselIdx + perPage)

  const handleBook = (doctor) => {
    if (currentUser && currentUser.role !== 'patient') onBookDoctor(null)
    else if (currentUser) onBookDoctor(doctor)
    else onEnter(doctor)
  }

  const handleAppointmentClick = () => {
    if (currentUser && currentUser.role !== 'patient') onBookDoctor(null)
    else setPage('book')
  }

  if (page === 'book') return (
    <BookAppointmentPage
      onBack={() => setPage('home')}
      onDashboard={currentUser ? () => onBookDoctor(null) : null}
      onEnter={onEnter}
      currentUser={currentUser}
    />
  )

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* Top bar */}
      <div className="bg-teal-900 text-white text-xs py-2 px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1.5 text-teal-200">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"/></svg>
            +91 7044 019151 &nbsp;|&nbsp; +91 9038 597119
          </span>
          <span className="hidden sm:flex items-center gap-1.5 text-teal-200">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/></svg>
            contact@clinicportal.com
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { label: 'Mon–Sat', text: '8:00 AM – 8:00 PM' },
            { label: 'Sun', text: '9:00 AM – 2:00 PM' },
          ].map(t => (
            <span key={t.label} className="hidden md:inline text-teal-300 text-xs">
              <span className="font-semibold text-white">{t.label}:</span> {t.text} &nbsp;|&nbsp;
            </span>
          ))}
          <span className="text-teal-200 text-xs">Emergency: <span className="text-white font-bold">24/7</span></span>
        </div>
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between py-3">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-teal-500 to-teal-700 rounded-xl flex items-center justify-center shadow-md">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
              </svg>
            </div>
            <div>
              <p className="font-black text-teal-800 text-lg leading-none tracking-tight">ClinicPortal</p>
              <p className="text-xs text-slate-400 tracking-wide">Healthcare Management</p>
            </div>
          </div>

          {/* Nav links */}
          <div className="hidden lg:flex items-center gap-8">
            {['Home','About','Services','Doctors','Contact'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`}
                className="text-sm font-medium text-slate-600 hover:text-teal-700 transition-colors relative group">
                {item}
                <span className="absolute -bottom-0.5 left-0 w-0 h-0.5 bg-teal-500 group-hover:w-full transition-all duration-200" />
              </a>
            ))}
          </div>

          {/* CTA */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="relative group flex items-center gap-3">
                <span className="hidden sm:block text-sm text-slate-500">
                  Hi, <span className="font-semibold text-slate-800">{(currentUser.name || 'User').split(' ')[0]}</span>
                </span>
                <button onClick={() => onBookDoctor(null)}
                  className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all shadow-sm cursor-pointer">
                  Dashboard
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                  </svg>
                </button>
                {/* Avatar with logout dropdown */}
                <div className="relative group/avatar">
                  <div className="w-9 h-9 bg-teal-600 rounded-full flex items-center justify-center text-white text-sm font-bold cursor-pointer select-none">
                    {currentUser.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="absolute right-0 top-full mt-1.5 w-36 bg-white border border-slate-200 rounded-lg shadow-lg opacity-0 invisible group-hover/avatar:opacity-100 group-hover/avatar:visible transition-all duration-150 z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-semibold text-slate-700 truncate">{currentUser.name}</p>
                      <p className="text-xs text-slate-400 capitalize">{currentUser.role}</p>
                    </div>
                    <button
                      onClick={onLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-b-lg transition-colors cursor-pointer"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                      </svg>
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <button onClick={() => onEnter(null)}
                  className="text-sm font-semibold text-slate-600 hover:text-teal-700 px-4 py-2 rounded-lg hover:bg-teal-50 transition-all cursor-pointer">
                  Sign In
                </button>
                <button onClick={handleAppointmentClick}
                  className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all shadow-sm cursor-pointer">
                  Book Appointment
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section id="home" className="relative bg-gradient-to-br from-teal-900 via-teal-800 to-cyan-900 overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-cyan-300 rounded-full translate-x-1/3 translate-y-1/3" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-24 flex items-center gap-16 min-h-[580px]">
          <div className="flex-1 max-w-xl">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-teal-100 tracking-wide">Trusted Healthcare System</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-white leading-tight mb-5">
              Your Health,<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-200 to-cyan-300">
                Our Priority
              </span>
            </h1>
            <p className="text-teal-100 text-lg leading-relaxed mb-8 opacity-90">
              Book appointments with specialist doctors, manage your health records, and get real-time confirmations — all in one place.
            </p>
            <div className="flex items-center gap-4 flex-wrap">
              <button onClick={handleAppointmentClick}
                className="bg-white text-teal-800 hover:bg-teal-50 font-bold px-8 py-3.5 rounded-xl text-sm shadow-lg hover:shadow-xl transition-all cursor-pointer flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
                Book Appointment
              </button>
              <a href="#doctors"
                className="border-2 border-white/40 text-white hover:bg-white/10 font-semibold px-8 py-3.5 rounded-xl text-sm transition-all cursor-pointer">
                Meet Our Doctors
              </a>
            </div>
          </div>

          {/* Hero cards */}
          <div className="hidden lg:grid grid-cols-2 gap-4 flex-1 max-w-md">
            {[
              { icon: '🩺', title: 'Expert Diagnosis', desc: 'Accurate & timely', color: 'from-teal-500/30 to-teal-600/30' },
              { icon: '📅', title: 'Easy Booking',     desc: 'Available 24/7',  color: 'from-cyan-500/30 to-cyan-600/30' },
              { icon: '🔬', title: 'Lab Services',     desc: 'Quick results',   color: 'from-blue-500/30 to-blue-600/30' },
              { icon: '💊', title: 'In-House Pharmacy', desc: 'All medications', color: 'from-indigo-500/30 to-indigo-600/30' },
            ].map(c => (
              <div key={c.title} className={`bg-gradient-to-br ${c.color} backdrop-blur-sm border border-white/20 rounded-2xl p-5`}>
                <span className="text-3xl">{c.icon}</span>
                <p className="text-white font-bold text-sm mt-3">{c.title}</p>
                <p className="text-teal-200 text-xs mt-0.5">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="white" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,30 C360,60 1080,0 1440,30 L1440,60 L0,60 Z"/>
          </svg>
        </div>
      </section>

      {/* Stats */}
      <section className="py-10 bg-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { n: '15,000+', label: 'Patients Served',    icon: '👥' },
            { n: doctors.length + '+', label: 'Specialist Doctors', icon: '👨‍⚕️' },
            { n: '4',       label: 'Microservices',      icon: '⚙️' },
            { n: '24/7',    label: 'Support Available',  icon: '🕐' },
          ].map(s => (
            <div key={s.label} className="flex flex-col items-center">
              <span className="text-2xl mb-1">{s.icon}</span>
              <p className="text-3xl font-black text-teal-700">{s.n}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">About Us</span>
              <h2 className="text-4xl font-black text-slate-800 mt-2 mb-5 leading-tight">
                The Journey To Better<br/>Health Starts Here
              </h2>
              <div className="w-14 h-1.5 bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full mb-6" />
              <p className="text-slate-500 leading-relaxed mb-4">
                Welcome to <strong className="text-slate-700">Clinic Portal</strong>, a trusted name in comprehensive healthcare. We connect patients with specialist doctors through a modern microservices architecture — ensuring fast, reliable, and secure appointment management.
              </p>
              <p className="text-slate-500 leading-relaxed mb-8">
                Our platform leverages Patient Service, Appointment Service, Billing Service, and Notification Service — all working in harmony via RabbitMQ messaging and circuit-breaker patterns.
              </p>
              <button onClick={handleAppointmentClick}
                className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-7 py-3 rounded-xl text-sm transition-all shadow-sm cursor-pointer inline-flex items-center gap-2">
                Get Started
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-5">
              {[
                { icon: '🏆', title: 'Award Winning',  desc: 'Best Healthcare System Design', bg: 'bg-amber-50',   border: 'border-amber-200',   txt: 'text-amber-600' },
                { icon: '⚡', title: 'Fast Booking',   desc: 'Appointment in under 2 minutes', bg: 'bg-teal-50',   border: 'border-teal-200',    txt: 'text-teal-600' },
                { icon: '🔒', title: 'Secure',         desc: 'JWT Auth & Role-based access',   bg: 'bg-blue-50',   border: 'border-blue-200',    txt: 'text-blue-600' },
                { icon: '🌐', title: 'Modern Stack',   desc: 'React · Node · PostgreSQL',      bg: 'bg-violet-50', border: 'border-violet-200',  txt: 'text-violet-600' },
              ].map(c => (
                <div key={c.title} className={`${c.bg} border ${c.border} rounded-2xl p-5 hover:shadow-md transition-all`}>
                  <div className={`w-10 h-10 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center text-xl mb-3`}>
                    {c.icon}
                  </div>
                  <p className={`font-bold text-sm ${c.txt}`}>{c.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">What We Offer</span>
            <h2 className="text-4xl font-black text-slate-800 mt-2 mb-3">Our Medical Services</h2>
            <div className="w-14 h-1.5 bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full mx-auto" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {loading ? (
              [1,2,3,4,5,6,7,8].map(i => (
                <div key={i} className="bg-white rounded-2xl p-5 animate-pulse flex flex-col gap-3">
                  <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              ))
            ) : specializations.map((s, i) => (
              <button key={s.id} onClick={handleAppointmentClick}
                className="bg-white rounded-2xl p-5 text-left border border-slate-200 hover:border-teal-300 hover:shadow-lg transition-all group cursor-pointer">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-3 ${
                  ['bg-teal-50','bg-blue-50','bg-violet-50','bg-amber-50','bg-rose-50','bg-cyan-50'][i % 6]
                }`}>
                  {s.icon}
                </div>
                <p className="font-bold text-slate-800 text-sm group-hover:text-teal-700 transition-colors">{s.name}</p>
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">{s.description || 'Specialist care available'}</p>
                <div className="mt-3 flex items-center gap-1 text-xs text-teal-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Book Now <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Doctors */}
      <section id="doctors" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">Our Team</span>
              <h2 className="text-4xl font-black text-slate-800 mt-2 mb-1">Specialist Doctors</h2>
              <div className="w-14 h-1.5 bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full mt-3" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setCarouselIdx(i => Math.max(0, i - 1))}
                disabled={carouselIdx === 0}
                className="w-10 h-10 rounded-full border-2 border-teal-200 hover:border-teal-500 hover:bg-teal-50 text-teal-600 flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                ‹
              </button>
              <button onClick={() => setCarouselIdx(i => Math.min(maxIdx, i + 1))}
                disabled={carouselIdx >= maxIdx}
                className="w-10 h-10 rounded-full border-2 border-teal-200 hover:border-teal-500 hover:bg-teal-50 text-teal-600 flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                ›
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {renderDoctorGrid(loading, doctors, visible, handleBook)}
          </div>
        </div>
      </section>

      {/* Key Facilities */}
      <section className="py-20 bg-gradient-to-br from-teal-900 to-teal-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full" />
          <div className="absolute bottom-10 right-10 w-56 h-56 bg-cyan-300 rounded-full" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <span className="text-xs font-bold text-teal-300 uppercase tracking-widest">Infrastructure</span>
            <h2 className="text-4xl font-black text-white mt-2 mb-3">Key Facilities</h2>
            <div className="w-14 h-1.5 bg-gradient-to-r from-teal-300 to-cyan-300 rounded-full mx-auto" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FACILITIES.map(f => (
              <div key={f.text} className="flex items-center gap-3 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl px-5 py-4 transition-all">
                <span className="text-2xl shrink-0">{f.icon}</span>
                <span className="text-white text-sm font-medium">{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 bg-white border-t border-slate-100" id="contact">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">Get In Touch</span>
          <h2 className="text-4xl font-black text-slate-800 mt-2 mb-4">Ready to Book Your Appointment?</h2>
          <p className="text-slate-500 mb-8 max-w-xl mx-auto">Our team of specialists is ready to provide you with the best healthcare experience. Book now and take the first step towards better health.</p>
          <div className="flex gap-4 justify-center flex-wrap">
            <button onClick={handleAppointmentClick}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-8 py-3.5 rounded-xl text-sm shadow-lg transition-all cursor-pointer inline-flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              Book Appointment
            </button>
            <a href="tel:+917044019151"
              className="border-2 border-teal-600 text-teal-600 hover:bg-teal-50 font-bold px-8 py-3.5 rounded-xl text-sm transition-all cursor-pointer inline-flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.948V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
              </svg>
              Call Us Now
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white pt-14 pb-6">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-slate-800">
            <div className="md:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 bg-gradient-to-br from-teal-500 to-teal-700 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                  </svg>
                </div>
                <div>
                  <p className="font-black text-white text-sm">ClinicPortal</p>
                  <p className="text-teal-400 text-xs">Healthcare Management</p>
                </div>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">A microservices-based healthcare appointment management system built with React, Node.js, PostgreSQL, and RabbitMQ.</p>
            </div>

            <div>
              <p className="font-bold text-sm mb-4 text-white">Quick Links</p>
              <div className="space-y-2.5">
                {['Home','About','Services','Doctors','Book Appointment'].map(l => (
                  <a key={l} href={`#${l.toLowerCase().replace(' ','-')}`}
                    className="flex items-center gap-2 text-slate-400 text-sm hover:text-teal-400 transition-colors cursor-pointer">
                    <svg className="w-3 h-3 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                    </svg>
                    {l}
                  </a>
                ))}
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-4 text-white">Services</p>
              <div className="space-y-2.5">
                {specializations.slice(0, 5).map(s => (
                  <div key={s.id} className="flex items-center gap-2 text-slate-400 text-sm">
                    <svg className="w-3 h-3 text-teal-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                    </svg>
                    {s.name}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-4 text-white">Contact Info</p>
              <div className="space-y-3 text-slate-400 text-sm">
                <div className="flex items-start gap-2.5">
                  <svg className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.948V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                  </svg>
                  <span>+91 7044 019151<br/>+91 9038 597119</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <svg className="w-4 h-4 text-teal-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                  </svg>
                  <span>contact@clinicportal.com</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <svg className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                  <span>123 Health Ave,<br/>Medical District</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">© 2026 ClinicPortal — Healthcare Appointment Management System</p>
            <p className="text-xs text-slate-500">Built with Node.js · React · PostgreSQL · RabbitMQ</p>
          </div>
        </div>
      </footer>

      {/* Floating button */}
      <button onClick={handleAppointmentClick}
        className="fixed bottom-6 right-6 z-50 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-5 py-3.5 rounded-full shadow-xl hover:shadow-2xl transition-all cursor-pointer flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
        </svg>
        Book Appointment
      </button>
    </div>
  )
}

// ── Doctor Card ───────────────────────────────────────────────────────────────
function DoctorCard({ doctor, onBook }) {
  const avatarUrl = doctor.avatar_url ? `${BASE}${doctor.avatar_url}` : null
  const initials  = doctor.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
  const color     = COLORS[doctor.id % COLORS.length]

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all group">
      {/* Top color strip */}
      <div className={`h-1.5 ${color}`} />
      <div className="p-6 flex flex-col items-center text-center">
        <div className="mb-4 relative">
          {avatarUrl ? (
            <img src={avatarUrl} alt={doctor.name} className="w-24 h-24 rounded-full object-cover ring-4 ring-slate-100 group-hover:ring-teal-100 transition-all" />
          ) : (
            <div className={`w-24 h-24 rounded-full ${color} flex items-center justify-center text-white text-2xl font-black ring-4 ring-slate-100 group-hover:ring-teal-100 transition-all`}>
              {initials}
            </div>
          )}
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-2 border-white" title="Available" />
        </div>

        <p className="font-black text-slate-800 text-base mb-0.5">{doctor.name}</p>
        {doctor.specializations?.length > 0 && (
          <p className="text-teal-600 text-xs font-semibold mb-1">
            {doctor.specializations.map(s => s.name).join(' · ')}
          </p>
        )}
        {doctor.license_no && <p className="text-slate-400 text-xs font-mono mb-4">{doctor.license_no}</p>}

        <button onClick={() => onBook(doctor)}
          className="w-full mt-auto bg-slate-50 hover:bg-teal-600 border border-slate-200 hover:border-teal-600 text-slate-700 hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all cursor-pointer">
          Book Appointment
        </button>
      </div>
    </div>
  )
}

// ── Book Appointment Page ─────────────────────────────────────────────────────
const DAYS_OF_WEEK = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']

function fmtSlotTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const ampm = h < 12 ? 'AM' : 'PM'
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${ampm}`
}

function BookingNav({ currentUser, onBack, onDashboard, onEnter }) {
  return (
    <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" role="button" tabIndex={0}
          onClick={onBack} onKeyDown={e => e.key === 'Enter' && onBack()}>
          <div className="w-9 h-9 bg-gradient-to-br from-teal-500 to-teal-700 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
            </svg>
          </div>
          <p className="font-black text-teal-800 text-base">ClinicPortal</p>
        </div>
        {currentUser ? (
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-slate-500">
              Hi, <span className="font-semibold text-slate-800">{(currentUser.name || 'User').split(' ')[0]}</span>
            </span>
            <button onClick={onDashboard || onBack}
              className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-all cursor-pointer">
              Dashboard
            </button>
          </div>
        ) : (
          <button onClick={() => onEnter(null)}
            className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-all cursor-pointer">
            Sign In
          </button>
        )}
      </div>
    </nav>
  )
}

function HeroBanner({ title, subtitle }) {
  return (
    <div className="relative bg-gradient-to-r from-teal-900 to-teal-700 text-white px-8 py-14 overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full translate-x-1/3 -translate-y-1/3" />
      </div>
      <div className="relative max-w-6xl mx-auto">
        <p className="text-teal-300 text-xs font-semibold uppercase tracking-widest mb-2">Book Appointment</p>
        <h1 className="text-3xl font-black">{title}</h1>
        <p className="text-teal-200 text-sm mt-1.5">{subtitle}</p>
      </div>
    </div>
  )
}

function BookingFooter() {
  return (
    <div className="bg-slate-900 text-slate-500 py-5 px-8 text-xs flex items-center justify-between mt-auto">
      <span>© 2026 ClinicPortal</span>
      <span className="font-mono text-slate-600">React · Node · PostgreSQL · RabbitMQ</span>
    </div>
  )
}

function BookAppointmentPage({ onBack, onDashboard, onEnter, currentUser }) {
  const [step, setStep] = useState('service')
  const [selectedSpec, setSelectedSpec] = useState(null)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [specializations, setSpecializations] = useState([])
  const [allDoctors, setAllDoctors] = useState([])
  const [loading, setLoading] = useState(true)

  // slot state
  const [doctorSlots, setDoctorSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [bookedSlotIds, setBookedSlotIds] = useState([])

  const [patientType, setPatientType] = useState('new')
  const [pidInput, setPidInput] = useState('')
  const [lookedUp, setLookedUp] = useState(null)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [bookLoading, setBookLoading] = useState(false)
  const [bookedPatientId, setBookedPatientId] = useState(null)
  const [apptDate, setApptDate] = useState('')
  const [reason, setReason] = useState('')
  const [dateOffset, setDateOffset] = useState(0)
  const [npName, setNpName] = useState('')
  const [npAge, setNpAge] = useState('')
  const [npGender, setNpGender] = useState('')
  const [npPhone, setNpPhone] = useState('')
  const [npEmail, setNpEmail] = useState('')

  useEffect(() => {
    Promise.all([
      api.specializations.list().catch(() => []),
      api.doctors.list().catch(() => []),
    ]).then(([specs, docs]) => {
      setSpecializations(specs.map(s => ({ ...s, icon: SPEC_ICONS[s.name] || '⚕️' })))
      setAllDoctors(docs)
    }).finally(() => setLoading(false))
  }, [])

  const filteredDoctors = selectedSpec
    ? allDoctors.filter(d => d.specializations?.some(s => s.id === selectedSpec.id))
    : []

  const handleDoctorClick = async (doctor) => {
    setSelectedDoctor(doctor)
    setPatientType('new')
    setPidInput(''); setLookedUp(null)
    setApptDate(''); setReason('')
    setSelectedSlot(null)
    setNpName(''); setNpAge(''); setNpGender(''); setNpPhone(''); setNpEmail('')
    // fetch slots for this doctor
    setSlotsLoading(true)
    try {
      const slots = await api.doctors.slots(doctor.id).catch(() => [])
      setDoctorSlots(slots)
    } catch { setDoctorSlots([]) }
    setSlotsLoading(false)
    setStep('book')
  }

  // slots available for the chosen date — filtered by day_of_week AND not already booked
  const availableSlotsForDate = apptDate
    ? doctorSlots.filter(s =>
        s.day_of_week === DAYS_OF_WEEK[new Date(apptDate + 'T00:00:00').getDay()] &&
        !bookedSlotIds.includes(s.id)
      )
    : []

  // fetch booked slot ids whenever date or doctor changes
  const fetchBookedSlots = async (doctorId, date) => {
    if (!doctorId || !date) return
    try {
      const rows = await api.appointments.bookedSlots(doctorId, date).catch(() => [])
      setBookedSlotIds(rows.map(r => r.slot_id).filter(Boolean))
    } catch { setBookedSlotIds([]) }
  }

  const handleLookup = async () => {
    if (!pidInput.trim()) return toast('Enter a Patient ID.', 'error')
    setLookupLoading(true)
    try {
      const p = await api.patients.lookup(pidInput.trim())
      setLookedUp(p)
      toast(`Found: ${p.name}`)
    } catch (e) { toast(e.message || 'Patient ID not found.', 'error'); setLookedUp(null) }
    setLookupLoading(false)
  }

  const handleBook = async () => {    if (!apptDate) return toast('Please select an appointment date.', 'error')
    if (doctorSlots.length > 0 && !selectedSlot)
      return toast('Please select a time slot.', 'error')
    setBookLoading(true)
    try {
      let patientDbId
      if (currentUser) {
        patientDbId = currentUser.id
      } else if (patientType === 'returning') {
        if (!lookedUp) return toast('Please lookup your Patient ID first.', 'error')
        patientDbId = lookedUp.id
      } else {
        if (!npName || !npEmail || !npPhone || !npAge || !npGender)
          return toast('All patient fields are required.', 'error')
        const reg = await api.auth.register({
          name: npName, age: npAge, gender: npGender,
          phone: npPhone, email: npEmail, password: npPhone.trim(), role: 'patient'
        })
        patientDbId = reg.user.id
        setBookedPatientId(reg.user.patient_id)
      }
      const slotObj = availableSlotsForDate.find(s => s.id === selectedSlot)
      await api.appointments.create({
        patient_id: patientDbId,
        doctor: selectedDoctor.name,
        doctor_id: selectedDoctor.id || null,
        appointment_date: apptDate,
        reason: reason || null,
        slot_id:    slotObj?.id    || null,
        slot_start: slotObj?.start_time || null,
        slot_end:   slotObj?.end_time   || null,
      })
      toast('Appointment booked successfully!')
      setStep('done')
    } catch (e) { toast(e.message || 'Booking failed.', 'error') }
    setBookLoading(false)
  }

  if (step === 'service') return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <BookingNav currentUser={currentUser} onBack={onBack} onDashboard={onDashboard} onEnter={onEnter} />
      <HeroBanner title="Select a Service" subtitle="Choose the medical specialty that best matches your needs" />
      <div className="max-w-5xl mx-auto w-full px-6 py-12 flex-1">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {loading ? (
            [1,2,3,4,5,6].map(i => (
              <div key={i} className="bg-white rounded-2xl p-5 animate-pulse flex flex-col gap-3">
                <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                <div className="h-4 bg-slate-200 rounded w-3/4" />
              </div>
            ))
          ) : specializations.map((s, i) => (
            <button key={s.id} onClick={() => { setSelectedSpec(s); setStep('specialist') }}
              className="bg-white rounded-2xl p-5 text-left border border-slate-200 hover:border-teal-400 hover:shadow-lg transition-all cursor-pointer group flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
                ['bg-teal-50','bg-blue-50','bg-violet-50','bg-amber-50','bg-rose-50','bg-cyan-50'][i % 6]
              }`}>{s.icon}</div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 text-sm group-hover:text-teal-700 transition-colors">{s.name}</p>
              </div>
              <svg className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition-colors shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
              </svg>
            </button>
          ))}
        </div>
        <button onClick={onBack} className="mt-8 text-slate-500 hover:text-teal-700 text-sm flex items-center gap-1 cursor-pointer transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
          Back to Home
        </button>
      </div>
      <BookingFooter />
    </div>
  )

  if (step === 'specialist') return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <BookingNav currentUser={currentUser} onBack={onBack} onDashboard={onDashboard} onEnter={onEnter} />
      <HeroBanner title={`${selectedSpec?.icon} ${selectedSpec?.name} Specialists`} subtitle="Choose your preferred doctor to continue" />
      <div className="max-w-5xl mx-auto w-full px-6 py-10 flex-1">
        <button onClick={() => setStep('service')} className="mb-6 text-slate-500 hover:text-teal-700 text-sm flex items-center gap-1 cursor-pointer transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
          Back to Services
        </button>
        {filteredDoctors.length === 0 ? (
          <div className="py-20 text-center bg-white rounded-2xl border border-slate-200">
            <div className="text-5xl mb-4">🔍</div>
            <p className="text-slate-600 font-semibold">No specialists found for {selectedSpec?.name}</p>
            <p className="text-slate-400 text-sm mt-1">Try another specialization</p>
            <button onClick={() => setStep('service')} className="mt-6 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-lg text-sm cursor-pointer transition-colors">
              Choose Another Service
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredDoctors.map(doc => (
              <DoctorSpecialistCard key={doc.id} doctor={doc} onBook={handleDoctorClick} />
            ))}
          </div>
        )}
      </div>
      <BookingFooter />
    </div>
  )

  if (step === 'book') return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <BookingNav currentUser={currentUser} onBack={onBack} onDashboard={onDashboard} onEnter={onEnter} />
      <HeroBanner title="Complete Your Booking" subtitle="Fill in your details to confirm the appointment" />
      <div className="max-w-2xl mx-auto w-full px-6 py-10 flex-1">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-8 flex-wrap">
          <button onClick={() => setStep('service')} className="hover:text-teal-600 cursor-pointer transition-colors">Services</button>
          <span>›</span>
          <button onClick={() => setStep('specialist')} className="hover:text-teal-600 cursor-pointer transition-colors">{selectedSpec?.name}</button>
          <span>›</span>
          <span className="text-slate-700 font-semibold">Book Appointment</span>
        </div>

        {/* Doctor summary card */}
        <div className="bg-white rounded-2xl border border-teal-100 p-5 flex items-center gap-4 mb-6 shadow-sm">
          <div className={`w-14 h-14 rounded-full ${COLORS[selectedDoctor?.id % COLORS.length]} flex items-center justify-center text-white font-black text-lg shrink-0`}>
            {selectedDoctor?.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()}
          </div>
          <div className="flex-1">
            <p className="font-black text-slate-800">{selectedDoctor?.name}</p>
            <p className="text-teal-600 text-xs font-semibold mt-0.5">{selectedDoctor?.specializations?.map(s => s.name).join(' · ')}</p>
            <div className="flex items-center gap-3 mt-1">
              {selectedDoctor?.fees && (
                <span className="text-xs text-slate-600 font-semibold">₹{selectedDoctor.fees} <span className="font-normal text-slate-400">Fees</span></span>
              )}
              {selectedDoctor?.experience && (
                <span className="text-xs text-slate-600 font-semibold">{selectedDoctor.experience} yrs <span className="font-normal text-slate-400">Experience</span></span>
              )}
              {selectedDoctor?.license_no && <span className="text-slate-400 text-xs font-mono">{selectedDoctor.license_no}</span>}
            </div>
          </div>
          <span className="shrink-0 text-xs bg-teal-50 text-teal-700 font-bold px-3 py-1.5 rounded-full border border-teal-200">Selected</span>
        </div>

        {/* Patient info — skipped when already logged in */}
        {currentUser ? (
          <div className="bg-teal-50 border border-teal-200 rounded-2xl p-5 mb-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-teal-600 flex items-center justify-center text-white font-black text-base shrink-0">
              {currentUser.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm">{currentUser.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{currentUser.email}{currentUser.patient_id ? ` · ${currentUser.patient_id}` : ''}</p>
            </div>
            <span className="text-xs bg-teal-100 text-teal-700 font-bold px-3 py-1.5 rounded-full border border-teal-200 shrink-0">Booking as you</span>
          </div>
        ) : (
          <>
            {/* Patient type toggle */}
            <div className="mb-5">
              <p className="text-sm font-bold text-slate-700 mb-2">Patient Type</p>
              <div className="flex p-1 bg-slate-100 rounded-xl w-fit gap-1">
                {[['new','New Patient'],['returning','Returning Patient']].map(([val, label]) => (
                  <button key={val} onClick={() => { setPatientType(val); setLookedUp(null); setPidInput('') }}
                    className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                      patientType === val ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}>{label}</button>
                ))}
              </div>
            </div>

            {/* Patient details */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-5">
              {patientType === 'returning' ? (
                <>
                  <p className="text-sm font-bold text-slate-700 mb-4">Enter Your Patient ID</p>
                  <div className="flex gap-2">
                    <input
                      className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-mono uppercase focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                      placeholder="e.g. PKRA34"
                      value={pidInput}
                      onChange={e => { setPidInput(e.target.value.toUpperCase()); setLookedUp(null) }}
                      onKeyDown={e => e.key === 'Enter' && handleLookup()}
                      maxLength={6}
                    />
                    <button onClick={handleLookup} disabled={lookupLoading}
                      className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer">
                      {lookupLoading ? '...' : 'Lookup'}
                    </button>
                  </div>
                  {lookedUp && (
                    <div className="mt-4 flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                      <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold shrink-0">
                        {lookedUp.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-slate-800 text-sm">{lookedUp.name}</p>
                        <p className="text-xs text-slate-400">{lookedUp.gender} · Age {lookedUp.age} · {lookedUp.phone}</p>
                      </div>
                      <span className="text-xs font-mono bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg">{lookedUp.patient_id}</span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-slate-700 mb-4">Your Details <span className="text-slate-400 font-normal text-xs">(we'll create your account)</span></p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Full Name', placeholder: 'Rahul Sharma', value: npName, onChange: setNpName, type: 'text' },
                      { label: 'Age', placeholder: '25', value: npAge, onChange: setNpAge, type: 'number' },
                      { label: 'Phone', placeholder: '9876543210', value: npPhone, onChange: setNpPhone, type: 'tel' },
                      { label: 'Email', placeholder: 'you@email.com', value: npEmail, onChange: setNpEmail, type: 'email' },
                    ].map(f => (
                      <div key={f.label}>
                        <label className="text-xs font-semibold text-slate-600 mb-1 block">{f.label} <span className="text-red-500">*</span></label>
                        <input type={f.type} placeholder={f.placeholder} value={f.value} onChange={e => f.onChange(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100" />
                      </div>
                    ))}
                    <div>
                      <label htmlFor="np-gender" className="text-xs font-semibold text-slate-600 mb-1 block">Gender <span className="text-red-500">*</span></label>
                      <select id="np-gender" value={npGender} onChange={e => setNpGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 text-slate-700">
                        <option value="">— Select —</option>
                        <option>Male</option><option>Female</option><option>Other</option>
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* Appointment Slot Picker */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6 space-y-5">

          {/* Header */}
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-xl font-black text-slate-800">Appointment Slot</h3>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-slate-800">₹{selectedDoctor?.fees || 500} Fees</span>
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <span className="ml-auto px-3 py-1 rounded-full border border-green-400 text-green-600 text-xs font-bold">Cashless</span>
          </div>

          {/* Date Selector */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-slate-600">Select Date</span>
              <div className="flex gap-2">
                <button onClick={() => setDateOffset(o => Math.max(0, o - 4))}
                  disabled={dateOffset === 0}
                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-400 disabled:opacity-30 cursor-pointer transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
                  </svg>
                </button>
                <button onClick={() => setDateOffset(o => o + 4)}
                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-400 cursor-pointer transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                  </svg>
                </button>
              </div>
            </div>

            {slotsLoading ? (
              <p className="text-xs text-slate-400">Loading available slots…</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 4 }).map((_, i) => {
                  const d = new Date(); d.setDate(d.getDate() + dateOffset + i + 1)
                  const yyyy = d.getFullYear()
                  const mm   = String(d.getMonth() + 1).padStart(2, '0')
                  const dd   = String(d.getDate()).padStart(2, '0')
                  const iso  = `${yyyy}-${mm}-${dd}`
                  const dayName  = DAYS_OF_WEEK[d.getDay()]
                  const shortDay = dayName.slice(0, 3)
                  const monthShort = d.toLocaleDateString('en-IN', { month: 'short' })
                  const slotCount = doctorSlots.filter(s => s.day_of_week === dayName).length
                  const isSelected = apptDate === iso
                  return (
                    <button key={iso} onClick={() => { setApptDate(iso); setSelectedSlot(null); fetchBookedSlots(selectedDoctor?.id, iso) }}
                      className={`rounded-2xl border-2 overflow-hidden text-center transition-all cursor-pointer ${
                        isSelected ? 'border-blue-500' : 'border-slate-200 hover:border-slate-300'
                      }`}>
                      <div className="px-2 py-3">
                        <p className="text-xs text-slate-500 mb-0.5">{shortDay}</p>
                        <p className={`text-base font-black ${isSelected ? 'text-slate-800' : 'text-slate-700'}`}>{d.getDate()} {monthShort}</p>
                      </div>
                      <div className={`px-2 py-2 text-sm font-bold ${slotCount > 0 ? 'text-orange-600 bg-orange-50' : 'text-blue-500 bg-blue-50'}`}>
                        {slotCount > 0 ? `${slotCount} Slots` : 'No Slots'}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Time Slots */}
          {apptDate && !slotsLoading && (
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-3">Select Time</p>
              {availableSlotsForDate.length === 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-medium">
                  No slots available for this day. Please choose a different date.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {availableSlotsForDate.map(s => (
                    <button key={s.id} onClick={() => setSelectedSlot(s.id === selectedSlot ? null : s.id)}
                      className={`py-3 px-4 rounded-xl border-2 text-sm font-semibold text-center transition-all cursor-pointer ${
                        selectedSlot === s.id
                          ? 'border-blue-500 text-blue-600 bg-blue-50'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}>
                      {fmtSlotTime(s.start_time)} - {fmtSlotTime(s.end_time)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Reason / Chief Complaint</label>
            <input placeholder="e.g. Routine check-up" value={reason} onChange={e => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </div>

          {/* Selected slot summary */}
          {apptDate && selectedSlot && (() => {
            const slot = availableSlotsForDate.find(s => s.id === selectedSlot)
            const d = new Date(apptDate + 'T00:00:00')
            const shortDay = DAYS_OF_WEEK[d.getDay()].slice(0, 3)
            const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '-')
            return (
              <div className="border-t border-slate-100 pt-4 text-center">
                <p className="text-xs text-slate-400 mb-1">Selected appointment slot</p>
                <p className="text-base font-black text-slate-800">
                  {dateStr} • {shortDay} • {fmtSlotTime(slot?.start_time)} - {fmtSlotTime(slot?.end_time)}
                </p>
              </div>
            )
          })()}
        </div>

        <button onClick={handleBook} disabled={bookLoading}
          className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black text-sm tracking-wider rounded-xl cursor-pointer transition-colors shadow-lg">
          {bookLoading ? 'Booking...' : 'Confirm Slot'}
        </button>
      </div>
      <BookingFooter />
    </div>
  )

  // Done
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <BookingNav currentUser={currentUser} onBack={onBack} onDashboard={onDashboard} onEnter={onEnter} />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-4xl mb-6 shadow-sm">✅</div>
        <h2 className="text-3xl font-black text-slate-800 mb-2">Appointment Confirmed!</h2>
        <p className="text-slate-500 text-sm mb-1">
          Booked with <span className="font-bold text-teal-700">{selectedDoctor?.name}</span> on <span className="font-bold">{apptDate}</span>
        </p>
        <p className="text-slate-400 text-xs mb-6">You will receive a confirmation notification shortly.</p>

        {/* Invoice summary */}
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-6">
          <div className="bg-teal-600 px-6 py-3 flex items-center justify-between">
            <span className="text-white font-bold text-sm">Invoice Summary</span>
            <span className="text-teal-100 text-xs">Auto-generated</span>
          </div>
          <div className="px-6 py-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor</span>
              <span className="font-semibold text-slate-800">{selectedDoctor?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Specialization</span>
              <span className="font-semibold text-slate-800">{selectedDoctor?.specializations?.map(s => s.name).join(', ') || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date</span>
              <span className="font-semibold text-slate-800">{apptDate}</span>
            </div>
            <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
              <span className="font-bold text-slate-700">Consultation Fees</span>
              <span className="text-xl font-black text-teal-700">₹{selectedDoctor?.fees || 500}</span>
            </div>
          </div>
        </div>

        {bookedPatientId && (
          <div className="mb-10 w-full max-w-sm bg-white border-2 border-teal-200 rounded-2xl px-8 py-7 shadow-sm">
            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 mx-auto mb-3">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"/>
              </svg>
            </div>
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-2">Your Patient ID</p>
            <p className="text-4xl font-black tracking-widest text-teal-800 font-mono mb-3">{bookedPatientId}</p>
            <p className="text-xs text-slate-500 leading-relaxed">Save this ID — you'll need it for future bookings as a <strong>Returning Patient</strong>.</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <button onClick={onDashboard || onBack}
            className="px-7 py-3 border-2 border-teal-600 text-teal-600 hover:bg-teal-600 hover:text-white font-bold text-sm rounded-xl transition-all cursor-pointer">
            {currentUser ? 'Back to Dashboard' : 'Back to Home'}
          </button>
          <button onClick={() => {
            const doc = new jsPDF({ unit: 'mm', format: 'a4' })
            const W = 210, margin = 20
            doc.setFillColor(13, 148, 136)
            doc.rect(0, 0, W, 42, 'F')
            doc.setTextColor(255,255,255); doc.setFontSize(22); doc.setFont('helvetica','bold')
            doc.text('ClinicPortal', margin, 18)
            doc.setFontSize(9); doc.setFont('helvetica','normal')
            doc.text('Healthcare Management System', margin, 25)
            doc.setFontSize(20); doc.setFont('helvetica','bold'); doc.text('INVOICE', W-margin, 18, {align:'right'})
            doc.setFontSize(9); doc.setFont('helvetica','normal')
            doc.text(`Date: ${new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}`, W-margin, 25, {align:'right'})
            doc.setTextColor(100,116,139); doc.setFontSize(8); doc.setFont('helvetica','bold')
            doc.text('BILL TO', margin, 54)
            doc.setTextColor(30,41,59); doc.setFontSize(13); doc.setFont('helvetica','bold')
            doc.text(currentUser?.name || 'Patient', margin, 62)
            doc.setFontSize(9); doc.setFont('helvetica','normal'); doc.setTextColor(100,116,139)
            doc.text(`Patient ID: ${currentUser?.patient_id || bookedPatientId || '—'}`, margin, 69)
            doc.setDrawColor(226,232,240); doc.setLineWidth(0.4); doc.line(margin,76,W-margin,76)
            let y = 84
            doc.setFillColor(241,245,249); doc.rect(margin,y-5,W-margin*2,10,'F')
            doc.setTextColor(100,116,139); doc.setFontSize(8); doc.setFont('helvetica','bold')
            doc.text('DESCRIPTION', margin+3, y+1); doc.text('DETAILS', W-margin-3, y+1, {align:'right'})
            const row = (lbl, val, yy) => {
              doc.setFont('helvetica','normal'); doc.setTextColor(100,116,139); doc.setFontSize(9)
              doc.text(lbl, margin+3, yy); doc.setTextColor(30,41,59); doc.setFont('helvetica','bold')
              doc.text(String(val), W-margin-3, yy, {align:'right'})
              doc.setDrawColor(241,245,249); doc.setLineWidth(0.3); doc.line(margin,yy+3,W-margin,yy+3)
            }
            y+=12; row('Doctor', selectedDoctor?.name || '—', y)
            y+=12; row('Specialization', selectedDoctor?.specializations?.map(s=>s.name).join(', ') || '—', y)
            y+=12; row('Appointment Date', apptDate, y)
            y+=12; row('Payment Mode', 'Cashless', y)
            if (reason) { y+=12; row('Reason', reason, y) }
            y+=16
            doc.setFillColor(13,148,136); doc.rect(margin,y,W-margin*2,16,'F')
            doc.setTextColor(255,255,255); doc.setFontSize(11); doc.setFont('helvetica','bold')
            doc.text('Total Amount', margin+5, y+10)
            doc.setFontSize(14); doc.text(`Rs. ${selectedDoctor?.fees || 500}`, W-margin-5, y+10, {align:'right'})
            doc.setTextColor(148,163,184); doc.setFontSize(8); doc.setFont('helvetica','normal')
            doc.text('Thank you for choosing ClinicPortal', W/2, 272, {align:'center'})
            doc.text('This is a system-generated invoice and does not require a signature.', W/2, 278, {align:'center'})
            doc.save(`invoice-${apptDate}.pdf`)
          }}
            className="flex items-center gap-2 px-7 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Download Invoice
          </button>
          {!currentUser && (
            <button onClick={() => onEnter(null)}
              className="px-7 py-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer">
              Sign In to Portal
            </button>
          )}
        </div>
      </div>
      <BookingFooter />
    </div>
  )
}

// ── Doctor Specialist Card ────────────────────────────────────────────────────
function DoctorSpecialistCard({ doctor, onBook }) {
  const avatarUrl = doctor.avatar_url ? `${BASE}${doctor.avatar_url}` : null
  const initials  = doctor.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
  const color     = COLORS[doctor.id % COLORS.length]

  return (
    <div className="bg-white rounded-2xl border border-slate-200 hover:border-teal-300 hover:shadow-lg transition-all p-5 flex items-center gap-4 group">
      <div className="shrink-0">
        {avatarUrl ? (
          <img src={avatarUrl} alt={doctor.name} className="w-16 h-16 rounded-full object-cover ring-4 ring-slate-100 group-hover:ring-teal-100 transition-all" />
        ) : (
          <div className={`w-16 h-16 rounded-full ${color} flex items-center justify-center text-white text-lg font-black ring-4 ring-slate-100 group-hover:ring-teal-100 transition-all`}>
            {initials}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-black text-slate-800 text-sm">{doctor.name}</p>
        {doctor.specializations?.length > 0 && (
          <p className="text-teal-600 text-xs font-semibold mt-0.5">{doctor.specializations.map(s => s.name).join(' · ')}</p>
        )}
        {doctor.license_no && <p className="text-slate-400 text-xs font-mono mt-0.5">{doctor.license_no}</p>}
      </div>
      <button onClick={() => onBook(doctor)}
        className="shrink-0 bg-teal-50 hover:bg-teal-600 border border-teal-200 hover:border-teal-600 text-teal-700 hover:text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap">
        Book Now
      </button>
    </div>
  )
}

// Exported for use inside the logged-in portal (patient sidebar "Book Appointment" tab).
// Wraps BookAppointmentPage: hides the Sign In button (user is already in), calls onDone when done.
export function BookAppointment({ currentUser, onDone }) {
  return (
    <BookAppointmentPage
      currentUser={currentUser}
      onBack={onDone}
      onDashboard={onDone}
      onEnter={() => {}}
    />
  )
}
