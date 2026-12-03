import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import Stepper from '../components/Stepper.jsx'
import TimeGrid from '../components/TimeGrid.jsx'
import Dialog from '../components/Dialog.jsx'
import usePage from '../lib/usePage.js'
import { useAuth } from '../lib/auth.js'
import { getJSON, sendJSON } from '../lib/api.js'
import { CATEGORY_NAMES, CATEGORY_ORDER, digitsOnly, formatDate, money } from '../lib/format.js'
import { hasErrors, withoutKey } from '../lib/forms.js'
import { dateLimits, effectiveTime } from '../lib/booking.js'
import { clear, count, setQty, total, useCart } from '../lib/cart.js'
import { MESSAGES, cardBrand, cardDigits, cashbackFor, validatePayment, validateReservation } from '@shared/validation.mjs'

const LOGIN_URL = '/login?next=/cart'

// Զամբյուղ / երեկոյի ճաշացանկ (/cart)
export default function Cart() {
  usePage('page-cart', 'Զամբյուղ · Tablebook')
  const cart = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const loggedIn = Boolean(user)

  // Ժամեր և օրեր՝ նույն կանոններով և նույն գունավոր կոճակներով, ինչ սեղանի ամրագրումը։
  // Ճաշացանկը սեղան չունի, դրա համար զբաղված ժամեր չկան
  const [date, setDate] = useState(() => dateLimits().min)
  const [time, setTime] = useState('19:00')
  const [guests, setGuests] = useState('2')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [order, setOrder] = useState(null)
  const [cardEnabled, setCardEnabled] = useState(true)

  useEffect(() => {
    getJSON('/api/payment-options')
      .then((res) => setCardEnabled(res.data.card !== false))
      .catch(() => {})
  }, [])

  const limits = dateLimits()
  const chosenTime = effectiveTime(date, [], time)
  const sum = total(cart)
  const perGuest = Math.round(sum / Math.max(1, Number(guests) || 1))

  function clearError(name) {
    setErrors((old) => (old[name] ? withoutKey(old, name) : old))
  }

  function onSubmit(event) {
    event.preventDefault()
    if (!loggedIn) return navigate(LOGIN_URL)
    const input = { date, time: chosenTime, guests, note }
    const check = validateReservation(input, new Date())
    if (hasErrors(check.errors)) return setErrors(check.errors)
    setErrors({})
    setOrder(input)
  }

  // Ամսաթվի կամ ժամի սխալը վճարման պատուհանից ցույց ենք տալիս հիմնական ձևում
  function onOrderErrors(list) {
    setOrder(null)
    setErrors(list)
  }

  if (cart.items.length === 0 && !order) {
    return (
      <div className="container">
        <Header current="cart" />
        <main className="page-main">
          <Intro />
          <div className="empty" id="cart-empty">
            <p className="empty-emoji" aria-hidden="true">🍽️</p>
            <p>Զամբյուղը դատարկ է։</p>
            <Link className="btn-pill primary" to="/restaurants">Ընտրել ռեստորան</Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  return (
    <div className="container">
      <Header current="cart" />

      <main className="page-main">
        <Intro />

        <div className="cart-layout" id="cart-layout" hidden={cart.items.length === 0}>
          <section className="evening-menu" aria-labelledby="em-title">
            <div className="em-head">
              <div>
                <p className="em-kicker">Ճաշացանկ</p>
                <h2 id="em-title">{cart.restaurant_name}</h2>
              </div>
              <button className="link-btn" id="clear-cart" type="button" onClick={() => { if (window.confirm('Մաքրե՞լ ամբողջ զամբյուղը')) clear() }}>
                Մաքրել
              </button>
            </div>
            <div id="cart-sections">
              {CATEGORY_ORDER.map((cat) => {
                const lines = cart.items.filter((i) => i.category === cat)
                if (lines.length === 0) return null
                return (
                  <div key={cat} className="em-course">
                    <h3>{CATEGORY_NAMES[cat]}</h3>
                    <ul className="em-list">
                      {lines.map((line) => (
                        <li key={line.id} className="em-line">
                          <span className="dish-emoji small" aria-hidden="true">{line.emoji}</span>
                          <div className="em-name">
                            <strong>{line.name}</strong>
                            <span>{money(line.price)} / հատ</span>
                          </div>
                          <Stepper itemId={line.id} qty={line.qty} />
                          <span className="em-price">{money(line.price * line.qty)}</span>
                          <button className="remove-btn" type="button" aria-label={'Հեռացնել՝ ' + line.name} onClick={() => setQty(line.id, 0)}>✕</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
            <Link className="add-more" id="add-more" to={'/restaurant?id=' + cart.restaurant_id}>+ Ավելացնել ուտեստներ</Link>
          </section>

          <aside className="checkout card">
            <h2>Ամրագրել այս երեկոն</h2>
            <form className="book-form" id="checkout-form" noValidate onSubmit={onSubmit}>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="c-date">Օր</label>
                  <input id="c-date" name="date" type="date" min={limits.min} max={limits.max} value={date}
                    onChange={(e) => { setDate(e.target.value); clearError('date') }} required />
                  <p className="field-error" id="date-error">{errors.date}</p>
                </div>
                <div className="field">
                  <label htmlFor="c-guests">Հյուրերի քանակ</label>
                  <input id="c-guests" name="guests" type="text" inputMode="numeric" maxLength={2} autoComplete="off" value={guests}
                    onChange={(e) => { setGuests(digitsOnly(e.target.value)); clearError('guests') }} required />
                  <p className="field-error" id="guests-error">{errors.guests}</p>
                </div>
              </div>
              <div className="field">
                <span className="field-label" id="c-time-label">Ժամ</span>
                <TimeGrid id="c-time" labelledBy="c-time-label" date={date} busy={[]} value={chosenTime}
                  onChange={(v) => { setTime(v); clearError('time') }} />
                <p className="field-error" id="time-error">{errors.time}</p>
              </div>
              <div className="field">
                <label htmlFor="c-note">Նշում (ըստ ցանկության)</label>
                <textarea id="c-note" name="note" rows={2} maxLength={300} value={note}
                  onChange={(e) => { setNote(e.target.value); clearError('note') }}
                  placeholder="Օրինակ՝ ծննդյան տարեդարձ, առանց ընկույզի" />
                <p className="field-error" id="note-error">{errors.note}</p>
              </div>

              <dl className="summary">
                <div><dt>Ուտեստներ</dt><dd id="sum-count">{count(cart)}</dd></div>
                <div><dt>Մեկ հյուրին մոտավորապես</dt><dd id="sum-per">{money(perGuest)}</dd></div>
                <div className="sum-total"><dt>Ընդամենը</dt><dd id="sum-total">{money(sum)}</dd></div>
              </dl>

              <div className="cashback-promo" id="cashback-promo" hidden={!cardEnabled}>
                <span className="cb-icon" aria-hidden="true">💳</span>
                <div>
                  <strong>Վճարեք քարտով՝ ստացեք 5% հետվճար</strong>
                  <span>Այս պատվերի համար՝ <b id="promo-amount">{money(cashbackFor(sum))}</b> վերադարձ</span>
                </div>
              </div>

              <p className="field-error" id="form-error" role="alert">{errors.form}</p>
              <button className="btn btn-primary btn-pay" type="submit" id="checkout-btn">
                <span aria-hidden="true">💳</span> <span id="checkout-label">{loggedIn ? 'Վճարել' : 'Մուտք գործել և վճարել'}</span>
              </button>
              <p className="hint" id="login-hint" hidden={loggedIn}>
                Վճարելու համար անհրաժեշտ է <Link to={LOGIN_URL}>մուտք գործել</Link>։ Զամբյուղը կպահպանվի։
              </p>
            </form>
          </aside>
        </div>
      </main>

      <SiteFooter />

      <Dialog open={Boolean(order)} onClose={() => setOrder(null)} className="tb-dialog pay-dialog" labelledBy="pay-title" closeOnBackdrop>
        {order && (
          <PayForm
            order={order}
            cardEnabled={cardEnabled}
            onClose={() => setOrder(null)}
            onOrderErrors={onOrderErrors}
            onLoginNeeded={() => navigate(LOGIN_URL)}
          />
        )}
      </Dialog>
    </div>
  )
}

function Intro() {
  return (
    <div className="page-intro">
      <span className="eyebrow">🛒 Զամբյուղ</span>
      <h1>Երեկոյի ճաշացանկ</h1>
      <p id="cart-sub">Ստուգեք ընտրած ուտեստները, ընտրեք օրը և ժամը, և ռեստորանը կպատրաստի ամեն ինչ ձեր գալուն։</p>
    </div>
  )
}

// Քարտի համարը ցույց ենք տալիս 4-ական խմբերով
function formatCard(digits) {
  return digits.replace(/(.{4})(?=.)/g, '$1 ')
}

// Վճարման պատուհանի պարունակությունը։ Պատուհանը փակելիս այն ջնջվում է,
// այնպես որ քարտի համարը էջում չի մնում
function PayForm({ order, cardEnabled, onClose, onOrderErrors, onLoginNeeded }) {
  const cart = useCart()
  const cardRef = useRef(null)
  const [method, setMethod] = useState('')
  const [card, setCard] = useState('')
  const [errors, setErrors] = useState({})
  const [paying, setPaying] = useState(false)
  const [done, setDone] = useState(null)

  // Գումարը ֆիքսում ենք պատուհանը բացելիս, որ հաջող վճարումից հետո (զամբյուղը դատարկ է) չփոխվի
  const [amount] = useState(() => total(cart))
  const [restaurantName] = useState(cart.restaurant_name)
  const cashback = cashbackFor(amount)

  const digits = cardDigits(card).slice(0, 16)
  // Առաջին 12 թվանշանը քարտի նկարում փակ է, որ կողքից նայողը չտեսնի
  const masked = digits.replace(/\d/g, (d, i) => (i < 12 ? '•' : d)).padEnd(16, '•')
  const brand = digits.length >= 1 ? cardBrand(digits) : 'Tablebook'

  function chooseMethod(value) {
    setMethod(value)
    setErrors({})
    if (value === 'card') requestAnimationFrame(() => cardRef.current && cardRef.current.focus())
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (paying) return
    const check = validatePayment({ method, card_number: card })
    if (hasErrors(check.errors)) return setErrors(check.errors)
    setErrors({})

    const sent = cart
    setPaying(true)
    try {
      const res = await sendJSON('POST', '/api/evening-menus', {
        ...order,
        restaurant_id: sent.restaurant_id,
        items: sent.items.map((i) => ({ id: i.id, qty: i.qty })),
        payment: { method: check.data.method, card_number: check.data.card_number },
      })
      if (res.ok) {
        clear()
        setCard('')
        setDone(res.data.menu || {})
        return
      }
      if (res.status === 401) return onLoginNeeded()
      const list = res.data.errors || { form: MESSAGES.serverError }
      if (list.date || list.time || list.guests || list.note) return onOrderErrors(list)
      setErrors(list)
    } catch {
      setErrors({ form: MESSAGES.serverDown })
    } finally {
      setPaying(false)
    }
  }

  if (done) {
    const p = done.payment || {}
    const isCard = p.method === 'card'
    return (
      <div className="pay-form">
        <div className="pay-step pay-success" id="pay-step-done">
          <div className="success-check" aria-hidden="true">
            <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="none" /><path d="M15 27l7 7 15-15" fill="none" /></svg>
          </div>
          <h2 id="pay-title">{isCard ? 'Վճարումը հաջողվեց' : 'Պատվերը ուղարկվեց'}</h2>
          <p id="done-text">
            {isCard
              ? money(amount) + ' վճարվեց ' + (p.card_brand || 'քարտով') + ' •••• ' + p.card_last4 + ' քարտով։ Ռեստորանը շուտով կհաստատի պատվերը։'
              : 'Վճարումը՝ կանխիկ, ռեստորանում։ Ռեստորանը շուտով կհաստատի պատվերը։'}
          </p>
          {isCard && (
            <div className="done-cashback" id="done-cashback">
              <span>🎁 Ձեր հետվճարը</span>
              <strong id="done-cashback-amount">+{money(p.cashback || 0)}</strong>
            </div>
          )}
          <Link className="btn btn-primary" to="/my-menus?created=1">Դիտել իմ պատվերները</Link>
        </div>
      </div>
    )
  }

  let payLabel = 'Ընտրեք վճարման եղանակը'
  if (paying) payLabel = method === 'card' ? 'Վճարումը մշակվում է…' : 'Ուղարկվում է…'
  else if (method === 'card') payLabel = '🔒 Վճարել ' + money(amount)
  else if (method === 'cash') payLabel = '✓ Հաստատել պատվերը'

  return (
    <form className="pay-form" id="pay-form" noValidate onSubmit={onSubmit}>
      <div className="pay-step" id="pay-step-form">
        <div className="pay-head">
          <div>
            <p className="em-kicker">Վճարում</p>
            <h2 id="pay-title">Ինչպե՞ս կվճարեք</h2>
          </div>
          <button className="pay-close" type="button" aria-label="Փակել" onClick={onClose}>✕</button>
        </div>

        <div className="pay-amount">
          <span>Վճարման ենթակա գումար</span>
          <strong id="pay-total">{money(amount)}</strong>
          <small id="pay-details">{restaurantName} · {formatDate(order.date)}, {order.time} · {order.guests} հյուր</small>
        </div>

        <fieldset className="pay-methods">
          <legend className="sr-only">Վճարման եղանակ</legend>
          <label className={'pay-method' + (method === 'card' ? ' selected' : '') + (cardEnabled ? '' : ' disabled')} id="method-card">
            <input type="radio" name="method" value="card" disabled={!cardEnabled} checked={method === 'card'} onChange={() => chooseMethod('card')} />
            <span className="pm-icon" aria-hidden="true">💳</span>
            <span className="pm-text">
              <strong>Քարտով</strong>
              <span>{cardEnabled ? 'Visa, Mastercard, ArCa' : 'Ժամանակավորապես հասանելի չէ'}</span>
            </span>
            <span className="pm-badge">+5% հետվճար</span>
          </label>
          <label className={'pay-method' + (method === 'cash' ? ' selected' : '')} id="method-cash">
            <input type="radio" name="method" value="cash" checked={method === 'cash'} onChange={() => chooseMethod('cash')} />
            <span className="pm-icon" aria-hidden="true">💵</span>
            <span className="pm-text">
              <strong>Կանխիկ</strong>
              <span>Վճարում ռեստորանում՝ տեղում</span>
            </span>
          </label>
        </fieldset>
        <p className="field-error" id="payment-error" role="alert">{errors.payment}</p>

        {/* Քարտի տվյալներ */}
        {method === 'card' && (
          <div className="card-panel" id="card-panel">
            <div className="bank-card" id="bank-card" data-brand={brand.toLowerCase()} aria-hidden="true">
              <div className="bc-top">
                <span className="bc-chip" />
                <span className="bc-brand" id="bc-brand">{brand === 'Քարտ' ? 'Tablebook' : brand}</span>
              </div>
              <div className="bc-number" id="bc-number">{formatCard(masked)}</div>
              <div className="bc-bottom">
                <span>Tablebook Pay</span>
                <span className="bc-cashback">+5% հետվճար</span>
              </div>
            </div>
            <div className="field">
              <label htmlFor="card-number">Քարտի համար (16 թվանշան)</label>
              <input
                ref={cardRef}
                id="card-number"
                name="card_number"
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                maxLength={19}
                placeholder="0000 0000 0000 0000"
                spellCheck="false"
                value={card}
                aria-invalid={errors.card_number ? 'true' : 'false'}
                onChange={(e) => {
                  setCard(formatCard(cardDigits(e.target.value).slice(0, 16)))
                  setErrors((old) => withoutKey(old, 'card_number'))
                }}
              />
              <p className="field-error" id="card_number-error">{errors.card_number}</p>
            </div>
            <div className="cashback-line">
              <span>🎁 Հետվճար ձեր հաշվին</span>
              <strong id="pay-cashback">+{money(cashback)}</strong>
            </div>
            <p className="secure-note">🔒 Քարտի ամբողջական համարը չի պահվում։ Ռեստորանը տեսնում է միայն վերջին 4 թվանշանը։</p>
          </div>
        )}

        {method === 'cash' && (
          <div className="cash-panel" id="cash-panel">
            <p>💵 Վճարումը կկատարեք ռեստորանում՝ ճաշից հետո։ Ռեստորանը կստանա պատվերը և կհաստատի այն։</p>
            <p className="muted small">Քարտով վճարելիս կստանայիք <b id="cash-missed">{money(cashback)}</b> հետվճար։</p>
          </div>
        )}

        <p className="field-error" id="pay-form-error" role="alert">{errors.form}</p>
        <button className={'btn btn-primary btn-pay' + (paying ? ' loading' : '')} type="submit" id="pay-btn" disabled={!method || paying}>
          {payLabel}
        </button>
      </div>
    </form>
  )
}
