import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import ThemeButton from '../components/ThemeButton.jsx'
import usePage from '../lib/usePage.js'
import { getJSON, sendJSON } from '../lib/api.js'
import { formValues } from '../lib/forms.js'

export default function AdminLogin() {
  usePage('page-admin-login', 'Ադմին վահանակ · Մուտք')
  const navigate = useNavigate()
  const passwordRef = useRef(null)
  const [error, setError] = useState('')
  const [denied, setDenied] = useState(false)
  const [busy, setBusy] = useState(false)

  // Եթե աշխատողն արդեն մուտք է գործել, անմիջապես բացում ենք վահանակը
  useEffect(() => {
    getJSON('/api/admin/me')
      .then((res) => {
        if (res.data.admin) navigate('/admin', { replace: true })
      })
      .catch(() => {})
  }, [navigate])

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    setDenied(false)
    const input = formValues(event.currentTarget)
    if (!input.email.trim() || !input.password) {
      setError('Լրացրեք էլ. փոստը և գաղտնաբառը')
      return
    }
    setBusy(true)
    try {
      const res = await sendJSON('POST', '/api/admin/login', input)
      if (res.ok) {
        navigate('/admin')
        return
      }
      setError('Սխալ․ ' + ((res.data.errors && res.data.errors.form) || 'մուտքը մերժված է'))
      if (res.data.denied) {
        setDenied(true)
        passwordRef.current.value = ''
      }
    } catch {
      setError('Սերվերը հասանելի չէ։')
    }
    setBusy(false)
  }

  return (
    <div className="container">
      <header>
        <Logo />
        <nav className="header-actions" aria-label="Թեմա">
          <Link className="nav-link" to="/">← Կայք</Link>
          <ThemeButton />
        </nav>
      </header>

      <main className="auth-page">
        <div className="auth-card admin-card">
          <div className="lock" aria-hidden="true">🔐</div>
          <h1>Ադմին վահանակ</h1>
          <p className="lead">Մուտքը թույլատրված է միայն կայքի գրանցված աշխատողին։</p>

          <form className="auth-form" id="admin-login-form" noValidate onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="admin-email">Աշխատողի էլ. փոստ</label>
              <input id="admin-email" name="email" type="email" autoComplete="username" required autoFocus />
            </div>
            <div className="field">
              <label htmlFor="admin-password">Գաղտնաբառ</label>
              <input ref={passwordRef} id="admin-password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <p className="field-error" id="form-error" role="alert">{error}</p>
            <button className="btn btn-primary" type="submit" disabled={busy}>Մուտք վահանակ</button>
          </form>
        </div>
      </main>

      {/* Օտար անձի փորձի դեպքում ներքևում ցույց ենք տալիս արգելքի հաղորդագրությունը */}
      <div className="denied-banner" id="denied-banner" role="alert" hidden={!denied}>
        <span aria-hidden="true">⛔</span>
        <div>
          <strong>Մուտքը մերժված է</strong>
          <p>Տվյալ անձը չի կարող մուտք գործել ադմին վահանակ։ Մուտքը հասանելի է միայն կայքի գրանցված աշխատողին։</p>
        </div>
      </div>
    </div>
  )
}
