import { useEffect, useRef, useState } from 'react'
import { jsPDF } from 'jspdf'
import {
  Bar, BarChart, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { api } from '../api'
import { AnimatedNumber, Drawer, DrawerField, toast } from './interactive'
import {
  Alert, Badge, Button, Card, Divider, EmptyRow,
  Input, PageHeader, SectionTitle, Select, StatCard, Table, TableSkeleton, Td, Tr,
} from './ui'

// ── PDF Invoice Generator ─────────────────────────────────────────────────────
function generateInvoicePDF({ patientName, patientId, doctor, specialization, appointmentDate, appointmentRef, amount, status, reason, invoiceRef }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, margin = 20

  // Header background
  doc.setFillColor(13, 148, 136) // teal-600
  doc.rect(0, 0, W, 42, 'F')

  // Logo text
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('ClinicPortal', margin, 18)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('Healthcare Management System', margin, 25)

  // Invoice label top-right
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('INVOICE', W - margin, 18, { align: 'right' })
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(`Ref: ${invoiceRef}`, W - margin, 25, { align: 'right' })
  doc.text(`Date: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, W - margin, 31, { align: 'right' })

  // Bill To section
  doc.setTextColor(100, 116, 139) // slate-500
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('BILL TO', margin, 54)
  doc.setTextColor(30, 41, 59) // slate-800
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(patientName, margin, 62)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 116, 139)
  doc.text(`Patient ID: ${patientId || '—'}`, margin, 69)

  // Divider
  doc.setDrawColor(226, 232, 240) // slate-200
  doc.setLineWidth(0.4)
  doc.line(margin, 76, W - margin, 76)

  // Details table header
  let y = 84
  doc.setFillColor(241, 245, 249) // slate-100
  doc.rect(margin, y - 5, W - margin * 2, 10, 'F')
  doc.setTextColor(100, 116, 139)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('DESCRIPTION', margin + 3, y + 1)
  doc.text('DETAILS', W - margin - 3, y + 1, { align: 'right' })

  const row = (label, value, yy) => {
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.setFontSize(9)
    doc.text(label, margin + 3, yy)
    doc.setTextColor(30, 41, 59)
    doc.setFont('helvetica', 'bold')
    doc.text(String(value), W - margin - 3, yy, { align: 'right' })
    doc.setDrawColor(241, 245, 249)
    doc.setLineWidth(0.3)
    doc.line(margin, yy + 3, W - margin, yy + 3)
  }

  y += 12
  row('Doctor', doctor, y);            y += 12
  row('Specialization', specialization || '—', y); y += 12
  row('Appointment Date', appointmentDate, y);      y += 12
  row('Appointment Ref', appointmentRef, y);        y += 12
  if (reason) { row('Reason', reason, y); y += 12 }
  row('Payment Mode', 'Cashless', y); y += 12

  // Total box
  y += 4
  doc.setFillColor(13, 148, 136)
  doc.rect(margin, y, W - margin * 2, 16, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('Total Amount', margin + 5, y + 10)
  doc.setFontSize(14)
  doc.text(`Rs. ${amount}`, W - margin - 5, y + 10, { align: 'right' })

  // Status badge
  y += 24
  doc.setFillColor(209, 250, 229) // emerald-100
  doc.roundedRect(margin, y, 36, 8, 2, 2, 'F')
  doc.setTextColor(6, 95, 70) // emerald-900
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text(status || 'GENERATED', margin + 18, y + 5.5, { align: 'center' })

  // Footer
  doc.setTextColor(148, 163, 184) // slate-400
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text('Thank you for choosing ClinicPortal', W / 2, 272, { align: 'center' })
  doc.text('This is a system-generated invoice and does not require a signature.', W / 2, 278, { align: 'center' })

  doc.save(`invoice-${invoiceRef}.pdf`)
}

function fmt(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function useForm(init) {
  const [form, setForm] = useState(init)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const reset = () => setForm(init)
  return [form, set, reset]
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const Icons = {
  users:    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>,
  calendar: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>,
  bell:     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>,
  check:    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>,
  stethoscope: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>,
}

// ── Shared helpers ────────────────────────────────────────────────────────────
const DAYS_ORDER = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

function fmtTime(t) {
  if (!t) return '—'
  const [h, m] = t.split(':').map(Number)
  const ampm = h < 12 ? 'AM' : 'PM'
  const h12 = h % 12 || 12
  return `${h12}:${String(m).padStart(2,'0')} ${ampm}`
}

function statusColor(s) {
  if (s === 'BOOKED')          return 'teal'
  if (s === 'CANCELLED')       return 'red'
  if (s === 'PENDING_BILLING') return 'yellow'
  return 'gray'
}

// ── Doctor Dashboard (overview) ───────────────────────────────────────────────
function DoctorOverview({ appointments, loading, onRefresh }) {
  const today = new Date().toISOString().split('T')[0]
  const upcoming    = appointments.filter(a => a.status !== 'CANCELLED' && a.appointment_date >= today)
  const past        = appointments.filter(a => a.status === 'CANCELLED' || a.appointment_date < today)
  const todayAppts  = appointments.filter(a => a.appointment_date === today)

  const monthlyData = (() => {
    const counts = {}
    appointments.forEach(a => {
      const d = new Date(a.appointment_date)
      if (!a.appointment_date || isNaN(d.getTime())) return
      const key = d.toLocaleDateString('en-US', { month: 'short' })
      counts[key] = (counts[key] || 0) + 1
    })
    return Object.entries(counts).slice(-6).map(([month, count]) => ({ month, count }))
  })()

  const statusData = [
    { name: 'Booked',          value: appointments.filter(a => a.status === 'BOOKED').length,          color: '#14b8a6' },
    { name: 'Pending Billing', value: appointments.filter(a => a.status === 'PENDING_BILLING').length, color: '#f59e0b' },
    { name: 'Cancelled',       value: appointments.filter(a => a.status === 'CANCELLED').length,       color: '#ef4444' },
  ].filter(d => d.value > 0)

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Icons.calendar} label="Total"    value={<AnimatedNumber value={appointments.length} />} accent="blue" />
        <StatCard icon={Icons.check}    label="Upcoming" value={<AnimatedNumber value={upcoming.length} />}     accent="teal" />
        <StatCard icon={Icons.users}    label="Past"     value={<AnimatedNumber value={past.length} />}         accent="violet" />
        <StatCard icon={Icons.bell}     label="Today"    value={<AnimatedNumber value={todayAppts.length} />}   accent="amber" />
      </div>

      {todayAppts.length > 0 && (
        <Card noPad className="mb-6">
          <div className="p-4 border-b border-slate-100">
            <SectionTitle>Today's Schedule</SectionTitle>
          </div>
          <Table headers={["Patient", "Time Slot", "Status"]}>
            {todayAppts.map(a => (
              <Tr key={a.id}>
                <Td><span className="font-medium text-slate-700">{a.patientName || <span className="font-mono text-xs text-slate-400">{a.patient_id}</span>}</span></Td>
                <Td><span className="text-slate-500 text-sm">{a.slot_time ? fmtTime(a.slot_time) : '—'}</span></Td>
                <Td><Badge color={statusColor(a.status)}>{a.status.replace('_', ' ')}</Badge></Td>
              </Tr>
            ))}
          </Table>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <SectionTitle>Appointments by Month</SectionTitle>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyData}>
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
                <Bar dataKey="count" barSize={28} fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[180px] flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          )}
        </Card>
        <Card>
          <SectionTitle>By Status</SectionTitle>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                  {statusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 12, color: '#94a3b8' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[180px] flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          )}
        </Card>
      </div>
    </div>
  )
}

// ── Doctor Appointments tab ───────────────────────────────────────────────────
function DoctorAppointments({ appointments, loading, onRefresh }) {
  const [drawer, setDrawer]             = useState(null)
  const [rescheduleId, setRescheduleId] = useState(null)
  const [rescheduleAppt, setRescheduleAppt] = useState(null)
  const [newDate, setNewDate]           = useState('')
  const [rescheduleSlots, setRescheduleSlots] = useState([])
  const [rescheduleSlot, setRescheduleSlot]   = useState(null)
  const [rBookedSlotIds, setRBookedSlotIds]   = useState([])
  const [rDateOffset, setRDateOffset]         = useState(0)
  const [rSlotsLoading, setRSlotsLoading]     = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [filter, setFilter]             = useState('upcoming')

  const today = new Date().toISOString().split('T')[0]
  const upcoming = appointments.filter(a => a.status !== 'CANCELLED' && a.appointment_date >= today)
  const past     = appointments.filter(a => a.status === 'CANCELLED' || a.appointment_date < today)
  const shown    = filter === 'upcoming' ? upcoming : past

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return
    setActionLoading(true)
    try {
      await api.appointments.cancel(id)
      toast('Appointment cancelled.')
      onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setActionLoading(false)
  }

  const openReschedule = async (a) => {
    setRescheduleId(a.id)
    setRescheduleAppt(a)
    setNewDate('')
    setRescheduleSlot(null)
    setRDateOffset(0)
    setRSlotsLoading(true)
    try {
      const slots = await api.doctors.slots(a.doctor_id).catch(() => [])
      setRescheduleSlots(slots)
    } catch { setRescheduleSlots([]) }
    setRSlotsLoading(false)
  }

  const closeReschedule = () => {
    setRescheduleId(null); setRescheduleAppt(null)
    setNewDate(''); setRescheduleSlot(null)
    setRescheduleSlots([]); setRDateOffset(0)
  }

  const handleReschedule = async () => {
    if (!newDate) return toast('Pick a new date.', 'error')
    if (rescheduleSlots.length > 0 && !rescheduleSlot) return toast('Please select a time slot.', 'error')
    setActionLoading(true)
    try {
      const slotObj = rescheduleSlots.find(s => s.id === rescheduleSlot)
      await api.appointments.reschedule(rescheduleId, {
        appointment_date: newDate,
        slot_id:    slotObj?.id         || null,
        slot_start: slotObj?.start_time || null,
        slot_end:   slotObj?.end_time   || null,
      })
      toast('Appointment rescheduled!')
      closeReschedule()
      onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setActionLoading(false)
  }

  return (
    <>
    <Card noPad>
      <div className="p-5 border-b border-slate-100 flex items-center gap-3 flex-wrap">
        <div className="flex border border-slate-200 rounded-lg p-0.5 bg-slate-50 gap-0.5">
          {[['upcoming','Upcoming'],['past','Past / Cancelled']].map(([val, label]) => (
            <button key={val} onClick={() => setFilter(val)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                filter === val ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}>{label}</button>
          ))}
        </div>
        <span className="text-xs text-slate-400 ml-auto">{shown.length} record{shown.length !== 1 ? 's' : ''}</span>
      </div>

      {loading ? (
        <Table headers={['Patient', 'Date', 'Status', 'Actions']}>
          <TableSkeleton cols={4} rows={4} />
        </Table>
      ) : shown.length === 0 ? (
        <div className="p-10 text-center">
          <div className="text-4xl mb-3">{filter === 'upcoming' ? '📅' : '📋'}</div>
          <p className="text-slate-500 font-medium">{filter === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}</p>
        </div>
      ) : (
        <Table headers={['Patient', 'Date', 'Status', 'Actions']}>
          {shown.map(a => (
            <Tr key={a.id} onClick={() => setDrawer(a)}>
              <Td>
                <div>
                  <p className="font-medium text-slate-700 text-sm">{a.patientName || '—'}</p>
                  <p className="font-mono text-xs text-slate-400">{a.patient_id_code || a.patient_id}</p>
                </div>
              </Td>
              <Td><span className="font-medium text-slate-700">{fmt(a.appointment_date)}</span></Td>
              <Td><Badge color={statusColor(a.status)}>{a.status.replace('_', ' ')}</Badge></Td>
              <Td>
                {a.status !== 'CANCELLED' && (
                  <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                    <Button size="sm" variant="outline" onClick={() => openReschedule(a)}>Reschedule</Button>
                    <Button size="sm" variant="danger" onClick={() => handleCancel(a.id)} loading={actionLoading}>Cancel</Button>
                  </div>
                )}
              </Td>
            </Tr>
          ))}
        </Table>
      )}

      {drawer && (
        <Drawer title={`Appointment #${drawer.id}`} onClose={() => setDrawer(null)}>
          <DrawerField label="Patient"    value={drawer.patientName || '—'} />
          <DrawerField label="Patient ID" value={<span className="font-mono">{drawer.patient_id_code || drawer.patient_id}</span>} />
          <DrawerField label="Date"       value={fmt(drawer.appointment_date)} />
          <DrawerField label="Reason"     value={drawer.reason || '—'} />
          <DrawerField label="Status"     value={<Badge color={statusColor(drawer.status)}>{drawer.status.replace('_', ' ')}</Badge>} />
          <DrawerField label="Created"    value={fmt(drawer.created_at)} />
        </Drawer>
      )}
    </Card>

    {/* Reschedule modal */}
    {rescheduleId && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Reschedule Appointment</h3>
              <p className="text-xs text-slate-400 mt-0.5">Patient: {rescheduleAppt?.patientName || '—'}</p>
            </div>
            <button onClick={closeReschedule} className="text-slate-400 hover:text-slate-600 cursor-pointer">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          {/* Date cards */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600">Select Date</span>
              <div className="flex gap-1.5">
                <button onClick={() => setRDateOffset(o => Math.max(0, o - 4))} disabled={rDateOffset === 0}
                  className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-400 disabled:opacity-30 cursor-pointer">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
                </button>
                <button onClick={() => setRDateOffset(o => o + 4)}
                  className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-400 cursor-pointer">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            </div>
            {rSlotsLoading ? (
              <p className="text-xs text-slate-400">Loading slots…</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 4 }).map((_, i) => {
                  const d = new Date(); d.setDate(d.getDate() + rDateOffset + i + 1)
                  const iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
                  const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()]
                  const shortDay = dayName.slice(0,3)
                  const monthShort = d.toLocaleDateString('en-IN',{month:'short'})
                  const slotCount = rescheduleSlots.filter(s => s.day_of_week === dayName).length
                  const isSelected = newDate === iso
                  return (
                    <button key={iso} onClick={async () => {
                      setNewDate(iso); setRescheduleSlot(null)
                      try {
                        const rows = await api.appointments.bookedSlots(rescheduleAppt.doctor_id, iso).catch(() => [])
                        setRBookedSlotIds(rows.map(r => r.slot_id).filter(Boolean))
                      } catch { setRBookedSlotIds([]) }
                    }}
                      className={`rounded-2xl border-2 overflow-hidden text-center transition-all cursor-pointer ${isSelected ? 'border-blue-500' : 'border-slate-200 hover:border-slate-300'}`}>
                      <div className="px-2 py-3">
                        <p className="text-xs text-slate-500 mb-0.5">{shortDay}</p>
                        <p className={`text-sm font-black ${isSelected ? 'text-slate-800' : 'text-slate-700'}`}>{d.getDate()} {monthShort}</p>
                      </div>
                      <div className={`px-2 py-1.5 text-xs font-bold ${slotCount > 0 ? 'text-orange-600 bg-orange-50' : 'text-blue-500 bg-blue-50'}`}>
                        {slotCount > 0 ? `${slotCount} Slots` : 'No Slots'}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Time slots */}
          {newDate && !rSlotsLoading && (() => {
            const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(newDate+'T00:00:00').getDay()]
            const available = rescheduleSlots.filter(s => s.day_of_week === dayName && !rBookedSlotIds.includes(s.id))
            const fmtT = t => { if (!t) return ''; const [h,m] = t.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}` }
            return (
              <div className="mb-4">
                <p className="text-xs font-semibold text-slate-600 mb-2">Select Time</p>
                {available.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-medium">No slots for this day. Pick another date.</div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {available.map(s => (
                      <button key={s.id} onClick={() => setRescheduleSlot(s.id === rescheduleSlot ? null : s.id)}
                        className={`py-2.5 px-3 rounded-xl border-2 text-xs font-semibold text-center transition-all cursor-pointer ${rescheduleSlot === s.id ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}>
                        {fmtT(s.start_time)} - {fmtT(s.end_time)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })()}

          {/* Selected summary */}
          {newDate && rescheduleSlot && (() => {
            const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(newDate+'T00:00:00').getDay()]
            const slot = rescheduleSlots.find(s => s.id === rescheduleSlot)
            const fmtT = t => { if (!t) return ''; const [h,m] = t.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}` }
            return (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-center text-blue-800 font-semibold">
                {newDate} · {dayName.slice(0,3)} · {fmtT(slot?.start_time)} - {fmtT(slot?.end_time)}
              </div>
            )
          })()}

          <div className="flex gap-3">
            <Button onClick={handleReschedule} loading={actionLoading} className="flex-1">Confirm Reschedule</Button>
            <Button variant="outline" onClick={closeReschedule}>Cancel</Button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}

// ── My Patients tab ───────────────────────────────────────────────────────────
function DoctorPatients({ appointments, loading }) {
  const [search, setSearch] = useState('')
  const [drawer, setDrawer] = useState(null)

  const uniquePatients = (() => {
    const seen = new Set()
    const list = []
    for (const a of appointments) {
      const key = a.patient_id
      if (!seen.has(key)) {
        seen.add(key)
        list.push({
          id:         a.patient_id,
          name:       a.patientName || '—',
          age:        a.patientAge,
          gender:     a.patientGender,
          phone:      a.patientPhone,
          email:      a.patientEmail,
          count:      appointments.filter(x => x.patient_id === key).length,
          lastVisit:  appointments.filter(x => x.patient_id === key).map(x => x.appointment_date).sort().pop(),
        })
      }
    }
    return list
  })()

  const filtered = search
    ? uniquePatients.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || String(p.id).includes(search))
    : uniquePatients

  return (
    <Card noPad>
      <div className="p-5 border-b border-slate-100 flex items-center gap-3 flex-wrap">
        <SectionTitle className="mb-0">My Patients</SectionTitle>
        <div className="ml-auto">
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name…"
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-400 w-44"
          />
        </div>
        <span className="text-xs text-slate-400">{filtered.length} patient{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {loading ? (
        <Table headers={['Patient', 'Gender / Age', 'Phone', 'Visits', 'Last Visit']}>
          <TableSkeleton cols={5} rows={4} />
        </Table>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center">
          <div className="text-4xl mb-3">👤</div>
          <p className="text-slate-500 font-medium">No patients yet</p>
        </div>
      ) : (
        <Table headers={['Patient', 'Gender / Age', 'Phone', 'Visits', 'Last Visit']}>
          {filtered.map(p => (
            <Tr key={p.id} onClick={() => setDrawer(p)}>
              <Td>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm shrink-0">
                    {p.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <span className="font-medium text-slate-700">{p.name}</span>
                    {p.patient_id_code && <p className="text-xs font-mono text-slate-400">{p.patient_id_code}</p>}
                  </div>
                </div>
              </Td>
              <Td><span className="text-slate-500 text-sm">{p.gender || '—'}{p.age ? ` · ${p.age} yrs` : ''}</span></Td>
              <Td><span className="text-slate-500 text-sm font-mono">{p.phone || '—'}</span></Td>
              <Td><Badge color="blue">{p.count}</Badge></Td>
              <Td><span className="text-slate-500 text-sm">{fmt(p.lastVisit)}</span></Td>
            </Tr>
          ))}
        </Table>
      )}

      {drawer && (
        <Drawer title={drawer.name} onClose={() => setDrawer(null)}>
          <DrawerField label="Age"        value={drawer.age || '—'} />
          <DrawerField label="Gender"     value={drawer.gender || '—'} />
          <DrawerField label="Phone"      value={drawer.phone || '—'} />
          <DrawerField label="Email"      value={drawer.email || '—'} />
          <DrawerField label="Visits"     value={drawer.count} />
          <DrawerField label="Last Visit" value={fmt(drawer.lastVisit)} />
        </Drawer>
      )}
    </Card>
  )
}

// ── My Slots tab ──────────────────────────────────────────────────────────────
function DoctorSlots({ currentUser }) {
  const [slots, setSlots]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [saving, setSaving]             = useState(false)
  const [day, setDay]                   = useState('Monday')
  const [startTime, setStart]           = useState('09:00')
  const [endTime, setEnd]               = useState('17:00')
  const [duration, setDuration]         = useState(30)
  const [blockedDates, setBlockedDates] = useState([])
  const [blockFrom, setBlockFrom]       = useState('')
  const [blockTo, setBlockTo]           = useState('')
  const [blockReason, setBlockReason]   = useState('')
  const [blocking, setBlocking]         = useState(false)
  const [collapsed, setCollapsed]       = useState({})

  const loadSlots = async () => {
    setLoading(true)
    try {
      const [data, blocked] = await Promise.all([
        api.doctors.slots(currentUser.id).catch(() => []),
        api.doctors.blockedDates(currentUser.id).catch(() => []),
      ])
      setSlots(data)
      setBlockedDates(blocked)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { loadSlots() }, [currentUser.id])

  // Generate individual slot start times from a range + duration
  function generateSlots(start, end, durMins) {
    const slots = []
    const [sh, sm] = start.split(':').map(Number)
    const [eh, em] = end.split(':').map(Number)
    let cur = sh * 60 + sm
    const endMins = eh * 60 + em
    while (cur + durMins <= endMins) {
      const slotEnd = cur + durMins
      const fmt = m => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`
      slots.push({ start: fmt(cur), end: fmt(slotEnd) })
      cur += durMins
    }
    return slots
  }

  const preview = startTime && endTime && duration && startTime < endTime
    ? generateSlots(startTime, endTime, Number(duration))
    : []

  const handleAdd = async () => {
    if (!day || !startTime || !endTime || !duration) return toast('All fields are required.', 'error')
    if (startTime >= endTime) return toast('Start time must be before end time.', 'error')
    if (preview.length === 0) return toast('Duration too long for the selected range.', 'error')
    setSaving(true)
    try {
      await Promise.all(
        preview.map(s => api.doctors.addSlot({ day_of_week: day, start_time: s.start, end_time: s.end }))
      )
      toast(`${preview.length} slot${preview.length !== 1 ? 's' : ''} added for ${day}!`)
      loadSlots()
    } catch (e) { toast(e.message, 'error') }
    setSaving(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('Remove this slot?')) return
    try {
      await api.doctors.removeSlot(id)
      toast('Slot removed.')
      loadSlots()
    } catch (e) { toast(e.message, 'error') }
  }

  const handleDeleteDay = async (day, daySlots) => {
    if (!confirm(`Delete all ${daySlots.length} slots for ${day}?`)) return
    try {
      await Promise.all(daySlots.map(s => api.doctors.removeSlot(s.id)))
      toast(`All ${day} slots removed.`)
      loadSlots()
    } catch (e) { toast(e.message, 'error') }
  }

  const handleBlock = async () => {
    if (!blockFrom || !blockTo) return toast('Please select both from and to dates.', 'error')
    if (blockFrom > blockTo) return toast('From date must be before to date.', 'error')
    setBlocking(true)
    try {
      await api.doctors.addBlockedDate({ from_date: blockFrom, to_date: blockTo, reason: blockReason || null })
      const days = Math.round((new Date(blockTo) - new Date(blockFrom)) / 86400000) + 1
      toast(`${days} day${days !== 1 ? 's' : ''} blocked successfully.`)
      setBlockFrom(''); setBlockTo(''); setBlockReason('')
      loadSlots()
    } catch (e) { toast(e.message, 'error') }
    setBlocking(false)
  }

  const handleUnblock = async (id, date) => {
    if (!confirm(`Remove block for ${date}?`)) return
    try {
      await api.doctors.removeBlockedDate(id)
      toast('Date unblocked.')
      loadSlots()
    } catch (e) { toast(e.message, 'error') }
  }

  const byDay = DAYS_ORDER.reduce((acc, d) => {
    const daySlots = slots.filter(s => s.day_of_week === d)
    if (daySlots.length) acc[d] = daySlots
    return acc
  }, {})

  const SelectField = ({ label, value, onChange, children }) => (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-slate-600">{label}</label>
      <div className="relative">
        <select value={value} onChange={onChange}
          className="h-10 w-full pl-3 pr-8 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 bg-white cursor-pointer appearance-none">
          {children}
        </select>
        <svg className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
        </svg>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Add slot form */}
      <Card>
        <SectionTitle>Add Availability Slots</SectionTitle>
        <p className="text-sm text-slate-500 mb-4">Set your available hours and appointment duration — slots will be generated automatically.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <SelectField label="Day of Week" value={day} onChange={e => setDay(e.target.value)}>
            {DAYS_ORDER.map(d => <option key={d}>{d}</option>)}
          </SelectField>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-600">Start Time</label>
            <input type="time" value={startTime} onChange={e => setStart(e.target.value)}
              className="h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 w-full" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-600">End Time</label>
            <input type="time" value={endTime} onChange={e => setEnd(e.target.value)}
              className="h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 w-full" />
          </div>
          <SelectField label="Duration" value={duration} onChange={e => setDuration(e.target.value)}>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={20}>20 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>60 minutes</option>
          </SelectField>
        </div>

        {/* Preview */}
        {preview.length > 0 && (
          <div className="mb-3 p-3 bg-teal-50 border border-teal-100 rounded-lg">
            <p className="text-xs font-semibold text-teal-700 mb-2">
              Preview — {preview.length} slot{preview.length !== 1 ? 's' : ''} will be created for every {day}:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {preview.map((s, i) => (
                <span key={i} className="text-xs bg-white border border-teal-200 text-teal-700 px-2 py-0.5 rounded-full font-medium">
                  {fmtTime(s.start)}
                </span>
              ))}
            </div>
          </div>
        )}

        <Button onClick={handleAdd} loading={saving} disabled={preview.length === 0}>
          + Generate {preview.length > 0 ? `${preview.length} ` : ''}Slots
        </Button>
      </Card>

      {/* Slot grid */}
      {loading ? (
        <div className="text-center text-slate-400 py-10">Loading…</div>
      ) : Object.keys(byDay).length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <div className="text-4xl mb-3">🗓️</div>
            <p className="text-slate-500 font-medium">No slots defined yet</p>
            <p className="text-slate-400 text-sm mt-1">Add availability slots above so patients can book you.</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Object.entries(byDay).map(([d, daySlots]) => {
            const [open, setOpen] = [collapsed[d] === true, (v) => setCollapsed(p => ({...p, [d]: v}))]
            return (
            <Card key={d} className="p-0 overflow-hidden">
              <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-black shrink-0">
                  {d.slice(0, 2).toUpperCase()}
                </div>
                <span className="font-bold text-slate-800 text-sm">{d}</span>
                <Badge color="teal" className="ml-auto">{daySlots.length}</Badge>
                <svg className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                </svg>
              </button>
              {open && (
                <div className="px-4 pb-3 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {daySlots.map(s => (
                      <div key={s.id} className="group flex items-center gap-1 bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-full pl-2.5 pr-1 py-0.5 transition-colors">
                        <span className="text-xs text-slate-600 font-medium whitespace-nowrap">{fmtTime(s.start_time)}</span>
                        <button onClick={() => handleDelete(s.id)}
                          className="text-slate-300 group-hover:text-red-400 transition-colors cursor-pointer text-xs leading-none w-4 h-4 flex items-center justify-center rounded-full hover:bg-red-100">✕</button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => handleDeleteDay(d, daySlots)}
                    className="mt-2 text-xs text-red-400 hover:text-red-600 transition-colors cursor-pointer font-medium"
                  >
                    Delete all {d} slots
                  </button>
                </div>
              )}
            </Card>
          )})}
        </div>
      )}

      {/* Blocked Dates */}
      <Card>
        <SectionTitle>Block a Date</SectionTitle>
        <p className="text-sm text-slate-500 mb-4">Mark a date range as unavailable — patients won't see your slots during this period.</p>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-600">From Date</label>
            <input type="date" value={blockFrom} onChange={e => setBlockFrom(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-600">To Date</label>
            <input type="date" value={blockTo} onChange={e => setBlockTo(e.target.value)}
              min={blockFrom || new Date().toISOString().split('T')[0]}
              className="h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100" />
          </div>
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-xs font-semibold text-slate-600">Reason <span className="text-slate-400 font-normal">(optional)</span></label>
            <input type="text" value={blockReason} onChange={e => setBlockReason(e.target.value)}
              placeholder="e.g. Personal leave, Conference…"
              className="h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 w-full" />
          </div>
          <div className="flex flex-col gap-1 justify-end">
            <span className="text-xs invisible">x</span>
            <Button onClick={handleBlock} loading={blocking} variant="danger">Block Dates</Button>
          </div>
        </div>
        {blockedDates.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {blockedDates.map(b => {
              const fmtD = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
              const isSingleDay = b.from_date === b.to_date
              return (
              <div key={b.id} className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                <svg className="w-3.5 h-3.5 text-red-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
                </svg>
                <div>
                  <p className="text-xs font-semibold text-red-700">
                    {isSingleDay ? fmtD(b.from_date) : `${fmtD(b.from_date)} → ${fmtD(b.to_date)}`}
                  </p>
                  {b.reason && <p className="text-xs text-red-500">{b.reason}</p>}
                </div>
                <button onClick={() => handleUnblock(b.id, b.from_date)}
                  className="text-red-300 hover:text-red-600 transition-colors cursor-pointer ml-1 font-bold text-xs">✕</button>
              </div>
            )})}
          </div>
        )}
      </Card>
    </div>
  )
}

// ── Doctor Portal (main exported component) ───────────────────────────────────
export function DoctorDashboard({ currentUser, onRefresh, initialTab = 'overview' }) {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading]           = useState(true)
  const [portalTab, setPortalTab]       = useState(initialTab)

  const load = async () => {
    setLoading(true)
    try {
      const mine = await api.appointments.list({ doctor_id: currentUser.id }).catch(() => [])

      // Enrich with patient details — fetch each unique patient individually
      // (GET /patients is admin-only; GET /patients/:id is accessible to doctors)
      const uniquePatientIds = [...new Set(mine.map(a => a.patient_id).filter(Boolean))]
      const patientResults = await Promise.all(
        uniquePatientIds.map(id => api.users.get(id).catch(() => null))
      )
      const patientById = Object.fromEntries(
        patientResults.filter(Boolean).map(p => [p.id, p])
      )

      const enriched = mine.map(a => {
        const p = patientById[a.patient_id]
        return {
          ...a,
          patientName:     p?.name   || null,
          patientAge:      p?.age    || null,
          patientGender:   p?.gender || null,
          patientPhone:    p?.phone  || null,
          patientEmail:    p?.email  || null,
          patient_id_code: p?.patient_id || null,
        }
      })

      setAppointments(enriched)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [currentUser.id])

  const handleRefresh = () => { load(); onRefresh() }

  const PORTAL_TABS = [
    { key: 'overview',      label: 'Overview' },
    { key: 'appointments',  label: 'Appointments' },
    { key: 'patients',      label: 'My Patients' },
    { key: 'slots',         label: 'My Slots' },
  ]

  return (
    <div>
      <PageHeader
        title={`Dr. ${(currentUser.name || '').replace(/^Dr\.?\s*/i, '')}`}
        subtitle={`${currentUser.email || ''} · Doctor Portal`}
        action={<Button variant="outline" size="sm" onClick={handleRefresh}>↻ Refresh</Button>}
      />

      {/* Tab bar */}
      <div className="flex border border-slate-200 rounded-xl p-1 bg-slate-50 gap-1 mb-6 w-fit flex-wrap">
        {PORTAL_TABS.map(t => (
          <button key={t.key} onClick={() => setPortalTab(t.key)}
            className={`px-5 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              portalTab === t.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}>{t.label}</button>
        ))}
      </div>

      {portalTab === 'overview'     && <DoctorOverview appointments={appointments} loading={loading} onRefresh={handleRefresh} />}
      {portalTab === 'appointments' && <DoctorAppointments appointments={appointments} loading={loading} onRefresh={handleRefresh} />}
      {portalTab === 'patients'     && <DoctorPatients appointments={appointments} loading={loading} />}
      {portalTab === 'slots'        && <DoctorSlots currentUser={currentUser} />}
    </div>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export function Dashboard({ patients, appointments, notifications, onRefresh, patientMap }) {
  const [form, setF, resetForm] = useForm({ patient_id: '', doctor: '', doctor_id: '', appointment_date: '', reason: '' })
  const [loading, setLoading] = useState(false)
  const [svcStatus, setSvcStatus] = useState({})
  const [svcMetrics, setSvcMetrics] = useState({})
  const [lastChecked, setLastChecked] = useState(null)
  const [formErrors, setFormErrors] = useState({})
  const [doctors, setDoctors] = useState([])

  useEffect(() => { api.doctors.list().catch(() => []).then(setDoctors) }, [])

  useEffect(() => {
    const check = async () => {
      const [statusResults, metricResults] = await Promise.all([
        Promise.all(
          Object.entries(api.health).map(async ([k, fn]) => {
            try { const r = await fn(); return [k, r.ok] } catch { return [k, false] }
          })
        ),
        Promise.all(
          Object.entries(api.metrics).map(async ([k, fn]) => {
            try { const data = await fn(); return [k, data] } catch { return [k, null] }
          })
        ),
      ])
      setSvcStatus(Object.fromEntries(statusResults))
      setSvcMetrics(Object.fromEntries(metricResults))
      setLastChecked(new Date())
    }
    check()
    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [])

  const submit = async () => {
    const e = {}
    if (!form.patient_id)       e.patient_id = 'Please select a patient'
    if (!form.doctor_id)        e.doctor_id  = 'Please select a physician'
    if (!form.appointment_date) e.appointment_date = 'Date is required'
    if (Object.keys(e).length > 0) return setFormErrors(e)
    setFormErrors({})
    setLoading(true)
    try {
      await api.appointments.create({ ...form, patient_id: parseInt(form.patient_id), doctor_id: parseInt(form.doctor_id) })
      toast('Appointment booked successfully!')
      resetForm()
      onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  const recent = [...appointments].reverse().slice(0, 5)
  const upCount = Object.values(svcStatus).filter(Boolean).length

  // Chart data
  const genderData = ['Male', 'Female', 'Other'].map(g => ({
    name: g,
    value: patients.filter(p => p.gender === g).length,
  })).filter(d => d.value > 0)

  const monthlyData = (() => {
    const counts = {}
    appointments.forEach(a => {
      const d = new Date(a.appointment_date || a.date)
      if (isNaN(d)) return
      const key = d.toLocaleDateString('en-US', { month: 'short' })
      counts[key] = (counts[key] || 0) + 1
    })
    return Object.entries(counts).slice(-6).map(([month, count]) => ({ month, count }))
  })()

  const PIE_COLORS = ['#3b82f6', '#ec4899', '#8b5cf6']

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of clinic operations"
        action={<Button variant="outline" size="sm" onClick={onRefresh}>↻ Refresh</Button>}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Icons.users}    label="Total Patients"     value={<AnimatedNumber value={patients.length} />}      accent="blue" />
        <StatCard icon={Icons.calendar} label="Appointments"       value={<AnimatedNumber value={appointments.length} />}  accent="emerald" />
        <StatCard icon={Icons.bell}     label="Notifications Sent" value={<AnimatedNumber value={notifications.length} />} accent="amber" />
        <StatCard icon={Icons.check}    label="Services Online"    value={<>{upCount}<span className="text-xl text-slate-400">/4</span></>} accent="violet" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        <Card>
          <SectionTitle>Appointments by Month</SectionTitle>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyData}>
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }}
                />
                <Bar dataKey="count" barSize={28} fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-44 flex items-center justify-center text-slate-300 text-sm">No appointment data yet</div>
          )}
        </Card>

        <Card>
          <SectionTitle>Patient Gender Distribution</SectionTitle>
          {genderData.length > 0 ? (
            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={genderData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                    {genderData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#64748b' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-slate-300 text-sm">No patient data yet</div>
          )}
        </Card>
      </div>

      {/* Service health */}
      <Card className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <SectionTitle>Microservice Health</SectionTitle>
          {lastChecked && <span className="text-xs text-slate-400">Last checked {lastChecked.toLocaleTimeString()}</span>}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { key: 'patient',      label: 'Patient Service',     port: '3001' },
            { key: 'appointment',  label: 'Appointment Service',  port: '3002' },
            { key: 'billing',      label: 'Billing Service',      port: '3003' },
            { key: 'notification', label: 'Notification Service', port: '3004' },
          ].map(s => {
            const status = svcStatus[s.key]
            const m = svcMetrics[s.key]
            const uptimeStr = m ? (m.uptime_seconds >= 3600
              ? `${Math.floor(m.uptime_seconds / 3600)}h ${Math.floor((m.uptime_seconds % 3600) / 60)}m`
              : `${Math.floor(m.uptime_seconds / 60)}m`) : null
            return (
              <div key={s.key} className={`flex flex-col gap-2 p-3 rounded-xl border transition-colors ${status === true ? 'border-emerald-200 bg-emerald-50' : status === false ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${status === true ? 'bg-emerald-500 animate-pulse' : status === false ? 'bg-red-500' : 'bg-slate-300'}`} />
                  <p className="text-xs font-semibold text-slate-700 truncate flex-1">{s.label}</p>
                  <span className={`text-xs font-bold shrink-0 ${status === true ? 'text-emerald-600' : status === false ? 'text-red-600' : 'text-slate-400'}`}>
                    {status === true ? 'UP' : status === false ? 'DOWN' : '...'}
                  </span>
                </div>
                {m && (
                  <div className="flex gap-3 text-xs text-slate-500">
                    <span title="Uptime">↑ {uptimeStr}</span>
                    <span title="Total requests">⇄ {m.total_requests} req</span>
                    {m.total_errors > 0 && <span className="text-red-500" title="Errors">✕ {m.total_errors}</span>}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Quick book */}
      <Card className="mb-6">
        <SectionTitle>Quick Book Appointment</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <Select label="Patient" required error={formErrors.patient_id} value={form.patient_id} onChange={e => { setF('patient_id', e.target.value); setFormErrors(p => ({...p, patient_id: ''})) }}>
            <option value="">— Select a patient —</option>
            {patients.map(p => <option key={p.id} value={p.id}>#{p.id} — {p.name}</option>)}
          </Select>
          <Select label="Attending Physician" required error={formErrors.doctor_id} value={form.doctor_id} onChange={e => { const d = doctors.find(x => x.id === parseInt(e.target.value)); setF('doctor', d?.name || ''); setF('doctor_id', e.target.value); setFormErrors(p => ({...p, doctor_id: ''})) }}>
            <option value="">— Select a physician —</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.name}{d.specializations?.length ? ` (${d.specializations.map(s => s.name).join(', ')})` : ''}</option>)}
          </Select>
          <Input label="Appointment Date" required type="date" error={formErrors.appointment_date} value={form.appointment_date} onChange={e => { setF('appointment_date', e.target.value); setFormErrors(p => ({...p, appointment_date: ''})) }} />
          <Input label="Reason for Visit" placeholder="e.g. Annual physical examination" value={form.reason} onChange={e => setF('reason', e.target.value)} />
        </div>
        <Button onClick={submit} loading={loading}>Confirm Appointment</Button>
      </Card>

      {/* Recent appointments */}
      <Card>
        <SectionTitle action={<Button variant="ghost" size="sm" onClick={onRefresh}>↻ Refresh</Button>}>
          Recent Appointments
        </SectionTitle>
        <Table headers={['Ref No.', 'Patient', 'Physician', 'Date', 'Reason']}>
          {recent.length
            ? recent.map(a => (
              <Tr key={a.id}>
                <Td><span className="font-mono text-xs text-slate-400">APT-{String(a.id).padStart(4,'0')}</span></Td>
                <Td><span className="font-semibold text-slate-800">{patientMap[a.patient_id] || `Patient #${a.patient_id}`}</span></Td>
                <Td>{a.doctor || '—'}</Td>
                <Td>{fmt(a.appointment_date || a.date)}</Td>
                <Td><span className="text-slate-500">{a.reason || '—'}</span></Td>
              </Tr>
            ))
            : <EmptyRow cols={5} message="No appointments scheduled" />
          }
        </Table>
      </Card>
    </div>
  )
}

// ── Patients ──────────────────────────────────────────────────────────────────
export function Patients({ patients, onRefresh }) {
  const [form, setF, resetForm] = useForm({ name: '', age: '', gender: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [drawerId, setDrawerId] = useState(null)
  const drawer = drawerId ? patients.find(p => p.id === drawerId) || null : null
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10

  const submit = async () => {
    if (!form.name.trim() || !form.age || !form.gender)
      return toast('Name, age, and gender are required.', 'error')
    setLoading(true)
    try {
      await api.patients.create({ ...form, age: parseInt(form.age) })
      toast(`Patient "${form.name}" registered successfully.`)
      resetForm()
      onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  const filtered = patients.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.patient_id?.toLowerCase().includes(search.toLowerCase()) ||
    String(p.id).includes(search)
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages)
  const paginated  = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div>
      <PageHeader title="Patient Registry" subtitle="Manage patient records — click any row to view details" />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <SectionTitle>Register New Patient</SectionTitle>
            <Input label="Full Legal Name" required placeholder="e.g. John Michael Doe" value={form.name} onChange={e => setF('name', e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Age" required type="number" placeholder="35" min="0" max="150" value={form.age} onChange={e => setF('age', e.target.value)} />
              <Select label="Gender" required value={form.gender} onChange={e => setF('gender', e.target.value)}>
                <option value="">— Select —</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </Select>
            </div>
            <Input label="Contact Number" placeholder="+1-555-0100" value={form.phone} onChange={e => setF('phone', e.target.value)} hint="Include country code for international numbers" />
            <Divider />
            <Button variant="success" onClick={submit} loading={loading}>Register Patient</Button>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Card noPad>
            <div className="p-5 border-b border-slate-100 flex items-center gap-3">
              <div className="flex-1 relative">
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <input
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Search patients…"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1) }}
                />
              </div>
              <Button variant="outline" size="sm" onClick={onRefresh}>↻</Button>
            </div>
            <Table headers={['Patient ID', 'Name', 'Age', 'Gender', 'Contact']}>
              {paginated.length
                ? paginated.map(p => (
                  <Tr key={p.id} onClick={() => setDrawerId(p.id)}>
                    <Td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{p.patient_id || '—'}</span></Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                          {p.name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-semibold text-slate-800">{p.name}</span>
                      </div>
                    </Td>
                    <Td>{p.age} yrs</Td>
                    <Td><Badge color={p.gender === 'Male' ? 'blue' : p.gender === 'Female' ? 'teal' : 'gray'}>{p.gender}</Badge></Td>
                    <Td>{p.phone || '—'}</Td>
                  </Tr>
                ))
                : <EmptyRow cols={5} message="No patients registered" />
              }
            </Table>
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} patient{filtered.length !== 1 ? 's' : ''}</span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage === 1}
                    className="px-2 py-1 rounded border border-slate-200 hover:border-slate-400 disabled:opacity-30 cursor-pointer transition-colors">‹</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                    <button key={n} onClick={() => setPage(n)}
                      className={`px-2 py-1 rounded border transition-colors cursor-pointer ${n === safePage ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 hover:border-slate-400'}`}>
                      {n}
                    </button>
                  ))}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage === totalPages}
                    className="px-2 py-1 rounded border border-slate-200 hover:border-slate-400 disabled:opacity-30 cursor-pointer transition-colors">›</button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Patient detail drawer */}
      <Drawer
        open={!!drawer}
        onClose={() => setDrawerId(null)}
        title={drawer?.name}
        subtitle={drawer?.patient_id || `PAT-${String(drawer?.id || 0).padStart(4,'0')}`}
      >
        {drawer && (
          <>
            <div className="flex items-center gap-4 mb-6 p-4 bg-blue-50 rounded-xl">
              <div className="w-14 h-14 rounded-full bg-blue-200 text-blue-700 flex items-center justify-center text-2xl font-bold shrink-0">
                {drawer.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <p className="font-bold text-slate-900 text-lg">{drawer.name}</p>
                <p className="text-sm text-slate-500">{drawer.gender} · {drawer.age} years old</p>
              </div>
            </div>
            <DrawerField label="Patient ID"      value={drawer.patient_id || '—'} mono />
            <DrawerField label="Full Name"       value={drawer.name} />
            <DrawerField label="Age"             value={`${drawer.age} years`} />
            <DrawerField label="Gender"          value={drawer.gender} />
            <DrawerField label="Contact Number"  value={drawer.phone} />
            <DrawerField label="Email"           value={drawer.email} />
            <div className="mt-6">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Status</p>
              <Badge color="green">Active Patient</Badge>
            </div>
          </>
        )}
      </Drawer>
    </div>
  )
}

// ── Appointments ───────────────────────────────────────────────────────────────
export function Appointments({ patients, appointments, onRefresh, patientMap, pendingDoctor, onClearPendingDoctor }) {
  const [form, setF, resetForm] = useForm({ patient_id: '', doctor: pendingDoctor?.name || '', doctor_id: pendingDoctor?.id ? String(pendingDoctor.id) : '', appointment_date: '', reason: '' })
  const [patientType, setPatientType] = useState('new') // 'new' | 'returning'
  const [pidInput, setPidInput] = useState('')           // raw PK____ input
  const [lookedUp, setLookedUp] = useState(null)         // resolved patient from lookup
  const [lookupLoading, setLookupLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [drawer, setDrawer] = useState(null)
  const [view, setView] = useState('list')
  const [doctors, setDoctors] = useState([])
  const [apptErrors, setApptErrors] = useState({})

  useEffect(() => { api.doctors.list().catch(() => []).then(setDoctors) }, [])

  useEffect(() => {
    if (pendingDoctor) {
      setF('doctor', pendingDoctor.name)
      setF('doctor_id', String(pendingDoctor.id))
      onClearPendingDoctor?.()
    }
  }, [pendingDoctor])

  const switchType = (t) => {
    setPatientType(t)
    setLookedUp(null)
    setPidInput('')
    setF('patient_id', '')
  }

  const handleLookup = async () => {
    if (!pidInput.trim()) return toast('Enter a Patient ID.', 'error')
    setLookupLoading(true)
    try {
      const p = await api.patients.lookup(pidInput.trim())
      setLookedUp(p)
      setF('patient_id', String(p.id))
      toast(`Found: ${p.name}`)
    } catch (e) { toast(e.message || 'Patient ID not found.', 'error'); setLookedUp(null) }
    setLookupLoading(false)
  }

  const submit = async () => {
    const e = {}
    if (!form.patient_id)       e.patient_id = 'Please select or look up a patient'
    if (!form.doctor_id)        e.doctor_id  = 'Please select a physician'
    if (!form.appointment_date) e.appointment_date = 'Date is required'
    if (Object.keys(e).length > 0) return setApptErrors(e)
    setApptErrors({})
    setLoading(true)
    try {
      const result = await api.appointments.create({ ...form, patient_id: parseInt(form.patient_id), doctor_id: parseInt(form.doctor_id) })
      toast(`Appointment scheduled. ${result.invoice_id ? `Invoice #${result.invoice_id} generated.` : 'Invoice pending.'}`)
      resetForm()
      setPidInput('')
      setLookedUp(null)
      onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  const filtered = [...appointments].reverse().filter(a =>
    (patientMap[a.patient_id] || '').toLowerCase().includes(search.toLowerCase()) ||
    (a.doctor || '').toLowerCase().includes(search.toLowerCase()) ||
    String(a.id).includes(search)
  )

  return (
    <div>
      <PageHeader title="Appointment Management" subtitle="Schedule and track patient appointments — click a row to see details" />

      <Card className="mb-6">
        <SectionTitle>Schedule New Appointment</SectionTitle>

        {/* Pre-fill banner */}
        {form.doctor && !form.patient_id && (
          <div className="mb-4 flex items-center gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl text-sm">
            <svg className="w-5 h-5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span className="text-blue-800 font-medium">Pre-filled: booking with <span className="font-bold">{form.doctor}</span> — complete the patient details below.</span>
          </div>
        )}

        {/* Patient type toggle */}
        <div className="mb-5">
          <p className="text-sm font-medium text-slate-700 mb-2">Patient Type</p>
          <div className="flex border border-slate-200 rounded-xl p-1 bg-slate-50 w-fit gap-1">
            {[['new','New Patient'],['returning','Returning Patient']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => switchType(val)}
                className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  patientType === val ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >{label}</button>
            ))}
          </div>
        </div>

        {/* Returning patient — lookup by Patient ID */}
        {patientType === 'returning' ? (
          <div className="mb-5">
            <p className="text-sm font-medium text-slate-700 mb-1.5">Patient ID <span className="text-red-500">*</span></p>
            <div className="flex gap-2">
              <input
                className="flex-1 px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 uppercase"
                placeholder="e.g. PK3X9A"
                value={pidInput}
                onChange={e => { setPidInput(e.target.value.toUpperCase()); setLookedUp(null); setF('patient_id', '') }}
                onKeyDown={e => e.key === 'Enter' && handleLookup()}
                maxLength={6}
              />
              <Button onClick={handleLookup} loading={lookupLoading}>Lookup</Button>
            </div>

            {/* Lookup result */}
            {lookedUp && (
              <div className="mt-3 flex items-center gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {lookedUp.name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-900 text-sm">{lookedUp.name}</p>
                  <p className="text-xs text-slate-400">{lookedUp.gender} · Age {lookedUp.age} · {lookedUp.phone}</p>
                </div>
                <span className="text-xs font-mono bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg">{lookedUp.patient_id}</span>
                <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
            )}
          </div>
        ) : (
          /* New patient — select from list */
          <Select label="Patient" required error={apptErrors.patient_id} value={form.patient_id} onChange={e => { setF('patient_id', e.target.value); setApptErrors(p => ({...p, patient_id: ''})) }}>
            <option value="">— Select a registered patient —</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.patient_id ? `${p.patient_id} — ` : ''}{p.name}</option>)}
          </Select>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <Select label="Attending Physician" required error={apptErrors.doctor_id} value={form.doctor_id} onChange={e => { const d = doctors.find(x => x.id === parseInt(e.target.value)); setF('doctor', d?.name || ''); setF('doctor_id', e.target.value); setApptErrors(p => ({...p, doctor_id: ''})) }}>
            <option value="">— Select a physician —</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.name}{d.specializations?.length ? ` (${d.specializations.map(s => s.name).join(', ')})` : ''}</option>)}
          </Select>
          <Input label="Appointment Date" required type="date" error={apptErrors.appointment_date} value={form.appointment_date} onChange={e => { setF('appointment_date', e.target.value); setApptErrors(p => ({...p, appointment_date: ''})) }} />
          <Input label="Chief Complaint / Reason" placeholder="e.g. Follow-up consultation" value={form.reason} onChange={e => setF('reason', e.target.value)} />
        </div>
        <div className="flex gap-3">
          <Button onClick={submit} loading={loading}>Schedule Appointment</Button>
          <Button variant="outline" onClick={() => { resetForm(); setPidInput(''); setLookedUp(null) }}>Clear</Button>
        </div>
      </Card>

      <Card noPad>
        <div className="p-5 border-b border-slate-100 flex items-center gap-3 flex-wrap">
          <div className="flex-1 relative min-w-48">
            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Search appointments…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {/* View toggle */}
          <div className="flex border border-slate-200 rounded-lg overflow-hidden">
            <button onClick={() => setView('list')} className={`px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${view === 'list' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>
              List
            </button>
            <button onClick={() => setView('calendar')} className={`px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${view === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              Calendar
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={onRefresh}>↻ Refresh</Button>
        </div>

        {view === 'list' ? (
          <>
            <Table headers={['Ref No.', 'Patient', 'Physician', 'Date', 'Reason', 'Invoice']}>
              {filtered.length
                ? filtered.map(a => (
                  <Tr key={a.id} onClick={() => setDrawer(a)}>
                    <Td><span className="font-mono text-xs text-slate-400">APT-{String(a.id).padStart(4,'0')}</span></Td>
                    <Td><span className="font-semibold text-slate-800">{patientMap[a.patient_id] || `Patient #${a.patient_id}`}</span></Td>
                    <Td>{a.doctor || '—'}</Td>
                    <Td>{fmt(a.appointment_date || a.date)}</Td>
                    <Td><span className="text-slate-500">{a.reason || '—'}</span></Td>
                    <Td><Badge color={a.invoice_id ? 'green' : 'yellow'}>{a.invoice_id ? `INV-${String(a.invoice_id).padStart(4,'0')}` : 'Pending'}</Badge></Td>
                  </Tr>
                ))
                : <EmptyRow cols={6} message="No appointments found" />
              }
            </Table>
            <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-400">
              {filtered.length} record{filtered.length !== 1 ? 's' : ''}
            </div>
          </>
        ) : (
          <CalendarView appointments={appointments} patientMap={patientMap} onSelect={setDrawer} />
        )}
      </Card>

      {/* Appointment detail drawer */}
      <Drawer
        open={!!drawer}
        onClose={() => setDrawer(null)}
        title={`Appointment`}
        subtitle={drawer ? `APT-${String(drawer.id).padStart(4,'0')}` : ''}
      >
        {drawer && (
          <>
            <div className="flex items-center gap-3 mb-6 p-4 bg-slate-50 rounded-xl">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
                {Icons.calendar}
              </div>
              <div>
                <p className="font-bold text-slate-900">{patientMap[drawer.patient_id] || `Patient #${drawer.patient_id}`}</p>
                <p className="text-sm text-slate-500">{fmt(drawer.appointment_date || drawer.date)}</p>
              </div>
              <div className="ml-auto">
                <Badge color={drawer.invoice_id ? 'green' : 'yellow'}>
                  {drawer.invoice_id ? 'Invoiced' : 'Pending'}
                </Badge>
              </div>
            </div>
            <DrawerField label="Reference"       value={`APT-${String(drawer.id).padStart(4,'0')}`} mono />
            <DrawerField label="Patient"         value={patientMap[drawer.patient_id] || `#${drawer.patient_id}`} />
            <DrawerField label="Physician"       value={drawer.doctor} />
            <DrawerField label="Date"            value={fmt(drawer.appointment_date || drawer.date)} />
            <DrawerField label="Reason"          value={drawer.reason} />
            <DrawerField label="Invoice"         value={drawer.invoice_id ? `INV-${String(drawer.invoice_id).padStart(4,'0')}` : 'Not yet generated'} mono />
          </>
        )}
      </Drawer>
    </div>
  )
}

// ── Calendar view ─────────────────────────────────────────────────────────────
function CalendarView({ appointments, patientMap, onSelect }) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const apptMap = {}
  appointments.forEach(a => {
    const d = new Date(a.appointment_date || a.date)
    if (isNaN(d)) return
    if (d.getFullYear() === year && d.getMonth() === month) {
      const key = d.getDate()
      if (!apptMap[key]) apptMap[key] = []
      apptMap[key].push(a)
    }
  })

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1) } else setMonth(m => m-1) }
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1) } else setMonth(m => m+1) }

  const monthName = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  const isToday = (d) => d === today.getDate() && month === today.getMonth() && year === today.getFullYear()

  return (
    <div className="p-5">
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
        </button>
        <p className="font-semibold text-slate-800">{monthName}</p>
        <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {days.map(d => (
          <div key={d} className="text-center text-xs font-semibold text-slate-400 py-2">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          const appts = day ? (apptMap[day] || []) : []
          return (
            <div
              key={i}
              className={`min-h-16 p-1.5 rounded-lg border transition-colors ${
                !day ? 'border-transparent' :
                isToday(day) ? 'border-blue-300 bg-blue-50' :
                appts.length > 0 ? 'border-slate-200 bg-white hover:border-blue-300 cursor-pointer' :
                'border-slate-100 bg-white'
              }`}
              onClick={() => appts.length === 1 ? onSelect(appts[0]) : null}
            >
              {day && (
                <>
                  <p className={`text-xs font-semibold mb-1 ${isToday(day) ? 'text-blue-700' : 'text-slate-700'}`}>{day}</p>
                  {appts.slice(0, 2).map(a => (
                    <div
                      key={a.id}
                      onClick={e => { e.stopPropagation(); onSelect(a) }}
                      className="text-xs bg-blue-600 text-white rounded px-1 py-0.5 mb-0.5 truncate cursor-pointer hover:bg-blue-700"
                      title={patientMap[a.patient_id] || `#${a.patient_id}`}
                    >
                      {patientMap[a.patient_id]?.split(' ')[0] || `#${a.patient_id}`}
                    </div>
                  ))}
                  {appts.length > 2 && (
                    <div className="text-xs text-slate-400">+{appts.length - 2} more</div>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Billing ────────────────────────────────────────────────────────────────────
export function Billing({ appointments, onRefresh }) {
  const [apptId, setApptId] = useState('')
  const [invoice, setInvoice] = useState(null)
  const [lookingUp, setLookingUp] = useState(false)
  const [drawer, setDrawer] = useState(null)

  const lookup = async () => {
    if (!apptId) return
    setLookingUp(true)
    setInvoice(null)
    try {
      const inv = await api.invoices.get(apptId)
      setInvoice(inv)
      toast('Invoice found.', 'info')
    } catch {
      toast(`No invoice found for appointment #${apptId}`, 'error')
    }
    setLookingUp(false)
  }

  const withInvoice = appointments.filter(a => a.invoice_id).length
  const pending = appointments.filter(a => !a.invoice_id).length
  const invoiceRate = appointments.length ? Math.round((withInvoice / appointments.length) * 100) : 0

  return (
    <div>
      <PageHeader title="Billing & Invoices" subtitle="Track appointment invoices — click any row to view" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Icons.check}    label="Total Appointments" value={<AnimatedNumber value={appointments.length} />} accent="blue" />
        <StatCard icon={Icons.check}    label="Invoices Generated" value={<AnimatedNumber value={withInvoice} />}         accent="emerald" trend={`${invoiceRate}% billing rate`} />
        <StatCard icon={Icons.calendar} label="Pending Invoices"   value={<AnimatedNumber value={pending} />}             accent="amber" />
      </div>

      <Card className="mb-6">
        <SectionTitle>Invoice Lookup</SectionTitle>
        <Alert message="Invoices are generated automatically when an appointment is scheduled via the Billing Service." type="info" />
        <div className="flex gap-3 items-end max-w-sm">
          <Input
            label="Appointment Reference Number"
            placeholder="e.g. 1"
            type="number"
            value={apptId}
            onChange={e => setApptId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && lookup()}
          />
          <div className="mb-4">
            <Button onClick={lookup} loading={lookingUp}>Lookup</Button>
          </div>
        </div>
        {invoice && (
          <div className="mt-2 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-3">Invoice Found</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Invoice ID',  value: `INV-${String(invoice.id).padStart(4,'0')}` },
                { label: 'Appointment', value: `APT-${String(invoice.appointment_id).padStart(4,'0')}` },
                { label: 'Amount',      value: `₹${invoice.amount}` },
                { label: 'Status',      value: invoice.status },
              ].map(f => (
                <div key={f.label}>
                  <p className="text-xs text-emerald-600 font-medium">{f.label}</p>
                  <p className="text-sm font-bold text-emerald-900 mt-0.5">{f.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card noPad>
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-800">All Appointments — Billing Status</p>
          <Button variant="outline" size="sm" onClick={onRefresh}>↻ Refresh</Button>
        </div>
        <Table headers={['Ref No.', 'Patient ID', 'Physician', 'Date', 'Billing Status']}>
          {appointments.length
            ? [...appointments].reverse().map(a => (
              <Tr key={a.id} onClick={() => setDrawer(a)}>
                <Td><span className="font-mono text-xs text-slate-400">APT-{String(a.id).padStart(4,'0')}</span></Td>
                <Td>{a.patient_id}</Td>
                <Td>{a.doctor || '—'}</Td>
                <Td>{fmt(a.appointment_date || a.date)}</Td>
                <Td><Badge color={a.invoice_id ? 'green' : 'yellow'}>{a.invoice_id ? `✓ Invoice ${a.invoice_id}` : 'Pending'}</Badge></Td>
              </Tr>
            ))
            : <EmptyRow cols={5} message="No appointments found" />
          }
        </Table>
      </Card>

      <Drawer
        open={!!drawer}
        onClose={() => setDrawer(null)}
        title="Billing Detail"
        subtitle={drawer ? `APT-${String(drawer.id).padStart(4,'0')}` : ''}
      >
        {drawer && (
          <>
            <div className={`p-4 rounded-xl mb-6 ${drawer.invoice_id ? 'bg-emerald-50 border border-emerald-200' : 'bg-amber-50 border border-amber-200'}`}>
              <Badge color={drawer.invoice_id ? 'green' : 'yellow'}>
                {drawer.invoice_id ? 'Invoice Generated' : 'Pending Billing'}
              </Badge>
            </div>
            <DrawerField label="Appointment"  value={`APT-${String(drawer.id).padStart(4,'0')}`} mono />
            <DrawerField label="Patient ID"   value={String(drawer.patient_id)} />
            <DrawerField label="Physician"    value={drawer.doctor} />
            <DrawerField label="Date"         value={fmt(drawer.appointment_date || drawer.date)} />
            <DrawerField label="Invoice ID"   value={drawer.invoice_id ? `INV-${String(drawer.invoice_id).padStart(4,'0')}` : 'Not generated'} mono />
          </>
        )}
      </Drawer>
    </div>
  )
}

// ── Notifications ──────────────────────────────────────────────────────────────
export function Notifications({ notifications, onRefresh }) {
  const [drawer, setDrawer] = useState(null)

  return (
    <div>
      <PageHeader
        title="Notification Log"
        subtitle="Automated appointment confirmations dispatched via RabbitMQ — click a row to inspect"
        action={<Button variant="outline" size="sm" onClick={onRefresh}>↻ Refresh</Button>}
      />

      <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        <div className="text-sm text-blue-800">
          <p className="font-semibold mb-0.5">Asynchronous Messaging via RabbitMQ</p>
          <p className="text-blue-700">When an appointment is scheduled, the Appointment Service publishes an <code className="bg-blue-100 px-1.5 py-0.5 rounded text-xs font-mono">AppointmentBooked</code> event. The Notification Service consumes it asynchronously and logs the confirmation below.</p>
        </div>
      </div>

      <Card noPad>
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-800">Notification Records</p>
            <p className="text-xs text-slate-400 mt-0.5"><AnimatedNumber value={notifications.length} /> notification{notifications.length !== 1 ? 's' : ''} dispatched</p>
          </div>
        </div>
        <Table headers={['Log ID', 'Appointment', 'Patient ID', 'Message', 'Dispatched At']}>
          {notifications.length
            ? [...notifications].reverse().map(n => (
              <Tr key={n.id} onClick={() => setDrawer(n)}>
                <Td><span className="font-mono text-xs text-slate-400">NTF-{String(n.id).padStart(4,'0')}</span></Td>
                <Td><span className="font-mono text-xs text-slate-500">APT-{String(n.appointment_id).padStart(4,'0')}</span></Td>
                <Td>{n.patient_id || '—'}</Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    {n.message || 'Appointment confirmation sent'}
                  </span>
                </Td>
                <Td><span className="text-slate-400 text-xs">{fmt(n.sent_at || n.created_at)}</span></Td>
              </Tr>
            ))
            : <EmptyRow cols={5} message="No notifications dispatched yet. Book an appointment to trigger one." />
          }
        </Table>
      </Card>

      <Drawer
        open={!!drawer}
        onClose={() => setDrawer(null)}
        title="Notification Detail"
        subtitle={drawer ? `NTF-${String(drawer.id).padStart(4,'0')}` : ''}
      >
        {drawer && (
          <>
            <div className="flex items-center gap-3 mb-6 p-4 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 shrink-0">
                {Icons.bell}
              </span>
              <div>
                <p className="text-sm font-semibold text-emerald-800">Notification Delivered</p>
                <p className="text-xs text-emerald-600">Via RabbitMQ queue</p>
              </div>
            </div>
            <DrawerField label="Notification ID"  value={`NTF-${String(drawer.id).padStart(4,'0')}`} mono />
            <DrawerField label="Appointment"      value={`APT-${String(drawer.appointment_id).padStart(4,'0')}`} mono />
            <DrawerField label="Patient ID"       value={drawer.patient_id || '—'} mono />
            <DrawerField label="Message"          value={drawer.message || 'Appointment confirmation sent'} />
            <DrawerField label="Dispatched At"    value={fmt(drawer.sent_at || drawer.created_at)} />
          </>
        )}
      </Drawer>
    </div>
  )
}

// ── Doctors (admin only) ──────────────────────────────────────────────────────
export function Doctors({ onRefresh }) {
  const blankForm = { name: '', email: '', password: '', license_no: '', age: '', gender: '', phone: '', specialization_ids: [] }
  const [form, setF, resetForm] = useForm(blankForm)
  const [mode, setMode] = useState('add')          // 'add' | 'edit'
  const [editingId, setEditingId] = useState(null)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [deleteId, setDeleteId] = useState(null)   // doctor id pending delete confirm
  const [doctors, setDoctors] = useState([])
  const [specializations, setSpecializations] = useState([])
  const [search, setSearch] = useState('')
  const fileRef = useRef(null)

  const load = async () => {
    const [d, s] = await Promise.all([
      api.doctors.list().catch(() => []),
      api.specializations.list().catch(() => []),
    ])
    setDoctors(d)
    setSpecializations(s)
  }

  useEffect(() => { load() }, [])

  const toggleSpec = (id) => {
    setF('specialization_ids', form.specialization_ids.includes(id)
      ? form.specialization_ids.filter(x => x !== id)
      : [...form.specialization_ids, id]
    )
  }

  const handleAvatarChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const startEdit = (doc) => {
    setMode('edit')
    setEditingId(doc.id)
    setF('name',       doc.name || '')
    setF('email',      doc.email || '')
    setF('password',   '')
    setF('license_no', doc.license_no || '')
    setF('age',        doc.age ? String(doc.age) : '')
    setF('gender',     doc.gender || '')
    setF('phone',      doc.phone || '')
    setF('specialization_ids', doc.specializations?.map(s => s.id) || [])
    setAvatarFile(null)
    setAvatarPreview(doc.avatar_url ? `${BASE}${doc.avatar_url}` : null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cancelEdit = () => {
    setMode('add')
    setEditingId(null)
    resetForm()
    setAvatarFile(null)
    setAvatarPreview(null)
  }

  const submit = async () => {
    if (!form.name.trim() || !form.email.trim())
      return toast('Name and email are required.', 'error')
    if (mode === 'add' && !form.password.trim())
      return toast('Password is required.', 'error')
    setLoading(true)
    try {
      let doctorId = editingId
      if (mode === 'add') {
        const res = await api.auth.register({
          name: form.name, email: form.email, password: form.password,
          role: 'doctor',
          license_no: form.license_no || undefined,
          age:        form.age ? parseInt(form.age) : undefined,
          gender:     form.gender || undefined,
          phone:      form.phone || undefined,
        })
        doctorId = res.user?.id
      } else {
        await api.doctors.update(editingId, {
          name:       form.name,
          email:      form.email,
          license_no: form.license_no || null,
          age:        form.age ? parseInt(form.age) : null,
          gender:     form.gender || null,
          phone:      form.phone || null,
        })
      }
      await api.specializations.assign(doctorId, form.specialization_ids)
      if (avatarFile) await api.users.avatar(doctorId, avatarFile)
      toast(mode === 'add' ? `Dr. ${form.name} added.` : `Dr. ${form.name} updated.`)
      cancelEdit()
      load()
      onRefresh?.()
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      const res = await api.doctors.delete(deleteId)
      toast(res.message || 'Doctor deleted.')
      setDeleteId(null)
      load()
      onRefresh?.()
    } catch (e) { toast(e.message, 'error'); setDeleteId(null) }
  }

  const BASE = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:80'
  const COLORS = ['bg-blue-500','bg-emerald-500','bg-violet-500','bg-amber-500','bg-rose-500','bg-teal-500']
  const filtered = doctors.filter(d =>
    d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.email?.toLowerCase().includes(search.toLowerCase()) ||
    (d.license_no || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <PageHeader
        title="Doctor Management"
        subtitle="Add, edit, and remove doctors — admin only"
        action={<Button variant="outline" size="sm" onClick={load}>↻ Refresh</Button>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── Form panel ── */}
        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <SectionTitle>{mode === 'add' ? 'Add New Doctor' : 'Edit Doctor'}</SectionTitle>
              {mode === 'edit' && (
                <button onClick={cancelEdit} className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer">✕ Cancel</button>
              )}
            </div>

            {/* Avatar upload */}
            <div className="flex items-center gap-4 mb-5">
              <div
                onClick={() => fileRef.current?.click()}
                className="w-20 h-20 rounded-full border-2 border-dashed border-slate-300 hover:border-blue-400 flex items-center justify-center cursor-pointer overflow-hidden transition-colors bg-slate-50 shrink-0"
              >
                {avatarPreview ? (
                  <img src={avatarPreview} className="w-full h-full object-cover" alt="preview" />
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                    </svg>
                    <span className="text-xs text-slate-400">Photo</span>
                  </div>
                )}
              </div>
              <div>
                <button type="button" onClick={() => fileRef.current?.click()} className="text-sm font-medium text-blue-600 hover:text-blue-700 cursor-pointer">
                  {avatarPreview ? 'Change photo' : 'Upload photo'}
                </button>
                <p className="text-xs text-slate-400 mt-0.5">JPG or PNG, max 2MB</p>
                {avatarPreview && (
                  <button type="button" onClick={() => { setAvatarFile(null); setAvatarPreview(null) }} className="text-xs text-red-400 hover:text-red-600 cursor-pointer mt-0.5">Remove</button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>

            <Input label="Full Name" required placeholder="e.g. Dr. Sarah Johnson" value={form.name} onChange={e => setF('name', e.target.value)} />
            <Input label="Email" required type="email" placeholder="dr@clinic.com" value={form.email} onChange={e => setF('email', e.target.value)} />
            {mode === 'add' && (
              <Input label="Password" required type="password" placeholder="••••••••" value={form.password} onChange={e => setF('password', e.target.value)} />
            )}
            <Input label="License No." placeholder="e.g. LIC-003" value={form.license_no} onChange={e => setF('license_no', e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Age" type="number" placeholder="35" value={form.age} onChange={e => setF('age', e.target.value)} />
              <Select label="Gender" value={form.gender} onChange={e => setF('gender', e.target.value)}>
                <option value="">— Select —</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </Select>
            </div>
            <Input label="Phone" placeholder="+91-9876543210" value={form.phone} onChange={e => setF('phone', e.target.value)} />

            {specializations.length > 0 && (
              <div className="mt-2 mb-4">
                <p className="text-sm font-medium text-slate-700 mb-2">Specializations</p>
                <div className="flex flex-wrap gap-2">
                  {specializations.map(s => {
                    const active = form.specialization_ids.includes(s.id)
                    return (
                      <button key={s.id} type="button" onClick={() => toggleSpec(s.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400'}`}
                      >{s.name}</button>
                    )
                  })}
                </div>
              </div>
            )}

            <Divider />
            <div className="flex gap-3">
              <Button onClick={submit} loading={loading}>
                {mode === 'add' ? 'Add Doctor' : 'Save Changes'}
              </Button>
              {mode === 'edit' && <Button variant="outline" onClick={cancelEdit}>Cancel</Button>}
            </div>
          </Card>
        </div>

        {/* ── Doctor list ── */}
        <div className="lg:col-span-3">
          <Card noPad>
            <div className="p-4 border-b border-slate-100 flex items-center gap-3">
              <div className="relative flex-1">
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <input
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Search doctors…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <span className="text-xs text-slate-400 shrink-0">{filtered.length} of {doctors.length}</span>
            </div>

            {filtered.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                {doctors.length === 0 ? 'No doctors yet. Add one using the form.' : 'No results for your search.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filtered.map(doc => {
                  const initials = doc.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
                  const color = COLORS[doc.id % COLORS.length]
                  const avatarUrl = doc.avatar_url ? `${BASE}${doc.avatar_url}` : null
                  const isEditing = editingId === doc.id
                  return (
                    <div key={doc.id} className={`flex items-center gap-4 px-5 py-3.5 transition-colors ${isEditing ? 'bg-blue-50 border-l-2 border-blue-500' : 'hover:bg-slate-50'}`}>
                      {avatarUrl ? (
                        <img src={avatarUrl} className="w-10 h-10 rounded-full object-cover shrink-0" alt="" />
                      ) : (
                        <div className={`w-10 h-10 rounded-full ${color} flex items-center justify-center text-white text-sm font-bold shrink-0`}>{initials}</div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 text-sm">{doc.name}</p>
                        <p className="text-xs text-slate-400 truncate">{doc.email}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {doc.specializations?.map(s => (
                            <span key={s.id} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full border border-blue-100">{s.name}</span>
                          ))}
                        </div>
                      </div>
                      {doc.license_no && (
                        <span className="text-xs font-mono text-slate-400 shrink-0 hidden sm:block">{doc.license_no}</span>
                      )}
                      {/* Edit / Delete buttons */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEdit(doc)}
                          title="Edit"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                          </svg>
                        </button>
                        <button
                          onClick={() => setDeleteId(doc.id)}
                          title="Delete"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* ── Delete confirm modal ── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-80 mx-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
              </svg>
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-1">Delete Doctor</h3>
            <p className="text-sm text-slate-500 text-center mb-6">
              Are you sure? This will permanently remove <span className="font-semibold">{doctors.find(d => d.id === deleteId)?.name}</span> and cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors">
                Cancel
              </button>
              <button onClick={confirmDelete} className="flex-1 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-bold text-white cursor-pointer transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Specializations Management ────────────────────────────────────────────────
export function Specializations({ onRefresh }) {
  const [specs, setSpecs]       = useState([])
  const [name, setName]         = useState('')
  const [desc, setDesc]         = useState('')
  const [loading, setLoading]   = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const load = async () => { setSpecs(await api.specializations.list().catch(() => [])) }
  useEffect(() => { load() }, [])

  const handleAdd = async () => {
    if (!name.trim()) return toast('Name is required', 'error')
    setLoading(true)
    try {
      await api.specializations.create({ name: name.trim(), description: desc.trim() || undefined })
      toast('Specialization added')
      setName(''); setDesc('')
      load(); onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  const confirmDelete = async () => {
    try {
      await api.specializations.delete(deleteId)
      toast('Specialization deleted')
      setDeleteId(null); load(); onRefresh()
    } catch (e) { toast(e.message, 'error') }
  }

  return (
    <div>
      <PageHeader title="Specializations" subtitle="Manage medical specializations assigned to doctors" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add form */}
        <Card title="Add Specialization">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Name <span className="text-red-500">*</span></label>
              <input
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                placeholder="e.g. Cardiology"
                value={name} onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <input
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                placeholder="Optional description"
                value={desc} onChange={e => setDesc(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
              />
            </div>
            <Button onClick={handleAdd} loading={loading} className="w-full">Add Specialization</Button>
          </div>
        </Card>

        {/* List */}
        <div className="lg:col-span-2">
          <Card noPad>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <SectionTitle className="mb-0">All Specializations</SectionTitle>
              <span className="text-xs text-slate-400">{specs.length} total</span>
            </div>
            {specs.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-sm">No specializations yet</div>
            ) : (
              <Table headers={['Name', 'Description', '']}>
                {specs.map(s => (
                  <Tr key={s.id}>
                    <Td><span className="font-medium text-slate-800">{s.name}</span></Td>
                    <Td><span className="text-slate-500 text-sm">{s.description || '—'}</span></Td>
                    <Td>
                      <button
                        onClick={() => setDeleteId(s.id)}
                        className="text-red-400 hover:text-red-600 text-xs font-medium cursor-pointer transition-colors"
                      >
                        Delete
                      </button>
                    </Td>
                  </Tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
      </div>

      {/* Delete confirm modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
            <h3 className="font-bold text-slate-900 mb-2">Delete Specialization?</h3>
            <p className="text-sm text-slate-500 mb-6">This will also remove it from all assigned doctors.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors">Cancel</button>
              <button onClick={confirmDelete} className="flex-1 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-bold text-white cursor-pointer transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Patient Dashboard ──────────────────────────────────────────────────────────
export function PatientDashboard({ currentUser, notifications, onRefresh, onBookAppointment }) {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [rescheduleId, setRescheduleId] = useState(null)
  const [rescheduleAppt, setRescheduleAppt] = useState(null)
  const [newDate, setNewDate] = useState('')
  const [rescheduleSlots, setRescheduleSlots] = useState([])
  const [rescheduleSlot, setRescheduleSlot] = useState(null)
  const [rBookedSlotIds, setRBookedSlotIds] = useState([])
  const [rDateOffset, setRDateOffset] = useState(0)
  const [rSlotsLoading, setRSlotsLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [tab, setTab] = useState('upcoming') // 'upcoming' | 'past'

  const downloadInvoice = async (a) => {
    let invoice = null
    try { invoice = await api.invoices.get(a.id) } catch { }
    generateInvoicePDF({
      patientName:     currentUser.name,
      patientId:       currentUser.patient_id,
      doctor:          a.doctor,
      specialization:  '',
      appointmentDate: new Date(a.appointment_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
      appointmentRef:  `APT-${String(a.id).padStart(4, '0')}`,
      amount:          invoice?.amount || 500,
      status:          invoice?.status || 'GENERATED',
      reason:          a.reason || '',
      invoiceRef:      `INV-${String(invoice?.id || a.id).padStart(4, '0')}`,
    })
  }

  const load = async () => {
    setLoading(true)
    try {
      const data = await api.appointments.list({ patient_id: currentUser.id })
      setAppointments(data)
    } catch { }
    setLoading(false)
  }

  useEffect(() => { load() }, [currentUser.id])

  const today = new Date().toISOString().split('T')[0]

  const upcoming = appointments.filter(a =>
    a.status !== 'CANCELLED' && a.appointment_date >= today
  )
  const past = appointments.filter(a =>
    a.status === 'CANCELLED' || a.appointment_date < today
  )
  const shown = tab === 'upcoming' ? upcoming : past

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return
    setActionLoading(true)
    try {
      await api.appointments.cancel(id)
      toast('Appointment cancelled.')
      load(); onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setActionLoading(false)
  }

  const openReschedule = async (a) => {
    setRescheduleId(a.id)
    setRescheduleAppt(a)
    setNewDate('')
    setRescheduleSlot(null)
    setRDateOffset(0)
    setRSlotsLoading(true)
    try {
      const slots = await api.doctors.slots(a.doctor_id).catch(() => [])
      setRescheduleSlots(slots)
    } catch { setRescheduleSlots([]) }
    setRSlotsLoading(false)
  }

  const closeReschedule = () => {
    setRescheduleId(null); setRescheduleAppt(null)
    setNewDate(''); setRescheduleSlot(null)
    setRescheduleSlots([]); setRDateOffset(0)
  }

  const handleReschedule = async () => {
    if (!newDate) return toast('Pick a new date.', 'error')
    if (rescheduleSlots.length > 0 && !rescheduleSlot) return toast('Please select a time slot.', 'error')
    setActionLoading(true)
    try {
      const slotObj = rescheduleSlots.find(s => s.id === rescheduleSlot)
      await api.appointments.reschedule(rescheduleId, {
        appointment_date: newDate,
        slot_id:    slotObj?.id         || null,
        slot_start: slotObj?.start_time || null,
        slot_end:   slotObj?.end_time   || null,
      })
      toast('Appointment rescheduled!')
      closeReschedule()
      load(); onRefresh()
    } catch (e) { toast(e.message, 'error') }
    setActionLoading(false)
  }

  const statusColor = (s) => {
    if (s === 'BOOKED')          return 'teal'
    if (s === 'CANCELLED')       return 'red'
    if (s === 'PENDING_BILLING') return 'yellow'
    return 'gray'
  }

  return (
    <div>
      <PageHeader
        title={`Welcome, ${currentUser.name}`}
        subtitle={`Patient ID: ${currentUser.patient_id || '—'} · Your appointment history`}
        action={
          onBookAppointment && (
            <button
              onClick={onBookAppointment}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
              </svg>
              Book Appointment
            </button>
          )
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Appointments" value={appointments.length} icon={Icons.calendar} accent="blue" />
        <StatCard label="Upcoming"           value={upcoming.length}     icon={Icons.check}    accent="teal" />
        <StatCard label="Notifications"      value={notifications.length} icon={Icons.bell}    accent="violet" />
      </div>

      {/* Appointment list */}
      <Card noPad>
        <div className="p-5 border-b border-slate-100 flex items-center gap-3 flex-wrap">
          <div className="flex border border-slate-200 rounded-lg p-0.5 bg-slate-50 gap-0.5">
            {[['upcoming','Upcoming'],['past','Past / Cancelled']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setTab(val)}
                className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all cursor-pointer ${
                  tab === val ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >{label}</button>
            ))}
          </div>
          <span className="ml-auto text-xs text-slate-400">{shown.length} record{shown.length !== 1 ? 's' : ''}</span>
          <Button variant="outline" size="sm" onClick={load}>↻</Button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading appointments…</div>
        ) : shown.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-4xl mb-3">{tab === 'upcoming' ? '📅' : '📋'}</div>
            <p className="text-slate-500 font-medium">{tab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}</p>
            {tab === 'upcoming' && <p className="text-slate-400 text-xs mt-1">Book one from the homepage</p>}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {shown.map(a => (
              <div key={a.id} className="p-5 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                {/* Date block */}
                <div className="shrink-0 w-14 h-14 rounded-xl bg-blue-50 border border-blue-100 flex flex-col items-center justify-center">
                  <span className="text-xs font-bold text-blue-500 uppercase leading-none">
                    {new Date(a.appointment_date).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-xl font-extrabold text-blue-700 leading-none">
                    {new Date(a.appointment_date).getDate()}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-slate-800 text-sm">{a.doctor}</p>
                    <Badge color={statusColor(a.status)}>{a.status.replace('_', ' ')}</Badge>
                  </div>
                  {a.reason && <p className="text-xs text-slate-400 mt-0.5">{a.reason}</p>}
                  <p className="text-xs text-slate-400 mt-1">{fmt(a.appointment_date)}</p>
                </div>

                {/* Actions */}
                <div className="flex gap-2 shrink-0 flex-wrap justify-end">
                  {/* Download Invoice — always available */}
                  <button
                    onClick={() => downloadInvoice(a)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-teal-400 hover:text-teal-600 text-slate-500 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                    </svg>
                    Invoice
                  </button>
                  {/* Reschedule / Cancel — only for upcoming non-cancelled */}
                  {a.status !== 'CANCELLED' && a.appointment_date >= today && (<>
                    <button
                      onClick={() => openReschedule(a)}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-blue-400 hover:text-blue-600 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                      </svg>
                      Reschedule
                    </button>
                    <button
                      onClick={() => handleCancel(a.id)}
                      disabled={actionLoading}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 hover:border-red-400 hover:bg-red-50 text-red-500 text-xs font-semibold rounded-lg transition-all cursor-pointer disabled:opacity-50"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                      </svg>
                      Cancel
                    </button>
                  </>)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Reschedule modal */}
      {rescheduleId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Reschedule Appointment</h3>
                <p className="text-xs text-slate-400 mt-0.5">with {rescheduleAppt?.doctor}</p>
              </div>
              <button onClick={closeReschedule} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>

            {/* Date cards */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600">Select Date</span>
                <div className="flex gap-1.5">
                  <button onClick={() => setRDateOffset(o => Math.max(0, o - 4))} disabled={rDateOffset === 0}
                    className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-400 disabled:opacity-30 cursor-pointer">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
                  </button>
                  <button onClick={() => setRDateOffset(o => o + 4)}
                    className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-400 cursor-pointer">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
                  </button>
                </div>
              </div>
              {rSlotsLoading ? (
                <p className="text-xs text-slate-400">Loading slots…</p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: 4 }).map((_, i) => {
                    const d = new Date(); d.setDate(d.getDate() + rDateOffset + i + 1)
                    const iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
                    const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()]
                    const shortDay = dayName.slice(0,3)
                    const monthShort = d.toLocaleDateString('en-IN',{month:'short'})
                    const slotCount = rescheduleSlots.filter(s => s.day_of_week === dayName).length
                    const isSelected = newDate === iso
                    return (
                      <button key={iso} onClick={async () => {
                        setNewDate(iso); setRescheduleSlot(null)
                        try {
                          const rows = await api.appointments.bookedSlots(rescheduleAppt.doctor_id, iso).catch(() => [])
                          setRBookedSlotIds(rows.map(r => r.slot_id).filter(Boolean))
                        } catch { setRBookedSlotIds([]) }
                      }}
                        className={`rounded-2xl border-2 overflow-hidden text-center transition-all cursor-pointer ${isSelected ? 'border-blue-500' : 'border-slate-200 hover:border-slate-300'}`}>
                        <div className="px-2 py-3">
                          <p className="text-xs text-slate-500 mb-0.5">{shortDay}</p>
                          <p className={`text-sm font-black ${isSelected ? 'text-slate-800' : 'text-slate-700'}`}>{d.getDate()} {monthShort}</p>
                        </div>
                        <div className={`px-2 py-1.5 text-xs font-bold ${slotCount > 0 ? 'text-orange-600 bg-orange-50' : 'text-blue-500 bg-blue-50'}`}>
                          {slotCount > 0 ? `${slotCount} Slots` : 'No Slots'}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Time slots */}
            {newDate && !rSlotsLoading && (() => {
              const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(newDate+'T00:00:00').getDay()]
              const available = rescheduleSlots.filter(s => s.day_of_week === dayName && !rBookedSlotIds.includes(s.id))
              const fmtT = t => { if (!t) return ''; const [h,m] = t.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}` }
              return (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-slate-600 mb-2">Select Time</p>
                  {available.length === 0 ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-medium">No slots for this day. Pick another date.</div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {available.map(s => (
                        <button key={s.id} onClick={() => setRescheduleSlot(s.id === rescheduleSlot ? null : s.id)}
                          className={`py-2.5 px-3 rounded-xl border-2 text-xs font-semibold text-center transition-all cursor-pointer ${rescheduleSlot === s.id ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}>
                          {fmtT(s.start_time)} - {fmtT(s.end_time)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })()}

            {/* Selected summary */}
            {newDate && rescheduleSlot && (() => {
              const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(newDate+'T00:00:00').getDay()]
              const slot = rescheduleSlots.find(s => s.id === rescheduleSlot)
              const fmtT = t => { if (!t) return ''; const [h,m] = t.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}` }
              return (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-center text-blue-800 font-semibold">
                  {newDate} · {dayName.slice(0,3)} · {fmtT(slot?.start_time)} - {fmtT(slot?.end_time)}
                </div>
              )
            })()}

            <div className="flex gap-3">
              <Button onClick={handleReschedule} loading={actionLoading} className="flex-1">Confirm Reschedule</Button>
              <Button variant="outline" onClick={closeReschedule} className="flex-1">Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Edit Profile ───────────────────────────────────────────────────────────────
export function EditProfile({ currentUser, onUpdate }) {
  const fileRef = useRef(null)
  const [form, setF] = useState({
    name:       currentUser.name       || '',
    phone:      currentUser.phone      || '',
    age:        currentUser.age        || '',
    gender:     currentUser.gender     || '',
    fees:       currentUser.fees       || '',
    experience: currentUser.experience || '',
  })
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [avatarFile,    setAvatarFile]    = useState(null)
  const [loading,       setLoading]       = useState(false)
  const [fetchedUser,   setFetchedUser]   = useState(null)

  // Load fresh profile data from server on mount
  useEffect(() => {
    api.auth.me().then(u => {
      setFetchedUser(u)
      setF({ name: u.name || '', phone: u.phone || '', age: u.age || '', gender: u.gender || '', fees: u.fees || '', experience: u.experience || '' })
    }).catch(() => {})
  }, [])

  const displayed = fetchedUser || currentUser
  const BASE = import.meta.env.VITE_PATIENT_URL || 'http://localhost:3001'
  const avatarSrc = avatarPreview || (displayed.avatar_url ? `${BASE}${displayed.avatar_url}` : null)
  const initials  = displayed.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const handleFileChange = e => {
    const f = e.target.files[0]
    if (!f) return
    setAvatarFile(f)
    setAvatarPreview(URL.createObjectURL(f))
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      // 1. Update avatar if changed
      if (avatarFile) {
        const res = await api.users.avatar(currentUser.id, avatarFile)
        if (res.avatar_url) {
          onUpdate({ ...currentUser, avatar_url: res.avatar_url })
        }
      }
      // 2. Update profile fields
      const res = await api.auth.updateProfile({
        name:   form.name   || undefined,
        phone:  form.phone  || undefined,
        age:    form.age    ? parseInt(form.age) : undefined,
        gender: form.gender || undefined,
      })
      // 3. Update doctor-specific fields
      if (currentUser.role === 'doctor') {
        await api.doctors.updateMe({
          fees:       form.fees       ? parseInt(form.fees)       : undefined,
          experience: form.experience ? parseInt(form.experience) : undefined,
        })
      }
      toast('Profile updated!')
      onUpdate({ ...currentUser, ...res.user })
      setAvatarFile(null)
    } catch (e) {
      toast(e.message || 'Update failed.', 'error')
    }
    setLoading(false)
  }

  const Field = ({ label, type = 'text', value, onChange, placeholder, readOnly }) => (
    <div>
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => !readOnly && onChange(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        className={`w-full px-4 py-2.5 border rounded-xl text-sm transition-colors focus:outline-none ${
          readOnly
            ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
            : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-100'
        }`}
      />
    </div>
  )

  return (
    <div>
      <PageHeader title="Edit Profile" subtitle="Update your personal information and avatar" />

      <div className="max-w-2xl space-y-5">

        {/* Avatar card */}
        <Card>
          <SectionTitle>Profile Photo</SectionTitle>
          <div className="flex items-center gap-6">
            <div className="relative shrink-0">
              {avatarSrc ? (
                <img src={avatarSrc} alt="avatar"
                  className="w-24 h-24 rounded-full object-cover ring-4 ring-slate-100" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white text-3xl font-black ring-4 ring-slate-100">
                  {initials}
                </div>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 w-8 h-8 bg-teal-600 hover:bg-teal-700 rounded-full flex items-center justify-center text-white shadow-md transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-base">{displayed.name}</p>
              <p className="text-sm text-slate-500 capitalize mt-0.5">{displayed.role}</p>
              {displayed.patient_id && (
                <p className="text-xs font-mono bg-teal-50 text-teal-700 border border-teal-200 px-2 py-1 rounded-lg inline-block mt-2">{displayed.patient_id}</p>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                className="mt-3 text-xs text-teal-600 hover:text-teal-700 font-semibold cursor-pointer block transition-colors"
              >
                Change photo
              </button>
              {avatarFile && (
                <button
                  onClick={() => { setAvatarFile(null); setAvatarPreview(null) }}
                  className="text-xs text-red-400 hover:text-red-600 cursor-pointer block mt-1 transition-colors"
                >
                  Remove new photo
                </button>
              )}
            </div>
          </div>
        </Card>

        {/* Info card */}
        <Card>
          <SectionTitle>Personal Information</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name"    value={form.name}   onChange={v => setF(f => ({...f, name: v}))}   placeholder="Your full name" />
            <Field label="Phone"        value={form.phone}  onChange={v => setF(f => ({...f, phone: v}))}  placeholder="9876543210" type="tel" />
            <Field label="Age"          value={form.age}    onChange={v => setF(f => ({...f, age: v}))}    placeholder="25" type="number" />
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Gender</label>
              <select
                value={form.gender}
                onChange={e => setF(f => ({...f, gender: e.target.value}))}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 text-slate-700"
              >
                <option value="">— Select —</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            {currentUser.role === 'doctor' && <>
              <Field label="Consultation Fees (₹)" value={form.fees} onChange={v => setF(f => ({...f, fees: v}))} placeholder="e.g. 850" type="number" />
              <Field label="Experience (years)"    value={form.experience} onChange={v => setF(f => ({...f, experience: v}))} placeholder="e.g. 10" type="number" />
            </>}
          </div>
        </Card>

        {/* Read-only card */}
        <Card>
          <SectionTitle>Account Details</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Email"  value={displayed.email} readOnly />
            <Field label="Role"   value={displayed.role}  readOnly />
            {displayed.license_no && <Field label="License No." value={displayed.license_no} readOnly />}
          </div>
          <p className="text-xs text-slate-400 mt-3">Email and role can only be changed by an administrator.</p>
        </Card>

        <div className="flex gap-3">
          <Button onClick={handleSave} loading={loading}>Save Changes</Button>
        </div>
      </div>
    </div>
  )
}

// ── Change Password ────────────────────────────────────────────────────────────
function PasswordInput({ label, field, value, onChange, show, onToggle }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 pr-10"
          placeholder="••••••••"
          value={value}
          onChange={e => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          {show ? (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}

export function ChangePassword({ onLogout }) {
  const [current, setCurrent] = useState('')
  const [next, setNext]       = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [show, setShow]       = useState({ current: false, next: false, confirm: false })

  const toggle = (f) => setShow(s => ({ ...s, [f]: !s[f] }))

  const submit = async () => {
    if (!current || !next || !confirm)
      return toast('All fields are required.', 'error')
    if (next !== confirm)
      return toast('New passwords do not match.', 'error')
    if (next.length < 6)
      return toast('New password must be at least 6 characters.', 'error')
    setLoading(true)
    try {
      await api.auth.changePassword({ current_password: current, new_password: next })
      toast('Password changed! Please log in again.')
      setTimeout(() => onLogout(), 1500)
    } catch (e) { toast(e.message, 'error') }
    setLoading(false)
  }

  return (
    <div>
      <PageHeader title="Change Password" subtitle="Update your login password" />
      <div className="max-w-md">
        <Card>
          <SectionTitle>Update Password</SectionTitle>

          <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex gap-3 text-sm">
            <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span className="text-amber-800">Your default password is your registered phone number.</span>
          </div>

          <PasswordInput label="Current Password"     field="current" value={current} onChange={setCurrent} show={show.current} onToggle={() => toggle('current')} />
          <PasswordInput label="New Password"         field="next"    value={next}    onChange={setNext}    show={show.next}    onToggle={() => toggle('next')} />
          <PasswordInput label="Confirm New Password" field="confirm" value={confirm} onChange={setConfirm} show={show.confirm} onToggle={() => toggle('confirm')} />

          {next && confirm && next !== confirm && (
            <p className="text-xs text-red-500 -mt-2 mb-4">Passwords do not match</p>
          )}

          <Divider />
          <Button onClick={submit} loading={loading}>Update Password</Button>
        </Card>
      </div>
    </div>
  )
}

