import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import usePage from '../lib/usePage.js'
import { useAuth, useNextPage } from '../lib/auth.js'
import { sendJSON } from '../lib/api.js'
import { focusFirstError, formValues, hasErrors, invalid, withoutKey } from '../lib/forms.js'
import { MESSAGES, validateLogin, validateRegistration } from '@shared/validation.mjs'

// Մուտքի (/login) և գրանցման (/register) էջերը
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  usePage(isRegister ? 'page-register' : 'page-login', (isRegister ? 'Գրանցում' : 'Մուտք') + ' · Tablebook')
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const next = useNextPage()
  const formRef = useRef(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  // Արդեն մուտք գործած հյուրին անմիջապես տանում ենք այնտեղ, ուր ուզում էր գնալ
  useEffect(() => {
    if (user) navigate(next, { replace: true })
  }, [user, next, navigate])

  function showErrors(list) {
    setErrors(list)
    // Կենտրոնանում ենք սխալ դաշտի վրա, երբ սխալները երևան էջում
    requestAnimationFrame(() => focusFirstError(formRef.current, list))
  }

  // Երբ հյուրը ուղղում է դաշտը, նրա սխալը թաքցնում ենք
  function onInput(event) {
    const name = event.target.name
    if (errors[name]) setErrors((old) => withoutKey(old, name))
  }

  async function onSubmit(event) {
    event.preventDefault()
    const input = formValues(event.currentTarget)

    // Նախ ստուգում ենք էջում (հարմարության համար), հետո սերվերը նորից կստուգի
    const check = isRegister ? validateRegistration(input) : validateLogin(input)
    if (hasErrors(check.errors)) return showErrors(check.errors)
    setErrors({})

    setBusy(true)
    try {
      const res = await sendJSON('POST', isRegister ? '/api/register' : '/api/login', input)
      if (res.ok) {
        setUser(res.data.user)
        navigate(next, { replace: true })
        return
      }
      showErrors(res.data.errors || { form: MESSAGES.serverError })
    } catch {
      showErrors({ form: MESSAGES.serverDown })
    }
    setBusy(false)
  }

  // «Գրանցվել»/«Մուտք» հղումները պահում են next-ը
  const keepNext = next !== '/' ? '?next=' + encodeURIComponent(next) : ''

  return (
    <div className="container">
      <Header current={mode} />

      <main className="auth-page">
        <div className="auth-card">
          <h1>{isRegister ? 'Գրանցում' : 'Մուտք'}</h1>

          <form ref={formRef} className="auth-form" data-mode={mode} noValidate onSubmit={onSubmit} onInput={onInput}>
            {isRegister ? (
              <>
                <Field id="reg-first" name="first_name" label="Անուն" errors={errors} autoComplete="given-name" maxLength={50} autoFocus />
                <Field id="reg-last" name="last_name" label="Ազգանուն" errors={errors} autoComplete="family-name" maxLength={50} />
                <Field id="reg-email" name="email" type="email" label="Էլ. փոստ" errors={errors} autoComplete="email" />
                <Field id="reg-phone" name="telephone" type="tel" label="Հեռախոսահամար" errors={errors} autoComplete="tel" inputMode="tel" placeholder="+374 91 123456" />
                <Field id="reg-password" name="password" type="password" label="Գաղտնաբառ" errors={errors} autoComplete="new-password" minLength={8} />
              </>
            ) : (
              <>
                <Field id="login-email" name="email" type="email" label="Էլ. փոստ" errors={errors} autoComplete="email" autoFocus />
                <Field id="login-password" name="password" type="password" label="Գաղտնաբառ" errors={errors} autoComplete="current-password" />
              </>
            )}
            <p className="field-error" id="form-error" role="alert">{errors.form}</p>
            <button className="btn btn-primary" type="submit" disabled={busy}>{isRegister ? 'Գրանցվել' : 'Մուտք'}</button>
          </form>

          {isRegister ? (
            <p className="switch">Արդեն ունե՞ք հաշիվ։ <Link to={'/login' + keepNext}>Մուտք</Link></p>
          ) : (
            <p className="switch">Հաշիվ չունե՞ք։ <Link to={'/register' + keepNext}>Գրանցվել</Link></p>
          )}
        </div>
      </main>
    </div>
  )
}

function Field({ id, name, label, errors, type = 'text', ...rest }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        aria-describedby={name + '-error'}
        aria-invalid={invalid(errors, name)}
        required
        {...rest}
      />
      <p className="field-error" id={name + '-error'}>{errors[name]}</p>
    </div>
  )
}
