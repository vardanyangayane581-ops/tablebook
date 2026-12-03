import { useCallback, useEffect, useState } from 'react'
import Dialog from '../../components/Dialog.jsx'
import RestaurantOptions from '../../components/RestaurantOptions.jsx'
import { digitsOnly, money, shortDate } from '../../lib/format.js'
import { toast } from '../../lib/toast.js'
import { addDays, localDate } from '@shared/validation.mjs'
import { KINDS, kindById } from '@shared/event-kinds.mjs'
import { api, errorsOf, firstRestaurantId, send } from './adminApi.js'

// Միջոցառումներ (երեկոների օրացույց)
export default function EventsAdmin({ restaurants }) {
  const [events, setEvents] = useState(null)
  const [editing, setEditing] = useState(null)
  const [guestsOf, setGuestsOf] = useState(null)
  const today = localDate(new Date())

  const load = useCallback(() => {
    return api('/api/admin/events')
      .then((res) => setEvents(res.data.events || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function toggle(e, checked) {
    const res = await send('PUT', '/api/admin/events/' + e.id, { ...e, is_active: checked })
    toast(res.ok
      ? (checked ? 'Միջոցառումը ցուցադրվում է' : 'Միջոցառումը թաքցվեց')
      : ((res.data.errors && Object.values(res.data.errors)[0]) || 'Չհաջողվեց'))
    load()
  }

  async function remove(e) {
    if (!window.confirm('Ջնջե՞լ «' + e.title + '»-ը')) return
    const res = await send('DELETE', '/api/admin/events/' + e.id)
    toast(res.ok ? 'Միջոցառումը ջնջվեց' : ((res.data.errors && res.data.errors.form) || 'Չհաջողվեց'))
    load()
  }

  const list = events || []

  return (
    <section className="admin-tab" id="tab-events">
      <div className="admin-head">
        <h1>Միջոցառումներ</h1>
        <div className="filters">
          <a className="btn-pill ghost" href="/events" target="_blank" rel="noopener">Դիտել էջը ↗</a>
          <button className="btn-pill primary" type="button" id="add-event" onClick={() => setEditing({})}>+ Նոր միջոցառում</button>
        </div>
      </div>
      <p className="muted">Կենդանի երաժշտություն, ջազ, ֆուտբոլի դիտում։ Հյուրերը տեղ են ամրագրում «Երեկոներ» էջից, և ամրագրումը միանգամից հաստատվում է, եթե տեղ կա։ Թաքցված միջոցառման հյուրերը կտեսնեն, որ այն չեղարկվել է։</p>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Միջոցառում</th><th>Օր և ժամ</th><th>Մուտք</th><th>Տեղեր</th><th>Ցուցադրել</th><th><span className="visually-hidden">Գործողություններ</span></th></tr>
          </thead>
          <tbody id="event-rows">
            {events && list.length === 0 && (
              <tr><td className="muted" colSpan={6}>Միջոցառումներ դեռ չկան։ Ավելացրեք առաջինը։</td></tr>
            )}
            {list.map((e) => {
              const past = e.date < today
              return (
                <tr key={e.id} className={!e.is_active || past ? 'dim' : undefined}>
                  <td>
                    <span className="row-emoji">{kindById(e.kind).emoji}</span>
                    <strong>{e.title}</strong>
                    <small className="row-sub">{e.restaurant_name + ' · ' + e.restaurant_city + (past ? ' · անցած' : '')}</small>
                  </td>
                  <td>{shortDate(e.date) + ', ' + e.time}</td>
                  <td>{e.price > 0 ? money(e.price) : 'Անվճար'}</td>
                  <td>
                    <button className="link-btn" type="button" title="Տեսնել հյուրերին" onClick={() => setGuestsOf(e)}>
                      {e.booked + ' / ' + e.capacity}
                    </button>
                  </td>
                  <td>
                    <input type="checkbox" className="switch-input" checked={e.is_active} aria-label={'Ցուցադրել՝ ' + e.title}
                      onChange={(ev) => toggle(e, ev.target.checked)} />
                  </td>
                  <td className="cell-actions">
                    <button className="link-btn" type="button" onClick={() => setEditing(e)}>Խմբագրել</button>
                    <button className="link-btn danger" type="button" onClick={() => remove(e)}>Ջնջել</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} className="admin-dialog" labelledBy="ed-title">
        {editing && (
          <EventForm
            event={editing.id ? editing : null}
            restaurants={restaurants}
            onCancel={() => setEditing(null)}
            onSaved={(wasEdit) => {
              setEditing(null)
              toast(wasEdit ? 'Միջոցառումը թարմացվեց' : 'Միջոցառումը ավելացվեց 🎶')
              load()
            }}
          />
        )}
      </Dialog>

      <Dialog open={Boolean(guestsOf)} onClose={() => setGuestsOf(null)} className="admin-dialog" labelledBy="gd-title">
        {guestsOf && <GuestList event={guestsOf} onClose={() => setGuestsOf(null)} />}
      </Dialog>
    </section>
  )
}

function EventForm({ event: e, restaurants, onCancel, onSaved }) {
  const today = localDate(new Date())
  const [form, setForm] = useState(() => ({
    restaurant_id: e ? String(e.restaurant_id) : firstRestaurantId(restaurants),
    kind: e ? e.kind : KINDS[0].id,
    title: e ? e.title : '',
    description: e ? e.description : '',
    date: e ? e.date : localDate(addDays(new Date(), 7)),
    time: e ? e.time : '20:00',
    price: e ? String(e.price) : '0',
    capacity: e ? String(e.capacity) : '30',
    is_active: e ? e.is_active : true,
  }))
  const [errors, setErrors] = useState({})
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(event) {
    event.preventDefault()
    const payload = { ...form, price: Number(form.price || 0), capacity: Number(form.capacity) }
    const res = e
      ? await send('PUT', '/api/admin/events/' + e.id, payload)
      : await send('POST', '/api/admin/events', payload)
    if (!res.ok) return setErrors(errorsOf(res))
    onSaved(Boolean(e))
  }

  return (
    <form className="admin-form" id="event-form" noValidate onSubmit={onSubmit}>
      <h2 id="ed-title">{e ? 'Խմբագրել միջոցառումը' : 'Նոր միջոցառում'}</h2>
      <div className="field-row">
        <div className="field">
          <label htmlFor="e-restaurant-in">Ռեստորան *</label>
          <select id="e-restaurant-in" name="restaurant_id" required value={form.restaurant_id} onChange={(ev) => set('restaurant_id', ev.target.value)}>
            <RestaurantOptions restaurants={restaurants} />
          </select>
          <p className="field-error" id="e-restaurant_id-error">{errors.restaurant_id}</p>
        </div>
        <div className="field">
          <label htmlFor="e-kind-in">Տեսակ *</label>
          <select id="e-kind-in" name="kind" required value={form.kind} onChange={(ev) => set('kind', ev.target.value)}>
            {KINDS.map((k) => <option key={k.id} value={k.id}>{k.emoji} {k.name}</option>)}
          </select>
          <p className="field-error" id="e-kind-error">{errors.kind}</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="e-title-in">Անուն *</label>
        <input id="e-title-in" name="title" maxLength={80} placeholder="Օր.՝ Ջազային երեկո տերասում" required value={form.title} onChange={(ev) => set('title', ev.target.value)} />
        <p className="field-error" id="e-title-error">{errors.title}</p>
      </div>
      <div className="field">
        <label htmlFor="e-desc-in">Նկարագրություն</label>
        <textarea id="e-desc-in" name="description" rows={2} maxLength={300} placeholder="Ով է նվագում, ինչ է սպասվում" value={form.description} onChange={(ev) => set('description', ev.target.value)} />
        <p className="field-error" id="e-description-error">{errors.description}</p>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="e-date-in">Օր *</label>
          <input id="e-date-in" name="date" type="date" required min={e && e.date < today ? e.date : today} value={form.date} onChange={(ev) => set('date', ev.target.value)} />
          <p className="field-error" id="e-date-error">{errors.date}</p>
        </div>
        <div className="field">
          <label htmlFor="e-time-in">Ժամ *</label>
          <input id="e-time-in" name="time" type="time" required value={form.time} onChange={(ev) => set('time', ev.target.value)} />
          <p className="field-error" id="e-time-error">{errors.time}</p>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="e-price-in">Մուտքի գին (֏, 0՝ անվճար)</label>
          <input id="e-price-in" name="price" type="text" inputMode="numeric" maxLength={7} autoComplete="off" value={form.price} onChange={(ev) => set('price', digitsOnly(ev.target.value))} />
          <p className="field-error" id="e-price-error">{errors.price}</p>
        </div>
        <div className="field">
          <label htmlFor="e-capacity-in">Տեղերի քանակ *</label>
          <input id="e-capacity-in" name="capacity" type="text" inputMode="numeric" maxLength={3} autoComplete="off" required value={form.capacity} onChange={(ev) => set('capacity', digitsOnly(ev.target.value))} />
          <p className="field-error" id="e-capacity-error">{errors.capacity}</p>
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="is_active" checked={form.is_active} onChange={(ev) => set('is_active', ev.target.checked)} /> Ցուցադրել «Երեկոներ» էջում
      </label>
      <p className="field-error" id="e-form-error" role="alert">{errors.form}</p>
      <div className="dialog-actions">
        <button className="btn-pill ghost" type="button" onClick={onCancel}>Չեղարկել</button>
        <button className="btn-pill primary" type="submit">Պահպանել</button>
      </div>
    </form>
  )
}

// Ով է ամրագրել միջոցառումը
function GuestList({ event: e, onClose }) {
  const [bookings, setBookings] = useState(null)

  useEffect(() => {
    api('/api/admin/events/' + e.id + '/bookings')
      .then((res) => setBookings(res.data.bookings || []))
      .catch(() => {})
  }, [e.id])

  return (
    <div className="admin-form">
      <h2 id="gd-title">{kindById(e.kind).emoji} {e.title}</h2>
      <p className="muted" id="gd-sub">{shortDate(e.date) + ', ' + e.time + ' · ամրագրված է ' + e.booked + ' տեղ ' + e.capacity + '-ից'}</p>
      <ul className="guest-list" id="gd-list">
        {bookings === null && <li className="muted">Բեռնվում է…</li>}
        {bookings && bookings.length === 0 && <li className="muted">Դեռ ոչ ոք չի ամրագրել։</li>}
        {(bookings || []).map((b) => (
          <li key={b.id} className={b.status === 'cancelled' ? 'dim' : undefined}>
            <strong>{b.customer.name}</strong>
            <span>{'👥 ' + b.guests + ' · 📞 ' + b.customer.telephone + (b.status === 'cancelled' ? ' · չեղարկված' : '')}</span>
            {b.note && <small className="muted">{b.note}</small>}
          </li>
        ))}
      </ul>
      <div className="dialog-actions">
        <button className="btn-pill primary" type="button" onClick={onClose}>Փակել</button>
      </div>
    </div>
  )
}
