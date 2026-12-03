import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Dialog from '../components/Dialog.jsx'
import MoveForm from '../components/MoveForm.jsx'
import usePage from '../lib/usePage.js'
import { useAuth, useLoginUrl } from '../lib/auth.js'
import { getJSON, sendJSON } from '../lib/api.js'
import { STATUS_TEXT, formatDateLong, money } from '../lib/format.js'
import { toast } from '../lib/toast.js'
import { MESSAGES, localDate } from '@shared/validation.mjs'
import { kindById } from '@shared/event-kinds.mjs'

// Սկզբում՝ մոտակա ամրագրումները (ամենամոտը վերևում), հետո՝ անցածները (ամենաթարմը վերևում)
function sortUpcomingFirst(list, today) {
  const key = (r) => r.date + ' ' + r.time
  const upcoming = list.filter((r) => r.date >= today).sort((a, b) => (key(a) < key(b) ? -1 : 1))
  const past = list.filter((r) => r.date < today).sort((a, b) => (key(a) < key(b) ? 1 : -1))
  return upcoming.concat(past)
}

// Իմ ամրագրումները (/my-reservations)՝ սեղաններ և երեկոներ
export default function MyReservations() {
  usePage('page-mine', 'Իմ ամրագրումները · Tablebook')
  const { user } = useAuth()
  const navigate = useNavigate()
  const loginUrl = useLoginUrl()
  const [params, setParams] = useSearchParams()
  const [notice, setNotice] = useState(() =>
    params.get('new') ? '✅ Ամրագրումն ուղարկված է։ Սրճարանը շուտով կհաստատի այն։' : ''
  )
  const [reservations, setReservations] = useState(null)
  const [error, setError] = useState('')
  const [moving, setMoving] = useState(null)
  const today = localDate(new Date())

  // Հասցեից հանում ենք ?new=1-ը, որ էջը թարմացնելիս հաղորդագրությունը չկրկնվի
  useEffect(() => {
    if (params.get('new')) setParams({}, { replace: true })
  }, [params, setParams])

  const load = useCallback(() => {
    return getJSON('/api/reservations')
      .then((res) => {
        if (res.status === 401) return navigate(loginUrl, { replace: true })
        if (!res.ok) return setError((res.data.errors && res.data.errors.form) || MESSAGES.serverError)
        setReservations(res.data.reservations)
      })
      .catch(() => setError(MESSAGES.serverDown))
  }, [navigate, loginUrl])

  // Մուտք չգործած հյուրին ուղարկում ենք մուտքի էջ
  useEffect(() => {
    if (user === null) navigate(loginUrl, { replace: true })
    if (user) load()
  }, [user, load, loginUrl, navigate])

  async function cancel(r, button) {
    if (!window.confirm('Չեղարկե՞լ ' + r.time + '-ի ամրագրումը։')) return
    button.disabled = true
    try {
      const res = await sendJSON('POST', '/api/reservations/' + r.id + '/cancel')
      if (res.status === 401) return navigate(loginUrl)
      if (!res.ok) {
        setError((res.data.errors && res.data.errors.form) || MESSAGES.serverError)
        button.disabled = false
        return
      }
      load()
    } catch {
      setError(MESSAGES.serverDown)
      button.disabled = false
    }
  }

  async function saveMove(payload) {
    try {
      const res = await sendJSON('POST', '/api/reservations/' + moving.id + '/move', payload)
      if (res.status === 401) {
        navigate(loginUrl)
        return null
      }
      if (!res.ok) return res.data.errors || { form: MESSAGES.serverError }
      setMoving(null)
      setNotice('✅ Ժամը փոխվեց։ Ամրագրումը նորից սպասում է սրճարանի հաստատմանը։')
      load()
      return null
    } catch {
      return { form: MESSAGES.serverDown }
    }
  }

  const list = reservations ? sortUpcomingFirst(reservations, today) : []

  return (
    <div className="container">
      <Header current="my-reservations" />

      <main className="mine-page">
        <div className="mine-head">
          <h1>Իմ ամրագրումները</h1>
          <Link className="btn-pill primary" to="/book">+ Նոր ամրագրում</Link>
        </div>

        <p className="notice" id="notice" role="status" hidden={!notice}>{notice}</p>
        <p className="field-error" id="form-error" role="alert">{error}</p>

        <div className="empty" id="empty" hidden={!reservations || reservations.length > 0}>
          <p>Դուք դեռ ամրագրում չունեք։</p>
          <Link className="btn-pill primary" to="/book">Ամրագրել սեղան</Link>
        </div>

        <ul className="reservations" id="reservations">
          {list.map((r) => {
            const canChange = (r.status === 'pending' || r.status === 'confirmed') && r.date >= today
            return (
              <li key={r.id} className={'reservation' + (r.date < today ? ' past' : '')}>
                <div className="res-when">
                  <strong>{r.time}</strong>
                  <span>{formatDateLong(r.date)}</span>
                </div>
                <div className="res-info">
                  {r.restaurant_name && (
                    <strong className="res-place">🍽️ {r.restaurant_name + (r.restaurant_city ? ' · 📍 ' + r.restaurant_city : '')}</strong>
                  )}
                  <span>👥 {r.guests} հյուր{r.table_name ? ' · 🪑 ' + r.table_name : ''}</span>
                  <span className={'status res-' + r.status}>{STATUS_TEXT[r.status] || r.status}</span>
                  {r.note && <p className="res-note">{r.note}</p>}
                </div>
                {canChange && (
                  <div className="res-actions">
                    <button className="btn-pill ghost small" type="button" onClick={() => setMoving(r)}>🕒 Փոխել ժամը</button>
                    <button className="logout-btn res-cancel" type="button" onClick={(e) => cancel(r, e.currentTarget)}>Չեղարկել</button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {user && <MyEvents today={today} />}
      </main>

      <Dialog open={Boolean(moving)} onClose={() => setMoving(null)} className="tb-dialog" labelledBy="move-title">
        {moving && (
          <MoveForm
            entry={moving}
            withTable
            prefix="m-"
            className="admin-form"
            intro={
              <>
                <h2 id="move-title">🕒 Փոխել ամրագրման ժամը</h2>
                <p className="muted">Փոփոխությունից հետո ամրագրումը նորից կսպասի սրճարանի հաստատմանը։</p>
              </>
            }
            onSave={saveMove}
            onCancel={() => setMoving(null)}
          />
        )}
      </Dialog>
    </div>
  )
}

const EVENT_STATUS = {
  confirmed: ['Ամրագրված է', 'res-confirmed'],
  cancelled: ['Չեղարկված է', 'res-cancelled'],
  event_cancelled: ['Միջոցառումը չեղարկվել է', 'res-rejected'],
}

// «Իմ երեկոները»՝ միջոցառումների ամրագրումներ և չեղարկում
function MyEvents({ today }) {
  const [bookings, setBookings] = useState([])

  // Սխալի դեպքում բաժինը պարզապես չի երևա
  const load = useCallback(() => {
    return getJSON('/api/event-bookings')
      .then((res) => {
        if (res.ok) setBookings(res.data.bookings || [])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function cancel(b, button) {
    if (!window.confirm('Չեղարկե՞լ «' + b.title + '»-ի ամրագրումը։')) return
    button.disabled = true
    try {
      const res = await sendJSON('POST', '/api/event-bookings/' + b.id + '/cancel')
      toast(res.ok ? 'Ամրագրումը չեղարկվեց' : ((res.data.errors && res.data.errors.form) || MESSAGES.serverError))
    } catch {
      toast(MESSAGES.serverDown)
    }
    load()
  }

  if (bookings.length === 0) return null

  // Սկզբում՝ մոտակաները, հետո՝ անցածները
  const key = (b) => b.date + ' ' + b.time
  const ordered = bookings.filter((b) => b.date >= today).sort((a, b) => (key(a) < key(b) ? -1 : 1))
    .concat(bookings.filter((b) => b.date < today))

  return (
    <section className="my-events" id="my-events">
      <div className="mine-head">
        <h2>🎶 Իմ երեկոները</h2>
        <Link className="btn-pill ghost small" to="/events">Բոլոր երեկոները →</Link>
      </div>
      <ul className="reservations" id="my-events-list">
        {ordered.map((b) => {
          const k = kindById(b.kind)
          const st = EVENT_STATUS[b.status] || [b.status, '']
          return (
            <li key={b.id} className={'reservation' + (b.date < today ? ' past' : '')}>
              <div className="res-when">
                <strong>{b.time}</strong>
                <span>{formatDateLong(b.date)}</span>
              </div>
              <div className="res-info">
                <strong className="res-place">{k.emoji} {b.title}</strong>
                <span>🍽️ {b.restaurant_name} · 📍 {b.restaurant_city}</span>
                <span>👥 {b.guests} հյուր · {b.price > 0 ? money(b.price * b.guests) + ' (վճարվում է տեղում)' : 'Անվճար մուտք'}</span>
                <span className={'status ' + st[1]}>{st[0]}</span>
                {b.note && <p className="res-note">{b.note}</p>}
              </div>
              {b.can_cancel && (
                <div className="res-actions">
                  <button className="logout-btn res-cancel" type="button" onClick={(e) => cancel(b, e.currentTarget)}>Չեղարկել</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
