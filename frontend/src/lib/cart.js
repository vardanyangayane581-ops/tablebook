// Զամբյուղ՝ պահվում է բրաուզերում (localStorage), որ հյուրը կարողանա ընտրել ուտեստներ
// նույնիսկ մինչև մուտք գործելը։ Զամբյուղում կարող են լինել միայն մեկ ռեստորանի ուտեստներ։
// Վերջնական գներն ու անունները սերվերը միշտ նորից վերցնում է բազայից։
// React էջերը զամբյուղին հետևում են useCart() hook-ով

import { useSyncExternalStore } from 'react'

const KEY = 'tablebook-cart'
const listeners = new Set()

function empty() {
  return { restaurant_id: null, restaurant_name: '', items: [] }
}

function read() {
  try {
    const cart = JSON.parse(localStorage.getItem(KEY))
    if (cart && Array.isArray(cart.items)) return cart
  } catch {
    // վնասված կամ անհասանելի localStorage
  }
  return empty()
}

let snapshot = read()

function emit() {
  for (const fn of listeners) fn()
}

function save(cart) {
  snapshot = cart
  try {
    localStorage.setItem(KEY, JSON.stringify(cart))
  } catch {
    // մասնավոր ռեժիմ և այլն. զամբյուղը կմնա միայն այս էջում
  }
  emit()
}

// Այլ ներդիրում զամբյուղը փոխվելիս թարմացնում ենք նաև այստեղ
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) {
      snapshot = read()
      emit()
    }
  })
}

export function load() {
  return snapshot
}

export function count(cart = snapshot) {
  return cart.items.reduce((n, i) => n + i.qty, 0)
}

export function total(cart = snapshot) {
  return cart.items.reduce((sum, i) => sum + i.price * i.qty, 0)
}

export function qtyOf(itemId, cart = snapshot) {
  const found = cart.items.find((i) => i.id === itemId)
  return found ? found.qty : 0
}

// Ավելացնում է ուտեստը։ Եթե զամբյուղում այլ ռեստորանի ուտեստներ կան, հարցնում ենք
export function add(restaurant, item) {
  let cart = snapshot
  if (cart.restaurant_id && cart.restaurant_id !== restaurant.id && cart.items.length > 0) {
    const ok = window.confirm(
      'Զամբյուղում արդեն կան «' + cart.restaurant_name + '»-ի ուտեստներ։\n' +
      'Մաքրե՞լ զամբյուղը և սկսել նոր ճաշացանկ «' + restaurant.name + '»-ում։'
    )
    if (!ok) return false
    cart = empty()
  }
  const found = cart.items.find((i) => i.id === item.id)
  const items = found
    ? cart.items.map((i) => (i.id === item.id ? { ...i, qty: Math.min(50, i.qty + 1) } : i))
    : cart.items.concat({
        id: item.id,
        name: item.name,
        price: item.price,
        emoji: item.emoji,
        category: item.category,
        qty: 1,
      })
  save({ restaurant_id: restaurant.id, restaurant_name: restaurant.name, items })
  return true
}

export function setQty(itemId, qty) {
  const cart = snapshot
  if (!cart.items.some((i) => i.id === itemId)) return
  const items = qty <= 0
    ? cart.items.filter((i) => i.id !== itemId)
    : cart.items.map((i) => (i.id === itemId ? { ...i, qty: Math.min(50, qty) } : i))
  save(items.length === 0 ? empty() : { ...cart, items })
}

export function clear() {
  save(empty())
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useCart() {
  return useSyncExternalStore(subscribe, load)
}
