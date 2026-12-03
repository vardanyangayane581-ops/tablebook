import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import Stepper from '../components/Stepper.jsx'
import usePage from '../lib/usePage.js'
import { getJSON } from '../lib/api.js'
import { CATEGORY_NAMES, CATEGORY_ORDER, money } from '../lib/format.js'
import { add, qtyOf, total, useCart } from '../lib/cart.js'
import { toast } from '../lib/toast.js'
import { regionById, regionTitle } from '@shared/regions.mjs'

// Մեկ ռեստորանի մենյու (/restaurant?id=N)։ Այլ ռեստորան բացելիս էջը սկսվում է նորից
export default function Restaurant() {
  const [params] = useSearchParams()
  const id = Number(params.get('id'))
  return <RestaurantPage key={id} id={id} />
}

function RestaurantPage({ id }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const cart = useCart()
  const restaurant = data && data.restaurant
  usePage('page-restaurant', restaurant ? restaurant.name + ' · Tablebook' : 'Մենյու · Tablebook')

  useEffect(() => {
    getJSON('/api/restaurants/' + id)
      .then((res) => {
        if (!res.ok) {
          setError((res.data.errors && res.data.errors.form) || 'Ռեստորանը չի գտնվել')
          return
        }
        setData(res.data)
      })
      .catch(() => setError('Չհաջողվեց բեռնել մենյուն։ Թարմացրեք էջը։'))
  }, [id])

  const region = restaurant ? regionById(restaurant.region) : null
  const mine = restaurant && cart.restaurant_id === restaurant.id
  const lines = mine ? cart.items : []

  return (
    <div className="container">
      <Header current="restaurants" />

      <main className="page-main">
        {restaurant && restaurant.region ? (
          <Link className="back-link" id="back-link" to={'/restaurants?region=' + encodeURIComponent(restaurant.region)}>
            ← {(restaurant.region_name || 'Բոլոր') + ' · բոլոր ռեստորանները'}
          </Link>
        ) : (
          <Link className="back-link" id="back-link" to="/restaurants">← Բոլոր ռեստորանները</Link>
        )}
        <p className="field-error" id="form-error" role="alert">{error}</p>

        {restaurant && (
          <>
            <section className="restaurant-hero" id="restaurant-hero" style={{ '--cover': "url('/img/" + restaurant.image + "')" }}>
              <div className="restaurant-hero-text">
                <span className="eyebrow" id="r-cuisine">{restaurant.cuisine}</span>
                <h1 id="r-name">{restaurant.name}</h1>
                <p id="r-description">{restaurant.description}</p>
                <ul className="r-facts">
                  <li><span aria-hidden="true">⭐</span> <span id="r-rating">{restaurant.rating.toFixed(1)}</span></li>
                  <li><span aria-hidden="true">🕒</span> <span id="r-hours">{restaurant.hours}</span></li>
                  <li><span aria-hidden="true">📍</span> <span id="r-address">{restaurant.address}</span></li>
                  <li><span aria-hidden="true">📞</span> <span id="r-phone">{restaurant.phone}</span></li>
                  <li>
                    <span aria-hidden="true">🗺️</span>{' '}
                    <span id="r-region">
                      {region && region.id !== 'yerevan' ? restaurant.city + ', ' + regionTitle(region) : restaurant.city || 'Երևան'}
                    </span>
                  </li>
                </ul>
                <div className="hero-actions">
                  <Link className="btn-pill primary" id="r-book" to={'/book?restaurant=' + restaurant.id}>🪑 Ամրագրել սեղան</Link>
                  <a className="btn-pill ghost light" href="#menu-layout">🍽️ Դիտել մենյուն</a>
                </div>
              </div>
            </section>

            <div className="menu-layout" id="menu-layout">
              <Menu restaurant={restaurant} items={data.items} cart={cart} />

              <aside className="mini-cart" id="mini-cart" aria-label="Իմ ընտրությունը">
                <h2>Իմ ընտրությունը</h2>
                <p className="mini-cart-empty" id="mini-empty" hidden={lines.length > 0}>Ավելացրեք ուտեստներ՝ «+» կոճակով։</p>
                <ul className="mini-list" id="mini-list">
                  {lines.map((line) => (
                    <li key={line.id}>
                      <span>{line.qty} × {line.name}</span>
                      <strong>{money(line.price * line.qty)}</strong>
                    </li>
                  ))}
                </ul>
                <div className="mini-total" id="mini-total-row" hidden={lines.length === 0}>
                  <span>Ընդամենը</span>
                  <strong id="mini-total">{money(mine ? total(cart) : 0)}</strong>
                </div>
                <Link className="btn-pill primary block" id="to-cart" to="/cart" hidden={lines.length === 0}>Կազմել ճաշացանկը →</Link>
                <p className="mini-other" id="mini-other" hidden={mine || cart.items.length === 0}>
                  Զամբյուղում կան «{cart.restaurant_name}»-ի ուտեստներ։ Այստեղից ավելացնելիս զամբյուղը կմաքրվի։
                </p>
              </aside>
            </div>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}

function Menu({ restaurant, items, cart }) {
  const categories = CATEGORY_ORDER.filter((cat) => items.some((i) => i.category === cat))
  const mine = cart.restaurant_id === restaurant.id

  return (
    <div>
      <nav className="menu-tabs" id="menu-tabs" aria-label="Մենյուի բաժիններ">
        {categories.map((cat) => (
          <a key={cat} className="menu-tab" href={'#cat-' + cat}>{CATEGORY_NAMES[cat]}</a>
        ))}
      </nav>
      <div id="menu-sections">
        {categories.map((cat) => (
          <section key={cat} className="menu-section" id={'cat-' + cat}>
            <h2>{CATEGORY_NAMES[cat]}</h2>
            <ul className="dish-list">
              {items.filter((i) => i.category === cat).map((item) => {
                const qty = mine ? qtyOf(item.id, cart) : 0
                return (
                  <li key={item.id} className={'dish' + (qty > 0 ? ' in-cart' : '')}>
                    <span className="dish-emoji" aria-hidden="true">{item.emoji}</span>
                    <div className="dish-text">
                      <h3>{item.name}</h3>
                      <p>{item.description}</p>
                    </div>
                    <div className="dish-side">
                      <span className="dish-price">{money(item.price)}</span>
                      {qty > 0 ? (
                        <Stepper itemId={item.id} qty={qty} />
                      ) : (
                        <button
                          className="add-btn"
                          type="button"
                          aria-label={'Ավելացնել զամբյուղ՝ ' + item.name}
                          onClick={() => {
                            if (add(restaurant, item)) toast('«' + item.name + '»-ը ավելացվեց զամբյուղ')
                          }}
                        >
                          + Ավելացնել
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
