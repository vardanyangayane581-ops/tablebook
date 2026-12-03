import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ThemeButton from '../../components/ThemeButton.jsx'
import usePage from '../../lib/usePage.js'
import { api, send } from './adminApi.js'
import Overview from './Overview.jsx'
import Orders from './Orders.jsx'
import Tables from './Tables.jsx'
import EventsAdmin from './EventsAdmin.jsx'
import RestaurantsAdmin from './RestaurantsAdmin.jsx'
import Settings from './Settings.jsx'

const TABS = [
  { id: 'overview', label: '📊 Ընդհանուր' },
  { id: 'orders', label: '🧾 Ամրագրումներ' },
  { id: 'tables', label: '🪑 Սեղաններ' },
  { id: 'events', label: '🎵 Միջոցառումներ' },
  { id: 'restaurants', label: '🍽️ Ռեստորաններ' },
  { id: 'settings', label: '✏️ Կայքի տեքստեր' },
]

function savedTab() {
  try {
    const tab = sessionStorage.getItem('admin-tab')
    if (TABS.some((t) => t.id === tab)) return tab
  } catch {
    // sessionStorage անհասանելի է
  }
  return 'overview'
}

// Ադմին վահանակ (/admin)
export default function Admin() {
  usePage('page-admin', 'Ադմին վահանակ · Tablebook')
  const navigate = useNavigate()
  const [admin, setAdmin] = useState(null)
  const [tab, setTab] = useState(savedTab)
  const [counts, setCounts] = useState(null)
  const [restaurants, setRestaurants] = useState(null)
  const [images, setImages] = useState([])
  const [newRestaurant, setNewRestaurant] = useState(false)
  const newRestaurantOpened = useCallback(() => setNewRestaurant(false), [])

  // Միայն մուտք գործած աշխատողը կարող է տեսնել վահանակը
  useEffect(() => {
    api('/api/admin/me')
      .then((res) => {
        if (!res.data.admin) navigate('/admin-login', { replace: true })
        else setAdmin(res.data.admin)
      })
      .catch(() => {})
  }, [navigate])

  const loadOverview = useCallback(() => {
    return api('/api/admin/overview')
      .then((res) => {
        if (res.ok) setCounts(res.data.counts)
      })
      .catch(() => {})
  }, [])

  // Ռեստորանների ցանկը պետք է մի քանի բաժնի (սեղաններ, միջոցառումներ, ռեստորաններ)
  const loadRestaurants = useCallback(() => {
    return api('/api/admin/restaurants')
      .then((res) => {
        setRestaurants(res.data.restaurants || [])
        setImages(res.data.images || [])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!admin) return
    loadOverview()
    loadRestaurants()
  }, [admin, loadOverview, loadRestaurants])

  function openTab(name) {
    setTab(name)
    if (name === 'overview') loadOverview()
    try {
      sessionStorage.setItem('admin-tab', name)
    } catch {
      // վերաբեռնելիս կբացվի «Ընդհանուր»-ը
    }
  }

  async function logout() {
    await send('POST', '/api/admin/logout').catch(() => {})
    navigate('/admin-login')
  }

  if (!admin) return null
  const shared = { restaurants: restaurants || [], images, reloadRestaurants: loadRestaurants, reloadOverview: loadOverview }

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link className="logo" to="/">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="20" className="f-accent" />
            <path d="M11 16h15v6a7.5 7.5 0 0 1-15 0z" className="f-surface" />
            <path d="M26 18h2a3 3 0 0 1 0 6h-2.4" fill="none" className="s-surface" strokeWidth="2" />
            <rect x="9" y="29" width="19" height="2.4" rx="1.2" className="f-warm" />
          </svg>
          Tablebook
        </Link>
        <p className="admin-badge">Ադմին վահանակ</p>
        <nav className="admin-nav" aria-label="Վահանակի բաժիններ">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => openTab(t.id)}>
              {t.label}
              {t.id === 'orders' && counts && counts.pending > 0 && <> <span className="pill" id="pending-pill">{counts.pending}</span></>}
            </button>
          ))}
        </nav>
        <div className="admin-me">
          <span id="admin-name">{admin.name}</span>
          <button className="logout-btn" id="admin-logout" type="button" onClick={logout}>Դուրս գալ</button>
          <ThemeButton />
        </div>
      </aside>

      <main className="admin-main">
        {tab === 'overview' && (
          <Overview
            admin={admin}
            counts={counts}
            onAddRestaurant={() => {
              openTab('restaurants')
              setNewRestaurant(true)
            }}
          />
        )}
        {tab === 'orders' && <Orders {...shared} />}
        {tab === 'tables' && <Tables {...shared} />}
        {tab === 'events' && <EventsAdmin {...shared} />}
        {tab === 'restaurants' && <RestaurantsAdmin {...shared} openNew={newRestaurant} onOpenedNew={newRestaurantOpened} />}
        {tab === 'settings' && <Settings />}
      </main>
    </div>
  )
}
