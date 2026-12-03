import { useCallback, useEffect, useState } from 'react'
import Dialog from '../../components/Dialog.jsx'
import FloorPlan from '../../components/FloorPlan.jsx'
import { autoLayout, positionsList } from '../../lib/floorPlan.js'
import RestaurantOptions from '../../components/RestaurantOptions.jsx'
import { digitsOnly } from '../../lib/format.js'
import { toast } from '../../lib/toast.js'
import { api, errorsOf, firstRestaurantId, send } from './adminApi.js'

// Սեղաններ և սրահի քարտեզ
export default function Tables({ restaurants }) {
  const [restaurantId, setRestaurantId] = useState('')
  const [tables, setTables] = useState(null)
  const [editing, setEditing] = useState(null)
  const [overrides, setOverrides] = useState({})
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    return api('/api/admin/tables' + (restaurantId ? '?restaurant=' + restaurantId : ''))
      .then((res) => {
        setTables(res.data.tables || [])
        setDirty(false)
      })
      .catch(() => {})
  }, [restaurantId])

  useEffect(() => {
    load()
  }, [load])

  // Նոր ռեստորան ընտրելիս հին դիրքերը մոռանում ենք
  function chooseRestaurant(value) {
    setOverrides({})
    setRestaurantId(value)
  }

  async function toggle(t, checked) {
    const res = await send('PUT', '/api/admin/tables/' + t.id, { ...t, is_active: checked })
    toast(res.ok ? (checked ? 'Սեղանը ցուցադրվում է' : 'Սեղանը թաքցվեց') : 'Չհաջողվեց')
    load()
  }

  async function remove(t) {
    if (!window.confirm('Ջնջե՞լ «' + t.name + '»-ը')) return
    const res = await send('DELETE', '/api/admin/tables/' + t.id)
    toast(res.ok ? 'Սեղանը ջնջվեց' : ((res.data.errors && res.data.errors.form) || 'Չհաջողվեց'))
    load()
  }

  // Բոլոր սեղանները նորից շարել ցանցով
  function arrange() {
    const next = {}
    for (const p of autoLayout(tables)) next[p.id] = { x: p.x, y: p.y }
    setOverrides(next)
    setDirty(true)
  }

  async function saveLayout() {
    setSaving(true)
    const res = await send('PUT', '/api/admin/tables/layout', {
      restaurant_id: Number(restaurantId),
      positions: positionsList(tables, overrides),
    })
    setSaving(false)
    if (!res.ok) return toast((res.data.errors && res.data.errors.form) || 'Չհաջողվեց պահպանել')
    setDirty(false)
    toast('Սրահի դասավորությունը պահպանվեց 🗺️')
  }

  const list = tables || []
  const one = Boolean(restaurantId)

  return (
    <section className="admin-tab" id="tab-tables">
      <div className="admin-head">
        <h1>Սեղաններ</h1>
        <div className="filters">
          <select id="table-restaurant" aria-label="Ռեստորան" value={restaurantId} onChange={(e) => chooseRestaurant(e.target.value)}>
            <option value="">Բոլոր ռեստորանները</option>
            <RestaurantOptions restaurants={restaurants} />
          </select>
          <button className="btn-pill primary" type="button" id="add-table" onClick={() => setEditing({})}>+ Նոր սեղան</button>
        </div>
      </div>
      <p className="muted">Յուրաքանչյուր ռեստորան ունի իր սեղանները. հաճախորդը ամրագրելիս ընտրում է ռեստորանը, ապա սեղանը։ Նույն սեղանը կարելի է նորից ամրագրել նախորդ ամրագրումից առնվազն 1 ժամ հետո։</p>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Սեղան</th><th>Տեղեր</th><th>Ցուցադրել</th><th><span className="visually-hidden">Գործողություններ</span></th></tr>
          </thead>
          <tbody id="table-rows">
            {tables && list.length === 0 && (
              <tr><td className="muted" colSpan={4}>Սեղաններ դեռ չկան։ Ավելացրեք առաջինը։</td></tr>
            )}
            {list.map((t) => (
              <tr key={t.id} className={t.is_active ? undefined : 'dim'}>
                <td>
                  <span className="row-emoji">🪑</span>
                  <strong>{t.name}</strong>
                  {!restaurantId && t.restaurant_name && (
                    <small className="row-sub">{t.restaurant_name + (t.restaurant_city ? ' · ' + t.restaurant_city : '')}</small>
                  )}
                </td>
                <td>{t.seats} տեղ</td>
                <td>
                  <input type="checkbox" className="switch-input" checked={t.is_active} aria-label={'Ցուցադրել՝ ' + t.name}
                    onChange={(e) => toggle(t, e.target.checked)} />
                </td>
                <td className="cell-actions">
                  <button className="link-btn" type="button" onClick={() => setEditing(t)}>Խմբագրել</button>
                  <button className="link-btn danger" type="button" onClick={() => remove(t)}>Ջնջել</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Սրահի քարտեզ՝ սեղանների դասավորություն */}
      <div className="plan-admin">
        <div className="admin-head">
          <h2>🗺️ Սրահի քարտեզ</h2>
          {one && (
            <div className="filters" id="plan-actions">
              <button className="btn-pill ghost" type="button" id="plan-arrange" onClick={arrange}>Դասավորել ավտոմատ</button>
              <button className="btn-pill primary" type="button" id="plan-save" disabled={!dirty || saving} onClick={saveLayout}>Պահպանել դասավորությունը</button>
            </div>
          )}
        </div>
        {!one && <p className="muted" id="plan-hint">Սրահի քարտեզը խմբագրելու համար վերևում ընտրեք ռեստորանը։</p>}
        {one && (
          <>
            <p className="muted" id="plan-help">Քաշեք սեղանները մկնիկով կամ մատով։ Կարող եք նաև սեղմել սեղանի վրա և տեղաշարժել սլաքներով (Shift-ով՝ ավելի արագ)։ Հյուրերը ամրագրելիս կտեսնեն հենց այս դասավորությունը։</p>
            <FloorPlan
              id="plan-editor"
              editable
              tables={list}
              overrides={overrides}
              stateOf={(t) => (t.is_active ? 'free' : 'hidden')}
              emptyText="Այս ռեստորանը դեռ սեղաններ չունի։ Ավելացրեք դրանք «+ Նոր սեղան» կոճակով։"
              onMove={(id, pos) => {
                setOverrides((old) => ({ ...old, [id]: pos }))
                setDirty(true)
              }}
            />
          </>
        )}
      </div>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} className="admin-dialog" labelledBy="td-title">
        {editing && (
          <TableForm
            table={editing.id ? editing : null}
            restaurants={restaurants}
            defaultRestaurant={restaurantId}
            onCancel={() => setEditing(null)}
            onSaved={(wasEdit) => {
              setEditing(null)
              toast(wasEdit ? 'Սեղանը թարմացվեց' : 'Սեղանը ավելացվեց 🎉')
              load()
            }}
          />
        )}
      </Dialog>
    </section>
  )
}

function TableForm({ table, restaurants, defaultRestaurant, onCancel, onSaved }) {
  const firstRestaurant = firstRestaurantId(restaurants)
  const [form, setForm] = useState(() => ({
    restaurant_id: table ? String(table.restaurant_id || '') : defaultRestaurant || firstRestaurant,
    name: table ? table.name : '',
    seats: table ? String(table.seats) : '4',
    is_active: table ? table.is_active : true,
  }))
  const [errors, setErrors] = useState({})
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(event) {
    event.preventDefault()
    const payload = { ...form, seats: Number(form.seats) }
    const res = table
      ? await send('PUT', '/api/admin/tables/' + table.id, payload)
      : await send('POST', '/api/admin/tables', payload)
    if (!res.ok) return setErrors(errorsOf(res))
    onSaved(Boolean(table))
  }

  return (
    <form className="admin-form" id="table-form" noValidate onSubmit={onSubmit}>
      <h2 id="td-title">{table ? 'Խմբագրել սեղանը' : 'Նոր սեղան'}</h2>
      <div className="field">
        <label htmlFor="t-restaurant-in">Ռեստորան *</label>
        <select id="t-restaurant-in" name="restaurant_id" required value={form.restaurant_id} onChange={(e) => set('restaurant_id', e.target.value)}>
          <RestaurantOptions restaurants={restaurants} />
        </select>
        <p className="field-error" id="t-restaurant_id-error">{errors.restaurant_id}</p>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="t-name-in">Անուն *</label>
          <input id="t-name-in" name="name" maxLength={60} placeholder="Օր.՝ Սեղան 7 · տեռաս" required value={form.name} onChange={(e) => set('name', e.target.value)} />
          <p className="field-error" id="t-name-error">{errors.name}</p>
        </div>
        <div className="field">
          <label htmlFor="t-seats-in">Տեղերի քանակ *</label>
          <input id="t-seats-in" name="seats" type="text" inputMode="numeric" maxLength={2} autoComplete="off" required
            value={form.seats} onChange={(e) => set('seats', digitsOnly(e.target.value))} />
          <p className="field-error" id="t-seats-error">{errors.seats}</p>
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="is_active" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Ցուցադրել ամրագրման էջում
      </label>
      <p className="field-error" id="t-form-error" role="alert">{errors.form}</p>
      <div className="dialog-actions">
        <button className="btn-pill ghost" type="button" onClick={onCancel}>Չեղարկել</button>
        <button className="btn-pill primary" type="submit">Պահպանել</button>
      </div>
    </form>
  )
}
