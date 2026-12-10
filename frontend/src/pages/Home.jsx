import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import WeatherBadge from '../components/WeatherBadge.jsx'
import usePage from '../lib/usePage.js'
import useSite from '../lib/useSite.js'
import { getJSON } from '../lib/api.js'
import { REGIONS, regionImage } from '@shared/regions.mjs'

// Նախագծի հնարավորությունների ցուցակը՝ անուն, նկարագրություն և պատրաստ է թե ոչ
const FEATURES = [
  { name: 'Սեղանի ամրագրում', description: 'Հյուրը ընտրում է օրը, ժամը և հյուրերի քանակը', ready: true },
  { name: 'Մուգ և բաց թեմա', description: 'Էջի թեման փոխվում է մեկ կոճակով', ready: true },
  { name: 'Ռեստորանների ցանկ և մենյու', description: 'Հյուրը ծանոթանում է ռեստորաններին և նրանց մենյուին', ready: true },
  { name: 'Զամբյուղ և երեկոյի ճաշացանկ', description: 'Ուտեստները ավելացվում են զամբյուղ և պատվիրվում մեկ քայլով', ready: true },
  { name: 'Ադմին վահանակ', description: 'Աշխատողը ավելացնում է ռեստորաններ, մենյու և հաստատում պատվերները', ready: true },
  { name: 'React ինտերֆեյս', description: 'Կայքի բոլոր էջերը աշխատում են React-ով', ready: true },
  { name: 'Հաղորդագրություն հյուրին', description: 'Հյուրը ստանում է SMS կամ email հաստատում', ready: false },
  { name: 'Սեղանների քարտեզ', description: 'Սրճարանի սրահի սխեման՝ ազատ և զբաղված սեղաններով', ready: false },
  { name: 'Վիճակագրություն տիրոջ համար', description: 'Ամրագրումների քանակը ըստ օրերի և ժամերի', ready: false },
]

export default function Home() {
  usePage('page-home', 'Tablebook')
  const site = useSite() || {}
  const [restaurants, setRestaurants] = useState([])
  const [progress, setProgress] = useState(0)
  const ready = FEATURES.filter((f) => f.ready).length

  useEffect(() => {
    getJSON('/api/restaurants')
      .then((res) => setRestaurants(res.data.restaurants || []))
      .catch(() => {})
  }, [])

  // Առաջընթացի գիծը լցվում է էջը բացվելուց հետո (CSS անիմացիա)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setProgress((ready / FEATURES.length) * 100))
    return () => cancelAnimationFrame(frame)
  }, [ready])

  return (
    <div className="container">
      <Header />

      <div className="hero">
        <div>
          <span className="eyebrow" id="hero-eyebrow">{site.hero_eyebrow || '🍷 Սեղան, ճաշացանկ և լավ երեկո'}</span>
          <h1 id="hero-title">
            {site.hero_title || <>Ամրագրեք սեղան և կազմեք ձեր <span className="hl">երեկոյի ճաշացանկը</span></>}
          </h1>
          <p id="hero-text">
            {site.hero_text || 'Ընտրեք ռեստորանը, ծանոթացեք մենյուին, ավելացրեք սիրելի ուտեստները զամբյուղ և ամրագրեք մեկ քայլով։'}
          </p>
          <WeatherBadge />
          <div className="hero-actions">
            <Link className="btn-pill primary" to="/restaurants">Դիտել ռեստորանները</Link>
            <Link className="btn-pill ghost" to="/book">Ամրագրել սեղան</Link>
          </div>
        </div>
        <HeroArt />
      </div>

      <p className="announcement" id="announcement" hidden={!site.announcement}>{site.announcement || ''}</p>

      {/* Մարզեր՝ նկարազարդումներով (յուրաքանչյուրը բացում է մարզի ռեստորանները) */}
      <section aria-labelledby="regions-home-title">
        <div className="section-head">
          <h2 id="regions-home-title">Ճամփորդեք Հայաստանով</h2>
          <Link className="see-all" to="/restaurants">Բոլոր մարզերը →</Link>
        </div>
        <p className="section-lead">Սևանի ափից մինչև Դիլիջանի անտառներ. ընտրեք մարզը և ամրագրեք սեղան ձեր հաջորդ ուղևորության համար։</p>
        <div className="region-grid" id="home-regions">
          {restaurants.length > 0 && REGIONS.map((region) => {
            const n = restaurants.filter((r) => r.region === region.id).length
            return (
              <Link
                key={region.id}
                className="region-card"
                to={'/restaurants?region=' + region.id}
                style={{ '--art': "url('/img/" + regionImage(region.id) + "')" }}
              >
                <span className="region-card-text">
                  <strong>{region.name}</strong>
                  <span>📍 {region.center} · {n} վայր</span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Լավագույն ռեստորանները (բեռնվում են սերվերից) */}
      <section aria-labelledby="featured-title">
        <div className="section-head">
          <h2 id="featured-title">Լավագույն ռեստորանները</h2>
          <Link className="see-all" to="/restaurants">Բոլորը →</Link>
        </div>
        <div className="restaurant-grid" id="featured">
          {restaurants.slice(0, 3).map((r) => (
            <Link key={r.id} className="restaurant-card" to={'/restaurant?id=' + r.id}>
              <div className="rc-cover" style={{ backgroundImage: "url('/img/" + r.image + "')" }}>
                <span className="rc-rating">⭐ {r.rating.toFixed(1)}</span>
              </div>
              <div className="rc-body">
                <span className="rc-cuisine">{r.cuisine}</span>
                <h3 className="rc-name">{r.name}</h3>
                <p className="rc-desc">{r.description}</p>
                <span className="rc-cta">Դիտել մենյուն →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Moments />
      <Audience />
      <HowItWorks />

      <section>
        <h2>Իմ նախագծի հնարավորությունները</h2>
        <div className="progress-wrap">
          <p className="ready-count" id="ready-count">Պատրաստ է {ready} հնարավորություն {FEATURES.length}-ից</p>
          <div className="progress" aria-hidden="true"><span id="progress-bar" style={{ width: progress + '%' }} /></div>
          <ul className="features" id="features-list">
            {FEATURES.map((f) => (
              <li key={f.name}>
                {/* Պատրաստի առջև՝ նշիչ, մնացածի առջև՝ կետագծով շրջան */}
                <span className={f.ready ? 'mark done' : 'mark'}>
                  {f.ready && (
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M3 8.5l3 3 7-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <div>
                  <span className="feature-title">
                    {f.name}
                    <span className={f.ready ? 'status done' : 'status'}>{f.ready ? 'Պատրաստ է' : 'Ընթացքում'}</span>
                  </span>
                  <span className="feature-desc">{f.description}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer>
        {/* Սուրճի հատիկներ՝ որպես զարդ */}
        <svg className="beans" viewBox="0 0 60 20" aria-hidden="true">
          <g className="f-wood">
            <ellipse cx="10" cy="10" rx="7" ry="5" transform="rotate(-25 10 10)" />
            <ellipse cx="30" cy="10" rx="7" ry="5" />
            <ellipse cx="50" cy="10" rx="7" ry="5" transform="rotate(25 50 10)" />
          </g>
        </svg>
        <span id="contacts">{site.contact_phone ? '📞 ' + site.contact_phone + ' · ✉️ ' + site.contact_email : ''}</span>
        © 2026 Tablebook։ Բոլոր տվյալները օրինակային են։
        <Link className="staff-link" to="/contact">Կապվեք մեզ հետ</Link>
        <Link className="staff-link" to="/admin-login">Աշխատողի մուտք</Link>
      </footer>
    </div>
  )
}

// Գլխավոր նկար՝ սրճարանի սեղան ամրագրված նշանով
function HeroArt() {
  return (
    <svg className="hero-art" viewBox="20 20 420 310" role="img" aria-label="Սրճարանի սեղան երկու բաժակ սուրճով և «Ամրագրված» նշանով">
      <circle cx="225" cy="180" r="150" className="f-accent-soft" />

      {/* Կախովի լամպ */}
      <line x1="225" y1="0" x2="225" y2="58" className="s-muted" strokeWidth="2" />
      <path d="M193 92 Q193 58 225 58 Q257 58 257 92 Z" className="f-warm" />
      <ellipse cx="225" cy="93" rx="12" ry="4" className="f-warm-soft" />

      {/* Բույս */}
      <g>
        <ellipse cx="70" cy="196" rx="12" ry="30" transform="rotate(-25 70 196)" className="f-accent" />
        <ellipse cx="95" cy="190" rx="11" ry="32" transform="rotate(18 95 190)" className="f-accent" />
        <ellipse cx="82" cy="182" rx="10" ry="34" className="f-accent" opacity="0.75" />
        <path d="M58 228h48l-6 70h-36z" className="f-wood" />
        <rect x="54" y="224" width="56" height="10" rx="3" className="f-wood-dark" />
      </g>

      {/* Աթոռներ */}
      <rect x="128" y="150" width="12" height="148" rx="6" className="f-wood-dark" />
      <rect x="128" y="236" width="56" height="10" rx="5" className="f-wood-dark" />
      <rect x="310" y="150" width="12" height="148" rx="6" className="f-wood-dark" />
      <rect x="266" y="236" width="56" height="10" rx="5" className="f-wood-dark" />

      {/* Սեղան */}
      <ellipse cx="225" cy="306" rx="70" ry="9" className="f-ink" opacity="0.12" />
      <rect x="218" y="214" width="14" height="86" className="f-wood-dark" />
      <ellipse cx="225" cy="300" rx="38" ry="7" className="f-wood-dark" />
      <ellipse cx="225" cy="214" rx="112" ry="20" className="f-wood" />
      <ellipse cx="225" cy="209" rx="112" ry="20" className="f-warm-soft" />

      {/* Բաժակներ */}
      <g>
        <ellipse cx="172" cy="206" rx="22" ry="5" className="f-surface s-line" strokeWidth="2" />
        <path d="M157 180h30v12a15 13 0 0 1-30 0z" className="f-surface s-ink" strokeWidth="2" />
        <path d="M187 184h4a5 5 0 0 1 0 10h-5" fill="none" className="s-ink" strokeWidth="2" />
        <g className="steam" fill="none" strokeWidth="2" strokeLinecap="round">
          <path d="M167 172c-4-6 4-9 0-16" className="s-muted" />
          <path d="M177 172c-4-6 4-9 0-16" className="s-muted" />
        </g>
      </g>
      <g>
        <ellipse cx="282" cy="210" rx="20" ry="5" className="f-surface s-line" strokeWidth="2" />
        <path d="M268 186h28v11a14 12 0 0 1-28 0z" className="f-surface s-ink" strokeWidth="2" />
        <path d="M268 190h-4a5 5 0 0 0 0 10h5" fill="none" className="s-ink" strokeWidth="2" />
      </g>

      {/* «Ամրագրված» նշան */}
      <g>
        <path d="M196 204l6-36h64l6 36z" className="f-surface s-ink" strokeWidth="2" strokeLinejoin="round" />
        <text x="234" y="191" textAnchor="middle" fontSize="9.5" fontWeight="600" className="f-accent" fontFamily="Noto Sans Armenian, Arial, sans-serif">Ամրագրված</text>
      </g>

      {/* Ամրագրման քարտ */}
      <g className="float" transform="translate(284 48)">
        <rect x="0" y="0" width="150" height="70" rx="14" className="f-surface s-line" strokeWidth="2" />
        <circle cx="128" cy="35" r="11" className="f-accent" />
        <path d="M123 35l4 4 7-8" fill="none" className="s-surface" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="14" y="28" fontSize="13" fontWeight="600" className="f-ink" fontFamily="Noto Sans Armenian, Arial, sans-serif">Շաբաթ, 19:30</text>
        <text x="14" y="50" fontSize="12" className="f-muted" fontFamily="Noto Sans Armenian, Arial, sans-serif">4 հյուր, սեղան 7</text>
      </g>
    </svg>
  )
}

// Սրճարանի մթնոլորտ՝ երեք նկար
function Moments() {
  return (
    <section className="moments" aria-labelledby="moments-title">
      <h2 id="moments-title">Սրճարանի մթնոլորտ</h2>
      <p className="section-lead">Ամրագրեք ձեր սիրելի սեղանը և վայելեք պահը։</p>
      <div className="moments-grid">
        <figure>
          {/* Լատտե՝ սրտիկով */}
          <svg viewBox="0 0 240 180" role="img" aria-label="Լատտեի բաժակ սրտիկի նախշով">
            <rect width="240" height="180" className="f-warm-soft" />
            <circle cx="200" cy="30" r="46" className="f-surface" opacity="0.5" />
            <g className="f-wood-dark">
              <ellipse cx="38" cy="146" rx="9" ry="6" transform="rotate(-30 38 146)" />
              <ellipse cx="58" cy="158" rx="9" ry="6" transform="rotate(20 58 158)" />
              <ellipse cx="198" cy="150" rx="9" ry="6" transform="rotate(-10 198 150)" />
            </g>
            <ellipse cx="120" cy="140" rx="72" ry="14" className="f-surface s-line" strokeWidth="2" />
            <path d="M160 86h8a13 13 0 0 1 0 26h-12" fill="none" className="s-ink" strokeWidth="3" />
            <path d="M80 78h80v22a40 36 0 0 1-80 0z" className="f-surface s-ink" strokeWidth="2" />
            <ellipse cx="120" cy="78" rx="40" ry="9" className="f-wood s-ink" strokeWidth="2" />
            <path d="M120 84c-9-5-11-10-6-12 3-1 5 1 6 3 1-2 3-4 6-3 5 2 3 7-6 12z" className="f-warm-soft" />
            <g className="steam" fill="none" strokeWidth="2.5" strokeLinecap="round">
              <path d="M108 64c-5-7 5-11 0-20" className="s-muted" />
              <path d="M124 64c-5-7 5-11 0-20" className="s-muted" />
              <path d="M140 64c-5-7 5-11 0-20" className="s-muted" />
            </g>
          </svg>
          <figcaption><strong>Թարմ սուրճ</strong>Ձեր սիրելի բաժակը արդեն սպասում է։</figcaption>
        </figure>
        <figure>
          {/* Կրուասան ափսեի վրա */}
          <svg viewBox="0 0 240 180" role="img" aria-label="Կրուասան ափսեի վրա և էսպրեսսոյի բաժակ">
            <rect width="240" height="180" className="f-accent-soft" />
            <circle cx="36" cy="28" r="40" className="f-surface" opacity="0.5" />
            <ellipse cx="110" cy="132" rx="82" ry="18" className="f-surface s-line" strokeWidth="2" />
            <ellipse cx="110" cy="130" rx="60" ry="11" className="f-line" opacity="0.6" />
            <g className="f-warm s-wood-dark" strokeWidth="2">
              <ellipse cx="66" cy="118" rx="10" ry="15" transform="rotate(-55 66 118)" />
              <ellipse cx="154" cy="118" rx="10" ry="15" transform="rotate(55 154 118)" />
              <ellipse cx="86" cy="108" rx="15" ry="22" transform="rotate(-28 86 108)" />
              <ellipse cx="134" cy="108" rx="15" ry="22" transform="rotate(28 134 108)" />
              <ellipse cx="110" cy="102" rx="19" ry="27" />
            </g>
            <path d="M102 90q8 6 16 0M100 104q10 6 20 0" fill="none" className="s-wood-dark" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            <g className="f-wood">
              <circle cx="60" cy="140" r="2" />
              <circle cx="160" cy="142" r="2.4" />
              <circle cx="148" cy="134" r="1.6" />
            </g>
            <ellipse cx="204" cy="132" rx="22" ry="5" className="f-surface s-line" strokeWidth="2" />
            <path d="M190 110h28v10a14 12 0 0 1-28 0z" className="f-surface s-ink" strokeWidth="2" />
            <ellipse cx="204" cy="110" rx="14" ry="3.5" className="f-wood-dark" />
          </svg>
          <figcaption><strong>Տաք թխվածք</strong>Առավոտյան կրուասան՝ սուրճի հետ։</figcaption>
        </figure>
        <figure>
          {/* Հարմարավետ անկյուն պատուհանի մոտ */}
          <svg viewBox="0 0 240 180" role="img" aria-label="Սեղան պատուհանի մոտ՝ լամպով և ծաղկամանով">
            <rect width="240" height="180" className="f-surface" />
            <rect y="150" width="240" height="30" className="f-line" />
            <rect x="28" y="22" width="104" height="96" rx="6" className="f-accent-soft s-wood-dark" strokeWidth="5" />
            <circle cx="100" cy="52" r="14" className="f-warm" />
            <path d="M28 96q30-22 52-6t52-10v38H28z" className="f-accent" opacity="0.55" />
            <path d="M80 22v96M28 70h104" className="s-wood-dark" strokeWidth="4" />
            <rect x="22" y="116" width="116" height="8" rx="3" className="f-wood" />
            <line x1="190" y1="0" x2="190" y2="44" className="s-muted" strokeWidth="2" />
            <circle cx="190" cy="70" r="30" className="f-warm-soft" />
            <path d="M168 66q0-22 22-22t22 22z" className="f-warm" />
            <ellipse cx="170" cy="128" rx="48" ry="9" className="f-wood" />
            <rect x="164" y="132" width="12" height="30" className="f-wood-dark" />
            <ellipse cx="170" cy="162" rx="22" ry="4" className="f-wood-dark" />
            <path d="M178 104h14l-2 20h-10z" className="f-surface s-ink" strokeWidth="2" />
            <path d="M185 104c0-10-8-12-10-20M185 104c0-8 6-14 10-18" fill="none" className="s-accent" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="175" cy="83" r="5" className="f-warm" />
            <circle cx="196" cy="85" r="5" className="f-warm" />
            <path d="M148 118h18v6a9 8 0 0 1-18 0z" className="f-surface s-ink" strokeWidth="2" />
          </svg>
          <figcaption><strong>Հարմարավետ անկյուն</strong>Ընտրեք սեղան պատուհանի մոտ։</figcaption>
        </figure>
      </div>
    </section>
  )
}

function Audience() {
  return (
    <section>
      <h2>Ում համար է</h2>
      <div className="audience">
        <article>
          {/* Սրճարանի ցուցափեղկ */}
          <svg viewBox="0 0 88 88" aria-hidden="true">
            <circle cx="44" cy="44" r="44" className="f-warm-soft" />
            <rect x="18" y="36" width="52" height="34" rx="2" className="f-surface s-ink" strokeWidth="2" />
            <path d="M14 26h60l-4 12H18z" className="f-accent" />
            <path d="M24 26l-2 12M34 26v12M44 26v12M54 26v12M64 26l2 12" className="s-surface" strokeWidth="5" />
            <rect x="24" y="44" width="18" height="14" rx="2" className="f-accent-soft s-ink" strokeWidth="1.5" />
            <rect x="48" y="44" width="14" height="26" rx="2" className="f-wood" />
            <circle cx="58" cy="58" r="1.6" className="f-warm" />
          </svg>
          <div>
            <h3>Սրճարանատերեր</h3>
            <p>Սրճարանների և փոքր ռեստորանների տերերի համար</p>
          </div>
        </article>
        <article>
          {/* Հեռախոս օրացույցով */}
          <svg viewBox="0 0 88 88" aria-hidden="true">
            <circle cx="44" cy="44" r="44" className="f-accent-soft" />
            <rect x="28" y="14" width="32" height="60" rx="6" className="f-surface s-ink" strokeWidth="2" />
            <rect x="40" y="18" width="8" height="2.5" rx="1.2" className="f-line" />
            <rect x="33" y="28" width="22" height="20" rx="3" className="f-warm-soft" />
            <rect x="33" y="28" width="22" height="6" rx="3" className="f-warm" />
            <circle cx="39" cy="40" r="1.6" className="f-muted" />
            <circle cx="44" cy="40" r="1.6" className="f-muted" />
            <circle cx="49" cy="40" r="2.4" className="f-accent" />
            <rect x="33" y="54" width="22" height="9" rx="4.5" className="f-accent" />
          </svg>
          <div>
            <h3>Հյուրեր</h3>
            <p>Հյուրերի, ովքեր ուզում են արագ սեղան ամրագրել</p>
          </div>
        </article>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section id="how">
      <h2>Ինչպես է աշխատում</h2>
      <ol className="steps">
        <li>
          <div className="step-icon">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <rect x="6" y="9" width="28" height="25" rx="4" className="f-surface s-ink" strokeWidth="2" />
              <path d="M6 16h28" className="s-ink" strokeWidth="2" />
              <path d="M13 6v6M27 6v6" className="s-ink" strokeWidth="2" strokeLinecap="round" />
              <circle cx="25" cy="25" r="3.5" className="f-warm" />
            </svg>
          </div>
          <div>
            <h3>Ընտրություն</h3>
            <p>Հյուրը ընտրում է օրը, ժամը, հյուրերի քանակը</p>
          </div>
        </li>
        <li>
          <div className="step-icon">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <rect x="8" y="6" width="24" height="30" rx="3" className="f-surface s-ink" strokeWidth="2" />
              <path d="M13 14h14M13 20h10" className="s-muted" strokeWidth="2" strokeLinecap="round" />
              <circle cx="27" cy="28" r="7" className="f-accent" />
              <path d="M24 28l2.2 2.2 4-4.4" fill="none" className="s-surface" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h3>Հաստատում</h3>
            <p>Սրճարանը տեսնում է նոր ամրագրումը և հաստատում է այն</p>
          </div>
        </li>
        <li>
          <div className="step-icon">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M6 10a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H16l-7 6v-6H10a4 4 0 0 1-4-4z" className="f-surface s-ink" strokeWidth="2" strokeLinejoin="round" />
              <path d="M14 17l4 4 8-8" fill="none" className="s-accent" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h3>Հաղորդագրություն</h3>
            <p>Հյուրը ստանում է հաստատման հաղորդագրություն</p>
          </div>
        </li>
      </ol>
    </section>
  )
}
