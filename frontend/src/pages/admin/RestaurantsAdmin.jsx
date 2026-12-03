import { useCallback, useEffect, useRef, useState } from 'react'
import Dialog from '../../components/Dialog.jsx'
import { CATEGORY_NAMES, CATEGORY_ORDER, decimalOnly, digitsOnly, money } from '../../lib/format.js'
import { toast } from '../../lib/toast.js'
import { REGIONS, regionById, regionTitle } from '@shared/regions.mjs'
import { IMAGE_NAMES, api, errorsOf, send } from './adminApi.js'

// Ռեստորաններ և ընտրված ռեստորանի մենյուն
export default function RestaurantsAdmin({ restaurants, images, reloadRestaurants, openNew, onOpenedNew }) {
  // «Ընդհանուր» բաժնի «+ Ավելացնել ռեստորան» կոճակից եկելիս ձևը միանգամից բաց է
  const [editing, setEditing] = useState(() => (openNew ? {} : null))
  const [selectedId, setSelectedId] = useState(null)
  const [items, setItems] = useState(null)
  const [editingItem, setEditingItem] = useState(null)
  const menuRef = useRef(null)
  const scrollToMenu = useRef(false)
  const selected = restaurants.find((r) => r.id === selectedId) || null

  useEffect(() => {
    reloadRestaurants()
  }, [reloadRestaurants])

  useEffect(() => {
    if (openNew) onOpenedNew()
  }, [openNew, onOpenedNew])

  const loadItems = useCallback((id) => {
    if (!id) return Promise.resolve()
    return api('/api/admin/restaurants/' + id + '/items')
      .then((res) => {
        const list = (res.data.items || []).slice()
          .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category))
        setItems(list)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadItems(selectedId)
  }, [selectedId, loadItems])

  // Մենյուն բացելիս սահում ենք դեպի այն
  useEffect(() => {
    if (scrollToMenu.current && items && menuRef.current) {
      menuRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      scrollToMenu.current = false
    }
  }, [items])

  function openMenu(r) {
    scrollToMenu.current = true
    if (r.id === selectedId) loadItems(r.id)
    else {
      setItems(null)
      setSelectedId(r.id)
    }
  }

  async function removeRestaurant(r) {
    if (!window.confirm('Ջնջե՞լ «' + r.name + '»-ը և նրա ամբողջ մենյուն։ Այս գործողությունը հնարավոր չէ հետ շրջել։')) return
    const res = await send('DELETE', '/api/admin/restaurants/' + r.id)
    toast(res.ok ? 'Ռեստորանը ջնջվեց' : 'Չհաջողվեց ջնջել')
    if (selectedId === r.id) setSelectedId(null)
    reloadRestaurants()
  }

  async function toggleItem(item, checked) {
    const res = await send('PUT', '/api/admin/items/' + item.id, { ...item, is_available: checked })
    toast(res.ok ? (checked ? 'Ուտեստը հասանելի է' : 'Ուտեստը թաքցվեց') : 'Չհաջողվեց')
    loadItems(selectedId)
  }

  async function removeItem(item) {
    if (!window.confirm('Ջնջե՞լ «' + item.name + '»-ը մենյուից')) return
    const res = await send('DELETE', '/api/admin/items/' + item.id)
    toast(res.ok ? 'Ուտեստը ջնջվեց' : 'Չհաջողվեց')
    reloadRestaurants()
    loadItems(selectedId)
  }

  return (
    <section className="admin-tab" id="tab-restaurants">
      <div className="admin-head">
        <h1>Ռեստորաններ</h1>
        <button className="btn-pill primary" type="button" id="add-restaurant" onClick={() => setEditing({})}>+ Նոր ռեստորան</button>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Ռեստորան</th><th>Քաղաք</th><th>Խոհանոց</th><th>Ուտեստ</th><th>Վարկանիշ</th><th>Կարգավիճակ</th><th><span className="visually-hidden">Գործողություններ</span></th></tr>
          </thead>
          <tbody id="restaurant-rows">
            {restaurants.map((r) => (
              <tr key={r.id} className={selectedId === r.id ? 'selected' : undefined}>
                <td>
                  <span className="thumb" style={{ backgroundImage: "url('/img/" + r.image + "')" }} />
                  <strong>{r.name}</strong>
                </td>
                <td>📍 {r.city || '—'}</td>
                <td>{r.cuisine}</td>
                <td>{r.item_count}</td>
                <td>⭐ {r.rating.toFixed(1)}</td>
                <td>
                  <span className={'status ' + (r.is_active ? 'res-confirmed' : 'res-cancelled')}>{r.is_active ? 'Ակտիվ' : 'Թաքնված'}</span>
                </td>
                <td className="cell-actions">
                  <button className="link-btn" type="button" onClick={() => openMenu(r)}>Մենյու</button>
                  <button className="link-btn" type="button" onClick={() => setEditing(r)}>Խմբագրել</button>
                  <button className="link-btn danger" type="button" onClick={() => removeRestaurant(r)}>Ջնջել</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ընտրված ռեստորանի մենյու */}
      {selected && items && (
        <div className="menu-admin" id="menu-admin" ref={menuRef}>
          <div className="admin-head">
            <h2>Մենյու՝ <span id="menu-admin-name">{selected.name}</span></h2>
            <button className="btn-pill primary" type="button" id="add-item" onClick={() => setEditingItem({})}>+ Նոր ուտեստ</button>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Ուտեստ</th><th>Բաժին</th><th>Գին</th><th>Հասանելի</th><th><span className="visually-hidden">Գործողություններ</span></th></tr>
              </thead>
              <tbody id="item-rows">
                {items.length === 0 && (
                  <tr><td className="muted" colSpan={5}>Մենյուն դեռ դատարկ է։ Ավելացրեք առաջին ուտեստը։</td></tr>
                )}
                {items.map((item) => (
                  <tr key={item.id} className={item.is_available ? undefined : 'dim'}>
                    <td>
                      <span className="row-emoji">{item.emoji}</span>
                      <strong>{item.name}</strong>
                    </td>
                    <td>{CATEGORY_NAMES[item.category]}</td>
                    <td>{money(item.price)}</td>
                    <td>
                      <input type="checkbox" className="switch-input" checked={item.is_available} aria-label={'Հասանելի է՝ ' + item.name}
                        onChange={(e) => toggleItem(item, e.target.checked)} />
                    </td>
                    <td className="cell-actions">
                      <button className="link-btn" type="button" onClick={() => setEditingItem(item)}>Խմբագրել</button>
                      <button className="link-btn danger" type="button" onClick={() => removeItem(item)}>Ջնջել</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} className="admin-dialog" labelledBy="rd-title">
        {editing && (
          <RestaurantForm
            restaurant={editing.id ? editing : null}
            images={images}
            onCancel={() => setEditing(null)}
            onSaved={(saved, wasEdit) => {
              setEditing(null)
              toast(wasEdit ? 'Փոփոխությունները պահպանվեցին' : 'Ռեստորանը ավելացվեց 🎉')
              if (!wasEdit && saved) setSelectedId(saved.id)
              reloadRestaurants()
            }}
          />
        )}
      </Dialog>

      <Dialog open={Boolean(editingItem)} onClose={() => setEditingItem(null)} className="admin-dialog" labelledBy="id-title">
        {editingItem && selected && (
          <ItemForm
            item={editingItem.id ? editingItem : null}
            restaurant={selected}
            onCancel={() => setEditingItem(null)}
            onSaved={(wasEdit) => {
              setEditingItem(null)
              toast(wasEdit ? 'Ուտեստը թարմացվեց' : 'Ուտեստը ավելացվեց մենյուում')
              reloadRestaurants()
              loadItems(selected.id)
            }}
          />
        )}
      </Dialog>
    </section>
  )
}

function RestaurantForm({ restaurant: r, images, onCancel, onSaved }) {
  const imageList = images.length ? images : Object.keys(IMAGE_NAMES)
  const [form, setForm] = useState(() => {
    const region = regionById(r && r.region) || REGIONS[0]
    return {
      name: r ? r.name : '',
      cuisine: r ? r.cuisine : '',
      rating: r ? String(r.rating) : '4.5',
      description: r ? r.description : '',
      address: r ? r.address : '',
      phone: r ? r.phone : '',
      region: region.id,
      city: r && region.cities.includes(r.city) ? r.city : region.center,
      hours: r ? r.hours : '',
      image: r ? r.image : imageList[0],
      is_active: r ? r.is_active : true,
    }
  })
  const [errors, setErrors] = useState({})
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const region = regionById(form.region) || REGIONS[0]

  // Մարզը փոխելիս քաղաքը դառնում է այդ մարզի կենտրոնը
  function chooseRegion(id) {
    const next = regionById(id) || REGIONS[0]
    setForm((f) => ({ ...f, region: next.id, city: next.center }))
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (!form.name.trim()) return setErrors({ name: 'Գրեք ռեստորանի անունը' })
    const res = r
      ? await send('PUT', '/api/admin/restaurants/' + r.id, form)
      : await send('POST', '/api/admin/restaurants', form)
    if (!res.ok) return setErrors(errorsOf(res))
    onSaved(res.data.restaurant, Boolean(r))
  }

  const text = (key, label, props = {}) => (
    <div className="field">
      <label htmlFor={'r-' + key + '-in'}>{label}</label>
      <input id={'r-' + key + '-in'} name={key} value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
      <p className="field-error" id={'r-' + key + '-error'}>{errors[key]}</p>
    </div>
  )

  return (
    <form className="admin-form" id="restaurant-form" noValidate onSubmit={onSubmit}>
      <h2 id="rd-title">{r ? 'Խմբագրել ռեստորանը' : 'Նոր ռեստորան'}</h2>
      {text('name', 'Անուն *', { maxLength: 80, required: true })}
      <div className="field-row">
        {text('cuisine', 'Խոհանոց', { maxLength: 60, placeholder: 'Օր.՝ Հայկական խոհանոց' })}
        <div className="field">
          <label htmlFor="r-rating-in">Վարկանիշ (0–5)</label>
          <input id="r-rating-in" name="rating" type="text" inputMode="decimal" maxLength={3} autoComplete="off"
            value={form.rating} onChange={(e) => set('rating', decimalOnly(e.target.value))} />
          <p className="field-error" id="r-rating-error">{errors.rating}</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="r-desc-in">Նկարագրություն</label>
        <textarea id="r-desc-in" name="description" rows={3} maxLength={400} value={form.description} onChange={(e) => set('description', e.target.value)} />
        <p className="field-error" id="r-description-error">{errors.description}</p>
      </div>
      <div className="field-row">
        {text('address', 'Հասցե', { maxLength: 120 })}
        {text('phone', 'Հեռախոս', { maxLength: 30 })}
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="r-region-in">Մարզ *</label>
          <select id="r-region-in" name="region" required value={form.region} onChange={(e) => chooseRegion(e.target.value)}>
            {REGIONS.map((reg) => <option key={reg.id} value={reg.id}>{regionTitle(reg)}</option>)}
          </select>
          <p className="field-error" id="r-region-error">{errors.region}</p>
        </div>
        <div className="field">
          <label htmlFor="r-city-in">Քաղաք *</label>
          <select id="r-city-in" name="city" required value={form.city} onChange={(e) => set('city', e.target.value)}>
            {region.cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <p className="field-error" id="r-city-error">{errors.city}</p>
        </div>
      </div>
      <div className="field-row">
        {text('hours', 'Աշխատանքային ժամեր', { maxLength: 40, placeholder: '12:00 – 23:00' })}
        <div className="field">
          <label htmlFor="r-image-in">Նկար</label>
          <select id="r-image-in" name="image" value={form.image} onChange={(e) => set('image', e.target.value)}>
            {imageList.map((img) => <option key={img} value={img}>{IMAGE_NAMES[img] || img}</option>)}
          </select>
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="is_active" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Ցուցադրել կայքում
      </label>
      <p className="field-error" id="r-form-error" role="alert">{errors.form}</p>
      <div className="dialog-actions">
        <button className="btn-pill ghost" type="button" onClick={onCancel}>Չեղարկել</button>
        <button className="btn-pill primary" type="submit">Պահպանել</button>
      </div>
    </form>
  )
}

function ItemForm({ item, restaurant, onCancel, onSaved }) {
  const [form, setForm] = useState(() => ({
    name: item ? item.name : '',
    emoji: item ? item.emoji : '',
    category: item ? item.category : CATEGORY_ORDER[0],
    price: item ? String(item.price) : '',
    description: item ? item.description : '',
    is_available: item ? item.is_available : true,
  }))
  const [errors, setErrors] = useState({})
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(event) {
    event.preventDefault()
    if (!form.price) return setErrors({ price: 'Գրեք գինը' })
    const payload = { ...form, price: Number(form.price) }
    const res = item
      ? await send('PUT', '/api/admin/items/' + item.id, payload)
      : await send('POST', '/api/admin/restaurants/' + restaurant.id + '/items', payload)
    if (!res.ok) return setErrors(errorsOf(res))
    onSaved(Boolean(item))
  }

  return (
    <form className="admin-form" id="item-form" noValidate onSubmit={onSubmit}>
      <h2 id="id-title">{item ? 'Խմբագրել ուտեստը' : 'Նոր ուտեստ · ' + restaurant.name}</h2>
      <div className="field-row">
        <div className="field">
          <label htmlFor="i-name-in">Անուն *</label>
          <input id="i-name-in" name="name" maxLength={80} required value={form.name} onChange={(e) => set('name', e.target.value)} />
          <p className="field-error" id="i-name-error">{errors.name}</p>
        </div>
        <div className="field">
          <label htmlFor="i-emoji-in">Էմոջի</label>
          <input id="i-emoji-in" name="emoji" maxLength={8} placeholder="🍲" value={form.emoji} onChange={(e) => set('emoji', e.target.value)} />
          <p className="field-error" id="i-emoji-error">{errors.emoji}</p>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="i-cat-in">Բաժին</label>
          <select id="i-cat-in" name="category" value={form.category} onChange={(e) => set('category', e.target.value)}>
            {CATEGORY_ORDER.map((c) => <option key={c} value={c}>{CATEGORY_NAMES[c]}</option>)}
          </select>
          <p className="field-error" id="i-category-error">{errors.category}</p>
        </div>
        <div className="field">
          <label htmlFor="i-price-in">Գին (֏) *</label>
          <input id="i-price-in" name="price" type="text" inputMode="numeric" maxLength={7} autoComplete="off" required
            value={form.price} onChange={(e) => set('price', digitsOnly(e.target.value))} />
          <p className="field-error" id="i-price-error">{errors.price}</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="i-desc-in">Նկարագրություն</label>
        <textarea id="i-desc-in" name="description" rows={2} maxLength={200} value={form.description} onChange={(e) => set('description', e.target.value)} />
        <p className="field-error" id="i-description-error">{errors.description}</p>
      </div>
      <label className="check">
        <input type="checkbox" name="is_available" checked={form.is_available} onChange={(e) => set('is_available', e.target.checked)} /> Հասանելի է պատվիրելու համար
      </label>
      <p className="field-error" id="i-form-error" role="alert">{errors.form}</p>
      <div className="dialog-actions">
        <button className="btn-pill ghost" type="button" onClick={onCancel}>Չեղարկել</button>
        <button className="btn-pill primary" type="submit">Պահպանել</button>
      </div>
    </form>
  )
}
