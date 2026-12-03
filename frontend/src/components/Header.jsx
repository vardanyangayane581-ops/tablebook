import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import ThemeButton from './ThemeButton.jsx'
import { useAuth } from '../lib/auth.js'
import { useCart, count } from '../lib/cart.js'

// Կայքի վերևի մասը։ current՝ որ հղումն է ընդգծված (aria-current="page")
export default function Header({ current }) {
  const { user, logout } = useAuth()
  const cart = useCart()
  const navigate = useNavigate()
  const [logoutState, setLogoutState] = useState('idle')
  const n = count(cart)
  const here = (name) => (current === name ? 'page' : undefined)

  // «Դուրս գալ»՝ գլխավոր էջ ենք անցնում միայն, եթե սերվերը իսկապես ջնջեց սեսիան
  async function onLogout() {
    setLogoutState('busy')
    if (await logout()) {
      setLogoutState('idle')
      navigate('/')
      return
    }
    setLogoutState('failed')
  }

  return (
    <header>
      <Logo />
      <nav className="header-actions" aria-label="Գլխավոր մենյու">
        <Link className="nav-link" to="/restaurants" aria-current={here('restaurants')}>Ռեստորաններ</Link>
        <Link className="nav-link" to="/events" aria-current={here('events')}>Երեկոներ</Link>
        <Link className="nav-link" to="/contact" aria-current={here('contact')}>Կապ</Link>
        <Link className="cart-link" to="/cart" aria-label="Զամբյուղ" aria-current={here('cart')}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L21 8H6.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="10" cy="20" r="1.6" fill="currentColor" />
            <circle cx="17" cy="20" r="1.6" fill="currentColor" />
          </svg>
          <span className="cart-count" hidden={n === 0}>{n}</span>
        </Link>
        {user ? (
          <div className="auth-box">
            <span className="hello">Բարև, {user.first_name}</span>
            <Link className="nav-link" to="/my-menus" aria-current={here('my-menus')}>Իմ ճաշացանկերը</Link>
            <Link className="nav-link" to="/my-reservations" aria-current={here('my-reservations')}>Ամրագրումներ</Link>
            <button className="logout-btn" type="button" onClick={onLogout} disabled={logoutState === 'busy'}>
              {logoutState === 'failed' ? 'Չհաջողվեց, փորձեք կրկին' : 'Դուրս գալ'}
            </button>
          </div>
        ) : (
          <div className="auth-box">
            <Link className="nav-link" to="/login" aria-current={here('login')}>Մուտք</Link>
            <Link className="nav-link strong" to="/register" aria-current={here('register')}>Գրանցվել</Link>
          </div>
        )}
        <ThemeButton />
      </nav>
    </header>
  )
}
