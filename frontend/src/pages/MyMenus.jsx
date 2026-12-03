import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import usePage from '../lib/usePage.js'
import { getJSON } from '../lib/api.js'
import { STATUS_TEXT, formatDate, money } from '../lib/format.js'
import { localDate } from '@shared/validation.mjs'

// Իմ ճաշացանկերը (/my-menus)
export default function MyMenus() {
  usePage('page-my-menus', 'Իմ ճաշացանկերը · Tablebook')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [notice] = useState(() =>
    params.get('created') ? '✅ Պատվերը ուղարկվեց ռեստորանին։ Հաստատումից հետո կարգավիճակը կփոխվի։' : ''
  )
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const today = localDate(new Date())

  // Հասցեից հանում ենք ?created=1-ը, որ էջը թարմացնելիս հաղորդագրությունը չկրկնվի
  useEffect(() => {
    if (params.get('created')) setParams({}, { replace: true })
  }, [params, setParams])

  const load = useCallback(() => {
    getJSON('/api/evening-menus')
      .then((res) => {
        if (res.status === 401) return navigate('/login?next=/my-menus', { replace: true })
        setData({ menus: res.data.menus || [], cashback: res.data.cashback_total || 0 })
      })
      .catch(() => setError('Սերվերը հասանելի չէ։'))
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  async function cancel(m, button) {
    if (!window.confirm('Չեղարկե՞լ այս ճաշացանկը')) return
    button.disabled = true
    const res = await getJSON('/api/evening-menus/' + m.id + '/cancel', { method: 'POST' })
      .catch(() => ({ ok: false, data: {} }))
    if (!res.ok) {
      setError((res.data.errors && res.data.errors.form) || 'Չհաջողվեց չեղարկել')
      button.disabled = false
      return
    }
    load()
  }

  const menus = data ? data.menus : []

  return (
    <div className="container">
      <Header current="my-menus" />

      <main className="page-main narrow">
        <div className="page-intro row">
          <div>
            <h1>Իմ ճաշացանկերը</h1>
            <p>Ձեր հաստատած երեկոները և նրանց կարգավիճակը։</p>
          </div>
          <Link className="btn-pill primary" to="/restaurants">+ Նոր ճաշացանկ</Link>
        </div>

        <p className="notice" id="notice" role="status" hidden={!notice}>{notice}</p>
        <p className="field-error" id="form-error" role="alert">{error}</p>

        <div className="cashback-wallet" id="cashback-wallet" hidden={!(data && data.cashback > 0)}>
          <span className="cb-icon" aria-hidden="true">🎁</span>
          <div>
            <span>Ձեր կուտակած հետվճարը</span>
            <strong id="wallet-amount">{money(data ? data.cashback : 0)}</strong>
          </div>
          <small>5% յուրաքանչյուր քարտով վճարումից</small>
        </div>

        <div className="empty" id="empty" hidden={!data || menus.length > 0}>
          <p className="empty-emoji" aria-hidden="true">🥂</p>
          <p>Դուք դեռ ճաշացանկ չեք կազմել։</p>
          <Link className="btn-pill primary" to="/restaurants">Ընտրել ռեստորան</Link>
        </div>

        <ul className="menu-orders" id="menu-orders">
          {menus.map((m) => (
            <li key={m.id} className={'order-card' + (m.date < today ? ' past' : '')}>
              <div className="order-head">
                <div className="order-when">
                  <strong>{m.time}</strong>
                  <span>{formatDate(m.date)}</span>
                </div>
                <div className="order-info">
                  <h3>{m.restaurant_name}</h3>
                  <span>{m.guests} հյուր · {money(m.total)}</span>
                </div>
                <span className={'status res-' + m.status}>{STATUS_TEXT[m.status]}</span>
              </div>
              <ul className="order-dishes">
                {m.items.map((i, index) => (
                  <li key={index}>
                    <span>{i.qty} × {i.name}</span>
                    <span>{money(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <PaymentRow p={m.payment} />
              {m.note && <p className="res-note">📝 {m.note}</p>}
              {(m.status === 'pending' || m.status === 'confirmed') && m.date >= today && (
                <button className="logout-btn" type="button" onClick={(e) => cancel(m, e.currentTarget)}>Չեղարկել</button>
              )}
            </li>
          ))}
        </ul>
      </main>

      <SiteFooter />
    </div>
  )
}

function PaymentRow({ p }) {
  p = p || { method: 'cash', status: 'unpaid', cashback: 0 }
  if (p.method === 'card') {
    return (
      <div className="pay-row">
        <span className="pay-chip card">💳 {(p.card_brand || 'Քարտ') + ' •••• ' + (p.card_last4 || '')}</span>
        {p.status === 'refunded'
          ? <span className="pay-chip refunded">↩ Գումարը վերադարձվել է</span>
          : <span className="pay-chip paid">✓ Վճարված</span>}
        {p.cashback > 0 && <span className="pay-chip cashback">🎁 +{money(p.cashback)} հետվճար</span>}
      </div>
    )
  }
  return (
    <div className="pay-row">
      <span className="pay-chip cash">💵 Կանխիկ</span>
      <span className={'pay-chip ' + (p.status === 'paid' ? 'paid' : 'unpaid')}>
        {p.status === 'paid' ? '✓ Վճարված' : 'Վճարվելու է ռեստորանում'}
      </span>
    </div>
  )
}
