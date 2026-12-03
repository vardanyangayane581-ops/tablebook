import { useEffect, useState } from 'react'
import { toast } from '../../lib/toast.js'
import { api, errorsOf, send } from './adminApi.js'

const FIELDS = ['hero_eyebrow', 'hero_title', 'hero_text', 'announcement', 'contact_phone', 'contact_email']

// Կայքի տեքստեր (գլխավոր էջ և կոնտակտներ)
export default function Settings() {
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((k) => [k, ''])))
  const [errors, setErrors] = useState({})
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    api('/api/admin/settings')
      .then((res) => setForm((f) => ({ ...f, ...(res.data.settings || {}) })))
      .catch(() => {})
  }, [])

  async function onSubmit(event) {
    event.preventDefault()
    setErrors({})
    const payload = Object.fromEntries(FIELDS.map((k) => [k, form[k]]))
    const res = await send('PUT', '/api/admin/settings', payload)
    if (!res.ok) return setErrors(errorsOf(res))
    toast('Կայքի տեքստերը պահպանվեցին ✓')
  }

  const input = (key, id, label) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={key} maxLength={300} value={form[key]} onChange={(e) => set(key, e.target.value)} />
      <p className="field-error" id={key + '-error'}>{errors[key]}</p>
    </div>
  )

  return (
    <section className="admin-tab" id="tab-settings">
      <h1>Կայքի տեքստեր</h1>
      <p className="muted">Այս տեքստերը երևում են գլխավոր էջում։ Փոփոխությունները կիրառվում են անմիջապես։</p>
      <form className="admin-form card" id="settings-form" noValidate onSubmit={onSubmit}>
        {input('hero_eyebrow', 's-eyebrow', 'Փոքր պիտակ վերնագրի վերևում')}
        {input('hero_title', 's-title', 'Գլխավոր վերնագիր')}
        <div className="field">
          <label htmlFor="s-text">Վերնագրի տակի տեքստ</label>
          <textarea id="s-text" name="hero_text" rows={3} maxLength={300} value={form.hero_text} onChange={(e) => set('hero_text', e.target.value)} />
          <p className="field-error" id="hero_text-error">{errors.hero_text}</p>
        </div>
        {input('announcement', 's-ann', 'Հայտարարություն (դատարկ՝ չցուցադրել)')}
        <div className="field-row">
          {input('contact_phone', 's-phone', 'Կոնտակտային հեռախոս')}
          {input('contact_email', 's-email', 'Կոնտակտային էլ. փոստ')}
        </div>
        <p className="field-error" id="settings-form-error" role="alert">{errors.form}</p>
        <button className="btn btn-primary" type="submit">Պահպանել</button>
      </form>
    </section>
  )
}
