import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import usePage from '../lib/usePage.js'
import { getJSON } from '../lib/api.js'
import { money } from '../lib/format.js'
import { REGIONS, genitive, regionById, regionImage, regionTitle } from '@shared/regions.mjs'

function placeWord(n) {
  return n + ' վայր'
}

export default function Restaurants() {
  usePage('page-restaurants', 'Ռեստորաններ · Tablebook')
  const [params, setParams] = useSearchParams()
  const [all, setAll] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [cuisine, setCuisine] = useState('')
  const heroRef = useRef(null)
  const scrollToHero = useRef(false)

  // Ընտրված մարզն ու քաղաքը պահվում են հասցեում (/restaurants?region=shirak&city=Գյումրի),
  // որ էջը թարմացնելիս կամ հետ գալիս չկորեն
  const regionObj = regionById(params.get('region'))
  const region = regionObj ? regionObj.id : ''
  const cityParam = params.get('city') || ''
  const city = regionObj && regionObj.cities.includes(cityParam) ? cityParam : ''

  function choose(nextRegion, nextCity) {
    const p = new URLSearchParams()
    if (nextRegion) p.set('region', nextRegion)
    if (nextCity) p.set('city', nextCity)
    setParams(p, { replace: true })
  }

  useEffect(() => {
    getJSON('/api/restaurants')
      .then((res) => {
        if (!res.ok) throw new Error()
        setAll(res.data.restaurants)
      })
      .catch(() => {
        setAll([])
        setError('Չհաջողվեց բեռնել ռեստորանները։ Թարմացրեք էջը։')
      })
  }, [])

  // Մարզը սեղմելուց հետո սահում ենք դեպի նրա պաստառը
  useEffect(() => {
    if (scrollToHero.current && region && heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    scrollToHero.current = false
  }, [region])

  const list = all || []
  const inPlace = list.filter((r) => (!region || r.region === region) && (!city || r.city === city))
  const cuisines = [''].concat(Array.from(new Set(inPlace.map((r) => r.cuisine))))
  // Եթե ընտրված խոհանոցը այս վայրում չկա, ցույց ենք տալիս բոլորը
  const activeCuisine = cuisines.includes(cuisine) ? cuisine : ''

  const term = search.trim().toLowerCase()
  const shown = inPlace.filter((r) => {
    const text = (r.name + ' ' + r.cuisine + ' ' + r.description + ' ' + r.address + ' ' + r.city + ' ' + r.region_name).toLowerCase()
    return (!activeCuisine || r.cuisine === activeCuisine) && (!term || text.includes(term))
  })

  const title = city
    ? genitive(city) + ' ռեստորանները'
    : regionObj ? genitive(regionTitle(regionObj)) + ' ռեստորանները' : 'Բոլոր ռեստորանները'

  return (
    <div className="container">
      <Header current="restaurants" />

      <main className="page-main">
        <div className="page-intro">
          <span className="eyebrow">🗺️ Ամբողջ Հայաստանով</span>
          <h1>Ռեստորաններ և սրճարաններ</h1>
          <p>Ընտրեք մարզը, ապա քաղաքը, բացեք ռեստորանը, ծանոթացեք մենյուին և ամրագրեք սեղան։</p>
        </div>

        <section className="regions" aria-labelledby="regions-title">
          <div className="section-head">
            <h2 id="regions-title">Ընտրեք մարզը</h2>
            <button className="see-all link-btn" type="button" id="all-regions" hidden={!region} onClick={() => choose('', '')}>
              Ամբողջ Հայաստանը →
            </button>
          </div>
          <div className="region-grid" id="region-grid" role="group" aria-label="Մարզեր">
            {all && REGIONS.map((r) => (
              <button
                key={r.id}
                className="region-card"
                type="button"
                aria-pressed={String(r.id === region)}
                style={{ '--art': "url('/img/" + regionImage(r.id) + "')" }}
                onClick={() => {
                  scrollToHero.current = r.id !== region
                  choose(r.id === region ? '' : r.id, '')
                }}
              >
                <span className="region-card-text">
                  <strong>{r.name}</strong>
                  <span>📍 {r.center} · {placeWord(list.filter((x) => x.region === r.id).length)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section
          ref={heroRef}
          className="region-hero"
          id="region-hero"
          hidden={!regionObj}
          aria-live="polite"
          style={regionObj ? { '--art': "url('/img/" + regionImage(regionObj.id) + "')" } : undefined}
        >
          {regionObj && (
            <div className="region-hero-text">
              <span className="eyebrow" id="rh-kicker">
                {regionObj.id === 'yerevan' ? '🏙️ Մայրաքաղաք' : '🗺️ ' + regionTitle(regionObj) + ' · կենտրոն՝ ' + regionObj.center}
              </span>
              <h2 id="rh-name">{regionObj.name}</h2>
              <p id="rh-tagline">{regionObj.tagline}</p>
              <div className="chips city-chips" id="city-chips" role="group" aria-label="Քաղաքներ" hidden={regionObj.cities.length < 2}>
                {[''].concat(regionObj.cities).map((name) => {
                  const n = list.filter((x) => x.region === regionObj.id && (!name || x.city === name)).length
                  return (
                    <button
                      key={name || 'all'}
                      className="chip"
                      type="button"
                      disabled={n === 0}
                      aria-pressed={String(name === city)}
                      onClick={() => choose(region, name)}
                    >
                      {(name || 'Բոլոր քաղաքները') + ' · ' + n}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        <div className="list-head" id="list-head">
          <h2 id="list-title">{title}</h2>
          <span className="muted" id="list-count">{all ? placeWord(shown.length) : ''}</span>
        </div>

        <div className="toolbar">
          <label className="search">
            <span className="visually-hidden">Որոնում</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input id="search" type="search" placeholder="Որոնել ռեստորան կամ խոհանոց" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <div className="chips" id="cuisine-chips" role="group" aria-label="Խոհանոց">
            {all && cuisines.map((name) => (
              <button key={name || 'all'} className="chip" type="button" aria-pressed={String(name === activeCuisine)} onClick={() => setCuisine(name)}>
                {name || 'Բոլորը'}
              </button>
            ))}
          </div>
        </div>

        <p className="field-error" id="form-error" role="alert">{error}</p>
        <div className="restaurant-grid" id="restaurant-grid" aria-live="polite">
          {all === null
            ? <><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></>
            : shown.map((r) => <RestaurantCard key={r.id} r={r} />)}
        </div>
        <p className="empty-note" id="no-results" hidden={all === null || shown.length > 0}>Ոչինչ չի գտնվել։ Փորձեք այլ բառ։</p>
      </main>

      <SiteFooter />
    </div>
  )
}

function RestaurantCard({ r }) {
  return (
    <article className="restaurant-card">
      <Link className="rc-link" to={'/restaurant?id=' + r.id}>
        <div className="rc-cover" style={{ backgroundImage: "url('/img/" + r.image + "')" }}>
          <span className="rc-rating">⭐ {r.rating.toFixed(1)}</span>
          {r.city && (
            <span className="rc-place">📍 {r.city + (r.region_name && r.region_name !== r.city ? ' · ' + r.region_name : '')}</span>
          )}
        </div>
        <div className="rc-body">
          <span className="rc-cuisine">{r.cuisine}</span>
          <h2 className="rc-name">{r.name}</h2>
          <p className="rc-desc">{r.description}</p>
          <div className="rc-meta">
            <span>🕒 {r.hours}</span>
            <span>{r.item_count} ուտեստ{r.min_price !== null ? ' · ' + money(r.min_price) + '-ից' : ''}</span>
          </div>
        </div>
      </Link>
      <div className="rc-actions">
        <Link className="btn-pill ghost small" to={'/restaurant?id=' + r.id}>🍽️ Մենյու</Link>
        <Link className="btn-pill primary small" to={'/book?restaurant=' + r.id} aria-label={'Ամրագրել սեղան՝ ' + r.name}>🪑 Ամրագրել</Link>
      </div>
    </article>
  )
}
