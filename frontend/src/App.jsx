import { useCallback, useEffect, useState, Component } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { api } from './api'
import { Homepage, BookAppointment } from './components/Homepage'
import { ToastContainer } from './components/interactive'
import { LoginPage } from './components/LoginPage'
import { Appointments, Billing, ChangePassword, Dashboard, Doctors, DoctorDashboard, EditProfile, Notifications, PatientDashboard, Patients, Specializations } from './components/pages'

const GW = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:80'

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(e) { return { error: e } }
  render() {
    if (this.state.error) return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-8">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-red-200 p-8 shadow-sm">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Something went wrong</h2>
          <p className="text-sm text-red-600 font-mono bg-red-50 p-3 rounded-lg mb-4 break-all">
            {this.state.error.message}
          </p>
          <button onClick={() => { this.setState({ error: null }); window.location.reload() }}
            className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold px-5 py-2 rounded-lg cursor-pointer">
            Reload
          </button>
        </div>
      </div>
    )
    return this.props.children
  }
}

const NAV = [
  {
    key: 'Dashboard',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
      </svg>
    ),
  },
  {
    key: 'Patients',
    adminOnly: true,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
      </svg>
    ),
  },
  {
    key: 'Appointments',
    adminOnly: true,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
      </svg>
    ),
  },
  {
    key: 'Billing',
    adminOnly: true,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"/>
      </svg>
    ),
  },
  {
    key: 'Doctors',
    adminOnly: true,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
    ),
  },
  {
    key: 'Specializations',
    adminOnly: true,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
      </svg>
    ),
  },
  {
    key: 'Notifications',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
      </svg>
    ),
  },
  {
    key: 'Edit Profile',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
      </svg>
    ),
  },
]

// Nav shown only to patients
const PROFILE_NAV_ITEM = {
  key: 'Edit Profile',
  icon: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
    </svg>
  ),
}

const PATIENT_NAV = [
  {
    key: 'Dashboard',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
      </svg>
    ),
  },
  {
    key: 'Book Appointment',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
      </svg>
    ),
  },
  {
    key: 'Notifications',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
      </svg>
    ),
  },
  PROFILE_NAV_ITEM,
  {
    key: 'Change Password',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
      </svg>
    ),
  },
]

const DOCTOR_NAV = [
  {
    key: 'Dashboard',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
      </svg>
    ),
  },
  {
    key: 'My Appointments',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
      </svg>
    ),
  },
  {
    key: 'My Patients',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
      </svg>
    ),
  },
  {
    key: 'My Slots',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
    ),
  },
  {
    key: 'Notifications',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
      </svg>
    ),
  },
  PROFILE_NAV_ITEM,
  {
    key: 'Change Password',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
      </svg>
    ),
  },
]

function App() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('Dashboard')
  const [pendingDoctor, setPendingDoctor] = useState(null)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem('clinic_user'))
      if (!u || !u.id || !u.role) { localStorage.removeItem('clinic_user'); localStorage.removeItem('clinic_token'); return null }
      return u
    } catch { return null }
  })
  const [patients, setPatients] = useState([])
  const [appointments, setAppointments] = useState([])
  const [notifications, setNotifications] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [seenNotifCount, setSeenNotifCount] = useState(
    () => parseInt(localStorage.getItem('seen_notif_count') || '0', 10)
  )

  const handleLogin = (user) => {
    setCurrentUser(user)
    setTab('Dashboard')
    if (pendingDoctor) setTab('Appointments')
    navigate('/portal')
  }

  const handleLogout = () => {
    localStorage.removeItem('clinic_token')
    localStorage.removeItem('clinic_user')
    localStorage.removeItem('seen_notif_count')
    setCurrentUser(null)
    setPendingDoctor(null)
    setSeenNotifCount(0)
    navigate('/')
  }

  const handleProfileUpdate = (updatedUser) => {
    setCurrentUser(updatedUser)
    localStorage.setItem('clinic_user', JSON.stringify(updatedUser))
  }

  const handleEnterWithDoctor = (doctor) => {
    setPendingDoctor(doctor)
    navigate('/login')
  }

  const handleBookDoctor = (doctor) => {
    setPendingDoctor(doctor)
    setTab(doctor ? 'Appointments' : 'Dashboard')
    navigate('/portal')
  }

  const unseenCount = Math.max(0, notifications.length - seenNotifCount)

  const handleTabChange = (key) => {
    if (key === 'Notifications') {
      setSeenNotifCount(notifications.length)
      localStorage.setItem('seen_notif_count', notifications.length)
    }
    setTab(key)
    setSidebarOpen(false)
  }

  const refresh = useCallback(async () => {
    const [p, a, n] = await Promise.all([
      currentUser?.role === 'admin' ? api.patients.list().catch(() => []) : Promise.resolve([]),
      api.appointments.list().catch(() => []),
      api.notifications.list().catch(() => []),
    ])
    setPatients(p)
    setAppointments(a)
    setNotifications(n)
  }, [currentUser?.role])

  useEffect(() => { refresh() }, [refresh])

  const patientMap = Object.fromEntries(patients.map(p => [p.id, p.name]))
  const pageProps = { patients, appointments, notifications, onRefresh: refresh, patientMap, currentUser, pendingDoctor, onClearPendingDoctor: () => setPendingDoctor(null) }

  const PortalLayout = () => {
    if (!currentUser) return <Navigate to="/login" replace />
    return (
      <div className="flex h-screen bg-slate-100 overflow-hidden">

        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`
          fixed lg:static inset-y-0 left-0 z-30
          w-64 bg-slate-900 flex flex-col
          transform transition-transform duration-200
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="px-6 py-5 border-b border-slate-700/50">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                </svg>
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-tight">Clinic Portal</p>
                <p className="text-slate-400 text-xs hover:text-slate-300 transition-colors">← Back to Home</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Main Menu</p>
            {(currentUser?.role === 'patient' ? PATIENT_NAV : currentUser?.role === 'doctor' ? DOCTOR_NAV : NAV.filter(item => !item.adminOnly || currentUser?.role === 'admin')).map(item => (
              <button
                key={item.key}
                onClick={() => handleTabChange(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                  tab === item.key
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {item.icon}
                {item.key}
                {item.key === 'Notifications' && unseenCount > 0 && (
                  <span className="ml-auto bg-blue-500/30 text-blue-300 text-xs font-bold px-1.5 py-0.5 rounded-full">
                    {unseenCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="px-4 py-4 border-t border-slate-700/50">
            {currentUser?.role === 'patient' && currentUser?.patient_id && (
              <div className="mb-3 px-3 py-2.5 rounded-lg bg-teal-900/60 border border-teal-700/50">
                <p className="text-xs text-teal-400 font-semibold uppercase tracking-widest mb-0.5">Your Patient ID</p>
                <p className="text-base font-extrabold text-white font-mono tracking-widest">{currentUser.patient_id}</p>
                <p className="text-xs text-teal-500 mt-0.5">Use this for future bookings</p>
              </div>
            )}
            <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-slate-800">
              {currentUser?.avatar_url ? (
                <img src={`${GW}${currentUser.avatar_url}`} className="w-7 h-7 rounded-full object-cover shrink-0" alt="" />
              ) : (
                <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {currentUser?.name?.[0]?.toUpperCase() || 'A'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{currentUser?.name || 'Admin User'}</p>
                <p className="text-xs text-slate-500 capitalize">{currentUser?.role || 'admin'}</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-14 bg-white border-b border-slate-200 flex items-center px-6 gap-4 shrink-0 shadow-sm">
            <button
              className="lg:hidden text-slate-500 hover:text-slate-700 cursor-pointer"
              onClick={() => setSidebarOpen(true)}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>

            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="text-slate-300">/</span>
              <span className="text-slate-800 font-semibold">{tab}</span>
            </div>

            <div className="ml-auto flex items-center gap-5">
              <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                All systems operational
              </span>
              <div className="relative group">
                {currentUser?.avatar_url ? (
                  <img src={`${GW}${currentUser.avatar_url}`} className="w-8 h-8 rounded-full object-cover cursor-pointer" alt="" />
                ) : (
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold cursor-pointer select-none">
                    {currentUser?.name?.[0]?.toUpperCase() || 'A'}
                  </div>
                )}
                <div className="absolute right-0 top-full mt-1.5 w-36 bg-white border border-slate-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-700 truncate">{currentUser?.name}</p>
                    <p className="text-xs text-slate-400 capitalize">{currentUser?.role}</p>
                  </div>
                  <button
                    onClick={handleLogout}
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
          </header>

          <main className="flex-1 overflow-y-auto p-6">
            <div className="max-w-6xl mx-auto">
              {currentUser?.role === 'patient' ? (
                <>
                  {tab === 'Dashboard'         && <PatientDashboard currentUser={currentUser} notifications={notifications} onRefresh={refresh} onBookAppointment={() => setTab('Book Appointment')} />}
                  {tab === 'Book Appointment'  && <BookAppointment currentUser={currentUser} onDone={() => { refresh(); setTab('Dashboard') }} />}
                  {tab === 'Notifications'     && <Notifications {...pageProps} />}
                  {tab === 'Edit Profile'      && <EditProfile currentUser={currentUser} onUpdate={handleProfileUpdate} />}
                  {tab === 'Change Password'   && <ChangePassword onLogout={handleLogout} />}
                  {!['Dashboard','Book Appointment','Notifications','Edit Profile','Change Password'].includes(tab) && <PatientDashboard currentUser={currentUser} notifications={notifications} onRefresh={refresh} onBookAppointment={() => setTab('Book Appointment')} />}
                </>
              ) : currentUser?.role === 'doctor' ? (
                <>
                  {tab === 'Dashboard'       && <DoctorDashboard currentUser={currentUser} onRefresh={refresh} initialTab="overview" />}
                  {tab === 'My Appointments' && <DoctorDashboard currentUser={currentUser} onRefresh={refresh} initialTab="appointments" />}
                  {tab === 'My Patients'     && <DoctorDashboard currentUser={currentUser} onRefresh={refresh} initialTab="patients" />}
                  {tab === 'My Slots'        && <DoctorDashboard currentUser={currentUser} onRefresh={refresh} initialTab="slots" />}
                  {tab === 'Notifications'   && <Notifications {...pageProps} />}
                  {tab === 'Edit Profile'    && <EditProfile currentUser={currentUser} onUpdate={handleProfileUpdate} />}
                  {tab === 'Change Password' && <ChangePassword onLogout={handleLogout} />}
                  {!['Dashboard','My Appointments','My Patients','My Slots','Notifications','Edit Profile','Change Password'].includes(tab) && <DoctorDashboard currentUser={currentUser} onRefresh={refresh} initialTab="overview" />}
                </>
              ) : (
                <>
                  {tab === 'Dashboard'        && <Dashboard     {...pageProps} />}
                  {tab === 'Patients'         && <Patients       {...pageProps} />}
                  {tab === 'Doctors'          && <Doctors        {...pageProps} />}
                  {tab === 'Specializations'  && <Specializations onRefresh={refresh} />}
                  {tab === 'Appointments'     && <Appointments   {...pageProps} />}
                  {tab === 'Billing'          && <Billing        {...pageProps} />}
                  {tab === 'Notifications'    && <Notifications  {...pageProps} />}
                  {tab === 'Edit Profile'     && <EditProfile currentUser={currentUser} onUpdate={handleProfileUpdate} />}
                  {tab === 'Change Password'  && <ChangePassword onLogout={handleLogout} />}
                  {!['Dashboard','Patients','Doctors','Specializations','Appointments','Billing','Notifications','Edit Profile','Change Password'].includes(tab) && <Dashboard {...pageProps} />}
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<Homepage onEnter={handleEnterWithDoctor} onBookDoctor={handleBookDoctor} currentUser={currentUser} onLogout={handleLogout} />} />
        <Route path="/login" element={
          currentUser
            ? <Navigate to="/portal" replace />
            : <LoginPage onLogin={handleLogin} pendingDoctor={pendingDoctor} />
        } />
        <Route path="/portal" element={<PortalLayout />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default function AppWithBoundary() {
  return <ErrorBoundary><App /></ErrorBoundary>
}
