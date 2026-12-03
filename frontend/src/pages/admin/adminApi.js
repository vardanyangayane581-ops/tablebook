// Ադմին վահանակի հարցումները։ Բոլորը սերվերում ստուգվում են (միայն մուտք գործած աշխատողի համար).
// եթե սեսիան ավարտվել է (403), վերադառնում ենք մուտքի էջ

import { REGIONS, regionImage } from '@shared/regions.mjs'

export async function api(url, options) {
  const res = await fetch(url, options)
  const data = await res.json().catch(() => ({}))
  if (res.status === 403) {
    window.location.href = '/admin-login'
    throw new Error('denied')
  }
  return { ok: res.ok, data }
}

export function send(method, url, payload) {
  return api(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
  })
}

export const ADMIN_STATUS = {
  pending: 'Սպասում է',
  confirmed: 'Հաստատված',
  rejected: 'Մերժված',
  cancelled: 'Չեղարկված',
}

export const IMAGE_NAMES = {
  'cafe-bar.jpg': 'Բար',
  'cafe-interior.jpg': 'Ինտերիեր',
  'cafe-table.jpg': 'Սեղան',
  'coffee-friends.jpg': 'Ընկերներ',
}
for (const r of REGIONS) IMAGE_NAMES[regionImage(r.id)] = '🗺️ ' + r.name + ' (նկարազարդում)'

// Ձևի սխալների օբյեկտը կամ ընդհանուր սխալ
export function errorsOf(res, fallback = 'Չհաջողվեց պահպանել') {
  return (res.data && res.data.errors) || { form: fallback }
}

// Ռեստորանների ցանկում դատարկ տարբերակ չկա, այնպես որ նախապես ընտրում ենք
// առաջին ռեստորանը (մարզերի հերթականությամբ, ինչպես ցանկում)
export function firstRestaurantId(restaurants) {
  for (const region of REGIONS) {
    const r = restaurants.find((x) => x.region === region.id)
    if (r) return String(r.id)
  }
  return ''
}
