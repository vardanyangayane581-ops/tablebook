import { useCallback, useEffect, useState } from 'react'
import Dialog from '../../components/Dialog.jsx'
import MoveForm from '../../components/MoveForm.jsx'
import { money } from '../../lib/format.js'
import { toast } from '../../lib/toast.js'
import { localDate } from '@shared/validation.mjs'
import { ADMIN_STATUS, api, errorsOf, send } from './adminApi.js'

// Ամեն տեսակի իր API հասցեն
function baseUrl(entry) {
  return entry.kind === 'menu' ? '/api/admin/evening-menus/' : '/api/admin/reservations/'
}

const PAY_STATUS = { paid: '✓ Վճարված', unpaid: '⏳ Չվճարված', refunded: '↩ Վերադարձված' }

// Ամրագրումներ՝ սեղան առանց մենյուի և մենյուով պատվերներ
export default function Orders({ reloadOverview }) {
  const [all, setAll] = useState(null)
  const [status, setStatus] = useState('')
  const [kind, setKind] = useState('')
  const [pay, setPay] = useState('')
  const [moving, setMoving] = useState(null)
  const today = localDate(new Date())

  const load = useCallback(() => {
    return Promise.all([api('/api/admin/evening-menus'), api('/api/admin/reservations')])
      .then(([menus, tables]) => {
        setAll((menus.data.menus || []).map((m) => ({ kind: 'menu', ...m })).concat(tables.data.reservations || []))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function setEntryStatus(entry, next) {
    const res = await send('POST', baseUrl(entry) + entry.id + '/status', { status: next })
    toast(res.ok ? (next === 'confirmed' ? 'Ամրագրումը հաստատվեց' : 'Ամրագրումը մերժվեց') : 'Չհաջողվեց')
    load()
    reloadOverview()
  }

  async function markPaid(entry) {
    if (!window.confirm('Նշե՞լ, որ ' + money(entry.total) + ' կանխիկ ստացվել է')) return
    const res = await send('POST', '/api/admin/evening-menus/' + entry.id + '/paid', {})
    toast(res.ok ? 'Վճարումը նշվեց' : ((res.data.errors && res.data.errors.form) || 'Չհաջողվեց'))
    load()
  }

  async function saveMove(payload) {
    const res = await send('POST', baseUrl(moving) + moving.id + '/move', payload)
    if (!res.ok) return errorsOf(res)
    setMoving(null)
    toast('Ժամը փոխվեց՝ ' + payload.date + ', ' + payload.time)
    load()
    return null
  }

  // Սպասողները՝ վերևում, հետո՝ ըստ օրվա և ժամի
  const entries = (all || [])
    .filter((e) => !status || e.status === status)
    .filter((e) => !kind || e.kind === kind)
    .filter((e) => !pay || (e.kind === 'menu' && e.payment && e.payment.method === pay))
    .sort((a, b) => {
      const pa = a.status === 'pending' ? 0 : 1
      const pb = b.status === 'pending' ? 0 : 1
      if (pa !== pb) return pa - pb
      return (a.date + a.time) < (b.date + b.time) ? -1 : 1
    })

  return (
    <section className="admin-tab" id="tab-orders">
      <div className="admin-head">
        <h1>Ամրագրումներ</h1>
        <div className="filters">
          <select id="kind-filter" aria-label="Զտել ըստ տեսակի" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Բոլոր տեսակները</option>
            <option value="table">🪑 Միայն սեղան</option>
            <option value="menu">🍽️ Մենյուով</option>
          </select>
          <select id="pay-filter" aria-label="Զտել ըստ վճարման" value={pay} onChange={(e) => setPay(e.target.value)}>
            <option value="">Բոլոր վճարումները</option>
            <option value="card">💳 Քարտով</option>
            <option value="cash">💵 Կանխիկ</option>
          </select>
          <select id="order-filter" aria-label="Զտել ըստ կարգավիճակի" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Բոլոր կարգավիճակները</option>
            <option value="pending">Սպասում են</option>
            <option value="confirmed">Հաստատված</option>
            <option value="rejected">Մերժված</option>
            <option value="cancelled">Չեղարկված</option>
          </select>
        </div>
      </div>
      <p className="empty-note" id="orders-empty" hidden={!all || entries.length > 0}>Ամրագրումներ դեռ չկան։</p>
      <ul className="menu-orders" id="admin-orders">
        {entries.map((e) => {
          const paidByCard = e.kind === 'menu' && e.payment && e.payment.method === 'card' && e.payment.status === 'paid'
          const active = e.status === 'pending' || e.status === 'confirmed'
          const canMarkPaid = e.kind === 'menu' && e.payment && e.payment.method === 'cash' && e.payment.status === 'unpaid' && active
          const canMove = active && e.date >= today
          return (
            <li key={e.kind + e.id} className={'order-card kind-' + e.kind + (e.date < today ? ' past' : '')}>
              <div className="order-head">
                <div className="order-when">
                  <strong>{e.time}</strong>
                  <span>{e.date}</span>
                </div>
                <div className="order-info">
                  <h3>
                    <span className={'kind-badge ' + e.kind}>{e.kind === 'menu' ? '🍽️ Մենյուով' : '🪑 Միայն սեղան'}</span>
                    {' ' + (e.kind === 'menu'
                      ? e.restaurant_name
                      : (e.restaurant_name ? e.restaurant_name + ' · ' : '') + (e.table_name || 'Սեղանը նշված չէ'))}
                  </h3>
                  <span>👤 {e.customer.name} · 📞 {e.customer.telephone}</span>
                  <span>{e.guests} հյուր{e.kind === 'menu' ? ' · ' + money(e.total) : ''}</span>
                </div>
                <span className={'status res-' + e.status}>{ADMIN_STATUS[e.status]}</span>
              </div>

              {e.kind === 'menu' && (
                <>
                  <ul className="order-dishes">
                    {e.items.map((i, index) => (
                      <li key={index}>
                        <span>{i.qty} × {i.name}</span>
                        <span>{money(i.price * i.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  <PaymentPanel e={e} />
                </>
              )}
              {e.note && <p className="res-note">📝 {e.note}</p>}

              {(e.status === 'pending' || canMarkPaid || canMove) && (
                <div className="row-actions">
                  {e.status === 'pending' && (
                    <>
                      <button className="btn-pill primary small" type="button" onClick={() => setEntryStatus(e, 'confirmed')}>✓ Հաստատել</button>
                      <button
                        className="btn-pill ghost small danger"
                        type="button"
                        onClick={() => {
                          if (paidByCard && !window.confirm('Պատվերը վճարված է քարտով։ Մերժելիս ' + money(e.total) + ' կվերադարձվի հաճախորդին։ Շարունակե՞լ')) return
                          setEntryStatus(e, 'rejected')
                        }}
                      >
                        ✕ Մերժել
                      </button>
                    </>
                  )}
                  {canMarkPaid && (
                    <button className="btn-pill ghost small" type="button" onClick={() => markPaid(e)}>💵 Կանխիկը ստացվել է</button>
                  )}
                  {canMove && (
                    <button className="btn-pill ghost small" type="button" onClick={() => setMoving(e)}>🕒 Փոխել ժամը</button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <Dialog open={Boolean(moving)} onClose={() => setMoving(null)} className="admin-dialog" labelledBy="mv-title">
        {moving && (
          <MoveForm
            entry={moving}
            withTable={moving.kind === 'table'}
            prefix="mv-"
            className="admin-form"
            intro={
              <>
                <h2 id="mv-title">🕒 Փոխել ամրագրման ժամը</h2>
                <p className="muted" id="mv-who">
                  👤 {moving.customer.name} · {moving.guests} հյուր · հիմա՝ {moving.date}, {moving.time}
                </p>
              </>
            }
            onSave={saveMove}
            onCancel={() => setMoving(null)}
          />
        )}
      </Dialog>
    </section>
  )
}

// Ինչպես է կատարվելու (կամ կատարվել) վճարումը
function PaymentPanel({ e }) {
  const p = e.payment || { method: 'cash', status: 'unpaid', cashback: 0 }
  const isCard = p.method === 'card'
  let sub
  if (isCard && p.status === 'refunded') sub = 'Գումարը վերադարձվել է հաճախորդին'
  else if (isCard) sub = money(e.total) + ' վճարված է առցանց' + (p.cashback ? ' · հաճախորդի հետվճարը՝ ' + money(p.cashback) : '')
  else if (p.status === 'paid') sub = money(e.total) + ' ստացվել է կանխիկ'
  else sub = money(e.total) + ' ստանալ հաճախորդից տեղում'

  return (
    <div className={'admin-pay ' + (isCard ? 'card' : 'cash') + ' st-' + p.status}>
      <span className="ap-icon" aria-hidden="true">{isCard ? '💳' : '💵'}</span>
      <div className="ap-text">
        <strong>{isCard ? 'Քարտով · ' + (p.card_brand || 'Քարտ') + ' •••• ' + (p.card_last4 || '') : 'Կանխիկ՝ ռեստորանում'}</strong>
        <span>{sub}</span>
      </div>
      <span className="ap-status">{PAY_STATUS[p.status] || p.status}</span>
    </div>
  )
}
