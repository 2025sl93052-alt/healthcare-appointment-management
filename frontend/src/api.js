const GW = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:80'

const API = {
  patient:      GW,
  appointment:  GW,
  billing:      GW,
  notification: GW,
}

function getToken() {
  return localStorage.getItem('clinic_token')
}

async function request(base, path, options = {}) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(base + path, {
    headers,
    ...options,
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || data.message || res.statusText)
  return data
}

export const api = {
  health: {
    patient:      () => fetch(API.patient      + '/health', { signal: AbortSignal.timeout(2000) }),
    appointment:  () => fetch(API.appointment  + '/health', { signal: AbortSignal.timeout(2000) }),
    billing:      () => fetch(API.billing      + '/health', { signal: AbortSignal.timeout(2000) }),
    notification: () => fetch(API.notification + '/health', { signal: AbortSignal.timeout(2000) }),
  },
  metrics: {
    patient:      () => request(API.patient,      '/metrics'),
    appointment:  () => request(API.appointment,  '/metrics'),
    billing:      () => request(API.billing,      '/metrics'),
    notification: () => request(API.notification, '/metrics'),
  },
  auth: {
    login:          (body) => request(API.patient, '/auth/login',           { method: 'POST', body }),
    register:       (body) => request(API.patient, '/auth/register',        { method: 'POST', body }),
    me:             ()     => request(API.patient, '/auth/me'),
    changePassword: (body) => request(API.patient, '/auth/change-password', { method: 'PUT',  body }),
    updateProfile:  (body) => request(API.patient, '/auth/profile',         { method: 'PUT',  body }),
  },
  users: {
    list:    (role) => request(API.patient, role ? `/users?role=${role}` : '/users'),
    get:     (id)   => request(API.patient, `/users/${id}`),
    avatar:  (id, file) => {
      const token = getToken()
      const form = new FormData()
      form.append('avatar', file)
      return fetch(`${API.patient}/users/${id}/avatar`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      }).then(r => r.json())
    },
  },
  doctors: {
    list:    ()         => request(API.patient, '/doctors'),
    get:     (id)       => request(API.patient, `/users/${id}`),
    update:  (id, body) => request(API.patient, `/users/${id}`, { method: 'PUT', body }),
    delete:  (id)       => request(API.patient, `/users/${id}`, { method: 'DELETE' }),
    slots:      (id)   => request(API.patient, `/doctors/${id}/slots`),
    addSlot:    (body) => request(API.patient, '/doctors/me/slots', { method: 'POST', body }),
    removeSlot: (id)   => request(API.patient, `/doctors/me/slots/${id}`, { method: 'DELETE' }),
    updateMe:   (body) => request(API.patient, '/doctors/me', { method: 'PUT', body }),
    blockedDates:       (id)   => request(API.patient, `/doctors/${id}/blocked-dates`),
    addBlockedDate:     (body) => request(API.patient, '/doctors/me/blocked-dates', { method: 'POST', body }),
    removeBlockedDate:  (id)   => request(API.patient, `/doctors/me/blocked-dates/${id}`, { method: 'DELETE' }),
  },
  specializations: {
    list:   ()     => request(API.patient, '/specializations'),
    create: (body) => request(API.patient, '/specializations', { method: 'POST', body }),
    delete: (id)   => request(API.patient, `/specializations/${id}`, { method: 'DELETE' }),
    assign: (doctorId, specialization_ids) =>
      request(API.patient, `/users/${doctorId}/specializations`, { method: 'POST', body: { specialization_ids } }),
  },
  patients: {
    list:   ()           => request(API.patient, '/patients'),
    create: (body)       => request(API.patient, '/patients', { method: 'POST', body }),
    lookup: (patient_id) => request(API.patient, `/patients/lookup/${patient_id}`),
  },
  appointments: {
    list:        (params) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : ''
      return request(API.appointment, `/appointments${qs}`)
    },
    bookedSlots: (doctor_id, date) => request(API.appointment, `/appointments/booked-slots?doctor_id=${doctor_id}&date=${date}`),
    create:      (body)       => request(API.appointment, '/appointments', { method: 'POST', body }),
    reschedule:  (id, body)   => request(API.appointment, `/appointments/${id}`, { method: 'PUT', body }),
    cancel:      (id)         => request(API.appointment, `/appointments/${id}`, { method: 'DELETE' }),
  },
  invoices: {
    list: ()              => request(API.billing, '/invoices'),
    get:  (appointmentId) => request(API.billing, `/invoices/by-appointment/${appointmentId}`),
  },
  notifications: {
    list: () => request(API.notification, '/notifications'),
  },
}
