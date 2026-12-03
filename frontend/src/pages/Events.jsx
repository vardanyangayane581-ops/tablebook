import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import Dialog from '../components/Dialog.jsx'
import usePage from '../lib/usePage.js'
import { getJSON, sendJSON } from '../lib/api.js'
import { MONTHS, MONTHS_SHORT, WEEKDAYS, WEEKDAYS_SHORT, digitsOnly, money, parseDate } from '../lib/format.js'
import { toast } from '../lib/toast.js'
import { BOOKING, MESSAGES, addDays, localDate } from '@shared/validation.mjs'
import { KINDS, kindById } from '@shared/event-kinds.mjs'

// Օրացույցի շերտում ցույց ենք տալիս այսքան օր
const STRIP_DAYS = 14
const LOGIN_URL = '/login?next=' + encodeURIComponent('/events')

function dayTitle(iso) {
  const today = localDate(new Date())
  const tomorrow = localDate(addDays(new Date(), 1))
  const d = parseDate(iso)
  const text = WEEKDAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()]
  if (iso === today) return 'Այսօր · ' + text
  if (iso === tomorrow) return 'Վաղը · ' + text
  return text
}

function priceText(price) {
  return price > 0 ? money(price) + ' / հյուր' : 'Անվճար մուտք'
}

// Երեկոների օրացույց (/events)՝ առաջիկա միջոցառումներ, զտիչներ և ամրագրում
export default function Events() {
  usePage('page-events', 'Երեկոներ · Tablebook')
  const navigate = useNavigate()
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [kind, setKind] = useState('')
  const [day, setDay] = useState('')
  const [current, setCurrent] = useState(null)

  const load = useCallback(() => {
    return getJSON('/api/events')
      .then((res) => setEvents(res.data.events || []))
      .catch(() => {
        setEvents([])
        setError(MESSAGES.serverDown)
      })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const all = events || []
  // onlyDay՝ միայն այդ օրվա միջոցառումները (օրացույցի շերտի համար)
  function filtered(onlyDay) {
    return all.filter((e) => {
      if (kind && e.kind !== kind) return false
      const wanted = onlyDay === undefined ? day : onlyDay
      return !wanted || e.date === wanted
    })
  }

  // Ամրագրելու համար պետք է մուտք գործել
  async function open(e) {
    const me = await getJSON('/api/me').catch(() => ({ data: {} }))
    if (!me.data.user) return navigate(LOGIN_URL)
    setCurrent(e)
  }

  const list = filtered()
  const now = new Date()
  const days = Array.from({ length: STRIP_DAYS }, (_, i) => localDate(addDays(now, i)))

  // Միջոցառումները խմբավորում ենք ըստ օրերի
  const groups = []
  for (const e of list) {
    const last = groups[groups.length - 1]
    if (last && last.date === e.date) last.events.push(e)
    else groups.push({ date: e.date, events: [e] })
  }

  return (
    <div className="container">
      <Header current="events" />

      <main className="page-main">
        <div className="page-intro">
          <span className="eyebrow">🎶 Երեկոների օրացույց</span>
          <h1>Երեկոներ և միջոցառումներ</h1>
          <p>Կենդանի երաժշտություն, ջազային երեկոներ և ֆուտբոլի դիտում Հայաստանի ռեստորաններում։ Ընտրեք երեկոն և ամրագրեք տեղ ձեր ընկերների համար։</p>
        </div>

        <section className="ev-calendar" aria-labelledby="ev-cal-title">
          <h2 className="visually-hidden" id="ev-cal-title">Առաջիկա օրեր</h2>
          <div className="ev-days" id="ev-days" role="group" aria-label="Ընտրեք օրը">
            {events && days.map((iso, i) => {
              const d = parseDate(iso)
              const onDay = filtered(iso)
              return (
                <button
                  key={iso}
                  className={'ev-day' + (onDay.length ? ' has-events' : '')}
                  type="button"
                  aria-pressed={String(day === iso)}
                  aria-label={dayTitle(iso) + (onDay.length ? ', ' + onDay.length + ' միջոցառում' : ', միջոցառումներ չկան')}
                  onClick={() => setDay(day === iso ? '' : iso)}
                >
                  <span className="ev-day-week">{i === 0 ? 'Այսօր' : WEEKDAYS_SHORT[d.getDay()]}</span>
                  <strong className="ev-day-num">{d.getDate()}</strong>
                  <span className="ev-day-month">{MONTHS_SHORT[d.getMonth()]}</span>
                  <span className="ev-day-dots">
                    {onDay.slice(0, 3).map((e) => <span key={e.id}>{kindById(e.kind).emoji}</span>)}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="toolbar">
          <div className="chips" id="kind-chips" role="group" aria-label="Միջոցառման տեսակ">
            {events && [{ id: '', emoji: '✨', name: 'Բոլորը' }].concat(KINDS).map((k) => {
              const n = all.filter((e) => !k.id || e.kind === k.id).length
              if (k.id && n === 0) return null
              return (
                <button key={k.id || 'all'} className="chip" type="button" aria-pressed={String(kind === k.id)} onClick={() => setKind(k.id)}>
                  {k.emoji} {k.name}
                </button>
              )
            })}
          </div>
        </div>

        <p className="field-error" id="form-error" role="alert">{error}</p>
        <div className="ev-list" id="ev-list" aria-live="polite">
          {events === null && <><div className="skeleton" /><div className="skeleton" /></>}
          {groups.map((g) => (
            <section key={g.date} className="ev-group">
              <h2 className="ev-group-title">{dayTitle(g.date)}</h2>
              <div className="ev-cards">
                {g.events.map((e) => <EventCard key={e.id} e={e} onBook={() => open(e)} />)}
              </div>
            </section>
          ))}
        </div>
        <div className="empty-note" id="ev-empty" hidden={events === null || list.length > 0}>
          <p className="empty-emoji">🎻</p>
          <p id="ev-empty-text">
            {all.length === 0 ? 'Առաջիկայում միջոցառումներ դեռ չկան։ Շուտով կավելանան։' : 'Այս ընտրությամբ միջոցառումներ չկան։'}
          </p>
          <button className="btn-pill ghost small" type="button" id="ev-reset" hidden={all.length === 0}
            onClick={() => { setKind(''); setDay('') }}>
            Ցույց տալ բոլորը
          </button>
        </div>
      </main>

      <SiteFooter />

      <Dialog open={Boolean(current)} onClose={() => setCurrent(null)} className="tb-dialog" labelledBy="ev-d-title">
        {current && (
          <BookEventForm
            event={current}
            onCancel={() => setCurrent(null)}
            onLoginNeeded={() => navigate(LOGIN_URL)}
            onDone={() => {
              setCurrent(null)
              toast('🎉 Տեղերն ամրագրված են։ Տեսեք «Ամրագրումներ» էջում')
              load()
            }}
          />
        )}
      </Dialog>
    </div>
  )
}

function EventCard({ e, onBook }) {
  const k = kindById(e.kind)
  const d = parseDate(e.date)
  // Քանի տեղ է մնացել՝ գծիկով
  const taken = e.capacity - e.seats_left
  const few = e.seats_left > 0 && e.seats_left <= Math.max(5, Math.round(e.capacity * 0.2))

  return (
    <article className={'ev-card kind-' + e.kind}>
      <div className="ev-date">
        <strong>{d.getDate()}</strong>
        <span>{MONTHS_SHORT[d.getMonth()]}</span>
        <span className="ev-time">{e.time}</span>
      </div>
      <div className="ev-body">
        <span className="ev-kind">{k.emoji} {k.name}</span>
        <h3>{e.title}</h3>
        <Link className="ev-place" to={'/restaurant?id=' + e.restaurant_id}>🍽️ {e.restaurant_name} · 📍 {e.restaurant_city}</Link>
        {e.description && <p className="ev-desc">{e.description}</p>}
        <div className="ev-seats">
          <span className="ev-bar"><span style={{ width: Math.round((taken / e.capacity) * 100) + '%' }} /></span>
          <span className={few ? 'ev-few' : ''}>
            {e.seats_left > 0 ? (few ? '🔥 Մնացել է ' + e.seats_left + ' տեղ' : e.seats_left + ' ազատ տեղ') : 'Տեղեր չկան'}
          </span>
        </div>
      </div>
      <div className="ev-side">
        <span className={'ev-price' + (e.price > 0 ? '' : ' free')}>{priceText(e.price)}</span>
        <button className={'btn-pill ' + (e.is_open ? 'primary' : 'ghost') + ' small'} type="button" disabled={!e.is_open} onClick={onBook}>
          {e.is_open ? 'Ամրագրել' : (e.seats_left > 0 ? 'Փակ է' : 'Տեղեր չկան')}
        </button>
      </div>
    </article>
  )
}

// Միջոցառման ամրագրման ձևը (պատուհանում)
function BookEventForm({ event: e, onCancel, onLoginNeeded, onDone }) {
  const [guests, setGuests] = useState(String(Math.min(2, e.seats_left)))
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const k = kindById(e.kind)
  const n = Number(guests) || 0

  async function onSubmit(event) {
    event.preventDefault()
    const count = Number(guests)
    if (!Number.isInteger(count) || count < 1 || count > BOOKING.maxGuests) return setErrors({ guests: MESSAGES.guests })
    if (count > e.seats_left) return setErrors({ guests: 'Մնացել է միայն ' + e.seats_left + ' տեղ' })

    setBusy(true)
    try {
      const res = await sendJSON('POST', '/api/events/' + e.id + '/book', { guests: count, note })
      if (res.status === 401) return onLoginNeeded()
      if (!res.ok) setErrors(res.data.errors || { form: MESSAGES.serverError })
      else return onDone()
    } catch {
      setErrors({ form: MESSAGES.serverDown })
    }
    setBusy(false)
  }

  return (
    <form className="admin-form" id="ev-form" noValidate onSubmit={onSubmit}>
      <p className="ev-d-kind" id="ev-d-kind">{k.emoji} {k.name}</p>
      <h2 id="ev-d-title">{e.title}</h2>
      <p className="muted" id="ev-d-place">
        {dayTitle(e.date) + ', ' + e.time + ' · ' + e.restaurant_name + ' · ' + e.restaurant_city + ' · մնացել է ' + e.seats_left + ' տեղ'}
      </p>
      <div className="field-row">
        <div className="field">
          <label htmlFor="ev-guests">Հյուրերի քանակ</label>
          <input id="ev-guests" name="guests" type="text" inputMode="numeric" maxLength={2} autoComplete="off"
            aria-describedby="ev-guests-error" required value={guests}
            onChange={(ev) => { setGuests(digitsOnly(ev.target.value)); setErrors({}) }} />
          <p className="field-error" id="ev-guests-error">{errors.guests}</p>
        </div>
        <div className="field">
          <span className="field-label">Ընդամենը</span>
          <p className="ev-total" id="ev-total">{e.price > 0 ? money(e.price * n) : 'Անվճար'}</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="ev-note">Նշում (ըստ ցանկության)</label>
        <textarea id="ev-note" name="note" rows={2} maxLength={300} placeholder="Օրինակ՝ բեմի մոտ, ծննդյան օր"
          aria-describedby="ev-note-error" value={note} onChange={(ev) => setNote(ev.target.value)} />
        <p className="field-error" id="ev-note-error">{errors.note}</p>
      </div>
      <p className="muted">Մուտքի գինը վճարվում է տեղում։ Ամրագրումը կարող եք չեղարկել «Ամրագրումներ» էջից մինչև միջոցառման սկիզբը։</p>
      <p className="field-error" id="ev-form-error" role="alert">{errors.form}</p>
      <div className="dialog-actions">
        <button className="btn-pill ghost" type="button" onClick={onCancel}>Չեղարկել</button>
        <button className="btn-pill primary" type="submit" disabled={busy}>Ամրագրել տեղ</button>
      </div>
    </form>
  )
}
