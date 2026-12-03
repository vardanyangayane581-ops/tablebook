import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import FloorPlan from '../components/FloorPlan.jsx'
import TimeGrid from '../components/TimeGrid.jsx'
import TableSelect from '../components/TableSelect.jsx'
import RestaurantOptions from '../components/RestaurantOptions.jsx'
import usePage from '../lib/usePage.js'
import { useAuth, useLoginUrl } from '../lib/auth.js'
import { getJSON, sendJSON } from '../lib/api.js'
import { digitsOnly } from '../lib/format.js'
import { focusFirstError, hasErrors, invalid, withoutKey } from '../lib/forms.js'
import { dateLimits, effectiveTable, effectiveTime, isBlocked, useAvailability } from '../lib/booking.js'
import { MESSAGES, validateReservation } from '@shared/validation.mjs'
import { regionById, regionTitle } from '@shared/regions.mjs'

// Սեղանի ամրագրում (/book?restaurant=ID)
export default function Book() {
  usePage('page-book', 'Ամրագրել սեղան · Tablebook')
  const { user } = useAuth()
  const navigate = useNavigate()
  const loginUrl = useLoginUrl()
  const [params, setParams] = useSearchParams()
  const formRef = useRef(null)

  const [restaurants, setRestaurants] = useState([])
  const [restaurantId, setRestaurantId] = useState(params.get('restaurant') || '')
  const [date, setDate] = useState(() => dateLimits().min)
  const [guests, setGuests] = useState('2')
  const [tableId, setTableId] = useState('')
  const [time, setTime] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  // Մուտք չգործած հյուրին ուղարկում ենք մուտքի էջ, իսկ հետո՝ հետ այս էջ
  useEffect(() => {
    if (user === null) navigate(loginUrl, { replace: true })
  }, [user, loginUrl, navigate])

  useEffect(() => {
    getJSON('/api/restaurants')
      .then((res) => setRestaurants(res.data.restaurants || []))
      .catch(() => {})
  }, [])

  // Եթե հասցեում նշված ռեստորանը չկա ցանկում, ընտրությունը դատարկ է
  const restaurant = restaurants.find((r) => String(r.id) === restaurantId) || null
  const chosen = restaurant ? restaurantId : ''

  const { tables, busy: busyMap } = useAvailability({ date, restaurant: chosen })
  const table = effectiveTable(tables, tableId, guests)
  const busyTimes = busyMap[table] || []
  const chosenTime = effectiveTime(date, busyTimes, time)
  const limits = dateLimits()

  function changeRestaurant(value) {
    setRestaurantId(value)
    setTableId('')
    clearError('restaurant_id')
    if (value) setParams({ restaurant: value }, { replace: true })
  }

  function clearError(name) {
    setErrors((old) => (old[name] ? withoutKey(old, name) : old))
  }

  // Ժամն ընտրելուց հետո քարտեզը ցույց է տալիս, թե որ սեղաններն են այդ ժամին զբաղված
  function stateOf(t) {
    if (t.seats < (Number(guests) || 1)) return 'small'
    const taken = busyMap[String(t.id)] || []
    if (chosenTime && isBlocked(chosenTime, taken)) return 'busy'
    return String(t.id) === table ? 'selected' : 'free'
  }

  function showErrors(list) {
    setErrors(list)
    requestAnimationFrame(() => focusFirstError(formRef.current, list))
  }

  async function onSubmit(event) {
    event.preventDefault()
    const input = { restaurant_id: chosen, date, guests, table_id: table, time: chosenTime, note }

    const check = validateReservation(input, new Date())
    if (!input.restaurant_id) check.errors.restaurant_id = MESSAGES.restaurantEmpty
    if (!input.table_id) check.errors.table_id = MESSAGES.tableEmpty
    if (hasErrors(check.errors)) return showErrors(check.errors)
    setErrors({})

    setBusy(true)
    try {
      const res = await sendJSON('POST', '/api/reservations', input)
      if (res.status === 401) return navigate(loginUrl)
      if (res.ok) return navigate('/my-reservations?new=1')
      showErrors(res.data.errors || { form: MESSAGES.serverError })
    } catch {
      showErrors({ form: MESSAGES.serverDown })
    }
    setBusy(false)
  }

  const region = restaurant ? regionById(restaurant.region) : null

  return (
    <div className="container">
      <Header />

      <main className="auth-page">
        <div className="auth-card">
          <h1>Ամրագրել սեղան</h1>
          <p className="lead">Ընտրեք ռեստորանը, օրը, ժամը և հյուրերի քանակը։ Ռեստորանը կհաստատի ձեր ամրագրումը։</p>

          {/* Ընտրված ռեստորանի փոքր քարտը՝ նկարով */}
          {restaurant && (
            <div className="book-place" id="book-place" style={{ '--cover': "url('/img/" + restaurant.image + "')" }}>
              <div className="book-place-text">
                <span id="bp-city">📍 {restaurant.city + (region && region.id !== 'yerevan' ? ' · ' + regionTitle(region) : '')}</span>
                <strong id="bp-name">{restaurant.name}</strong>
                <Link id="bp-menu" to={'/restaurant?id=' + restaurant.id}>Դիտել մենյուն →</Link>
              </div>
            </div>
          )}

          <form ref={formRef} className="book-form" noValidate onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="book-restaurant">Ռեստորան</label>
              <select
                id="book-restaurant"
                name="restaurant_id"
                value={chosen}
                onChange={(e) => changeRestaurant(e.target.value)}
                aria-describedby="restaurant_id-error"
                aria-invalid={invalid(errors, 'restaurant_id')}
                required
              >
                <option value="">Ընտրեք ռեստորանը</option>
                <RestaurantOptions restaurants={restaurants} />
              </select>
              <p className="field-error" id="restaurant_id-error">{errors.restaurant_id}</p>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="book-date">Օր</label>
                <input
                  id="book-date"
                  name="date"
                  type="date"
                  min={limits.min}
                  max={limits.max}
                  value={date}
                  onChange={(e) => { setDate(e.target.value); clearError('date') }}
                  aria-describedby="date-error"
                  aria-invalid={invalid(errors, 'date')}
                  required
                />
                <p className="field-error" id="date-error">{errors.date}</p>
              </div>
              <div className="field">
                <label htmlFor="book-guests">Հյուրերի քանակ</label>
                <input
                  id="book-guests"
                  name="guests"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  autoComplete="off"
                  value={guests}
                  onChange={(e) => { setGuests(digitsOnly(e.target.value)); clearError('guests') }}
                  aria-describedby="guests-error"
                  aria-invalid={invalid(errors, 'guests')}
                  required
                />
                <p className="field-error" id="guests-error">{errors.guests}</p>
              </div>
            </div>
            <div className="field">
              <label htmlFor="book-table">Սեղան</label>
              <p className="plan-lead">Սեղմեք սեղանի վրա քարտեզում կամ ընտրեք ցանկից։</p>
              <FloorPlan
                id="book-plan"
                tables={tables}
                stateOf={stateOf}
                emptyText={chosen ? 'Այս ռեստորանը դեռ ազատ սեղաններ չունի' : 'Նախ ընտրեք ռեստորանը'}
                onSelect={(tid) => { setTableId(String(tid)); clearError('table_id') }}
              />
              <p className="time-legend plan-legend">
                <span className="dot free" /> ազատ <span className="dot chosen" /> ձեր ընտրածը <span className="dot busy" /> այդ ժամին զբաղված <span className="dot small" /> փոքր է
              </p>
              <TableSelect
                id="book-table"
                tables={tables}
                value={table}
                guests={guests}
                onChange={(v) => { setTableId(v); clearError('table_id') }}
                emptyText={chosen ? 'Ազատ սեղաններ չկան' : 'Նախ ընտրեք ռեստորանը'}
                describedBy="table_id-error"
                invalid={errors.table_id}
              />
              <p className="field-error" id="table_id-error">{errors.table_id}</p>
            </div>
            <div className="field">
              <span className="field-label" id="book-time-label">Ժամ</span>
              <TimeGrid
                id="book-time"
                labelledBy="book-time-label"
                describedBy="time-error"
                date={date}
                busy={busyTimes}
                value={chosenTime}
                onChange={(v) => { setTime(v); clearError('time') }}
              />
              <p className="time-legend"><span className="dot free" /> ազատ <span className="dot busy" /> ամրագրված (նույն սեղանը՝ 1 ժամ ընդմիջումով)</p>
              <p className="field-error" id="time-error">{errors.time}</p>
            </div>
            <div className="field">
              <label htmlFor="book-note">Նշում (ըստ ցանկության)</label>
              <textarea
                id="book-note"
                name="note"
                rows={3}
                maxLength={300}
                value={note}
                onChange={(e) => { setNote(e.target.value); clearError('note') }}
                aria-describedby="note-error"
                aria-invalid={invalid(errors, 'note')}
                placeholder="Օրինակ՝ պատուհանի մոտ, մանկական աթոռ"
              />
              <p className="field-error" id="note-error">{errors.note}</p>
            </div>
            <p className="field-error" id="form-error" role="alert">{errors.form}</p>
            <button className="btn btn-primary" type="submit" disabled={busy}>Ամրագրել</button>
          </form>

          <p className="switch"><Link to="/my-reservations">Իմ ամրագրումները</Link></p>
        </div>
      </main>
    </div>
  )
}
