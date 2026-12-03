// Օր + սեղան + ժամ ընտրության ընդհանուր տրամաբանությունը։
// Օգտագործվում է ամրագրման էջում, «Իմ ամրագրումները» էջում, զամբյուղում և ադմին վահանակում

import { useEffect, useState } from 'react'
import { BOOKING, TIME_SLOTS, isTooSoon, localDate, addDays, toMinutes } from '@shared/validation.mjs'

// Ամրագրման օրվա սահմանները՝ այսօրվանից մինչև 60 օր հետո
export function dateLimits() {
  const now = new Date()
  return { min: localDate(now), max: localDate(addDays(now, BOOKING.maxDaysAhead)) }
}

// Եթե տրված օրն արդեն անցել է, վերցնում ենք այսօրը
export function startDate(date) {
  const { min } = dateLimits()
  return date && date >= min ? date : min
}

// Ժամը զբաղված է, եթե նույն սեղանին մեկ այլ ամրագրում կա 1 ժամից ավելի մոտ
export function isBlocked(slot, busy) {
  return (busy || []).some((t) => Math.abs(toMinutes(t) - toMinutes(slot)) < BOOKING.tableGapMinutes)
}

// Ցուցադրվող ժամերը. այսօրվա համար՝ միայն ներկա պահից առնվազն 30 րոպե հետո
export function visibleSlots(date, busy) {
  const now = new Date()
  return TIME_SLOTS
    .filter((slot) => !isTooSoon(date, slot, now))
    .map((slot) => ({ slot, blocked: isBlocked(slot, busy) }))
}

// Ընտրված ժամը հաշվի է առնվում միայն, եթե այն երևում է և զբաղված չէ
export function effectiveTime(date, busy, time) {
  return visibleSlots(date, busy).some((s) => s.slot === time && !s.blocked) ? time : ''
}

// Ընտրված սեղանը, եթե այն կա և հյուրերը տեղավորվում են, այլապես առաջին հարմար սեղանը
export function effectiveTable(tables, tableId, guests) {
  const g = Number(guests) || 1
  const keep = tables.some((t) => String(t.id) === String(tableId) && t.seats >= g)
  if (keep) return String(tableId)
  const first = tables.find((t) => t.seats >= g)
  return first ? String(first.id) : ''
}

// Սեղանները և նրանց զբաղված ժամերը տվյալ օրվա համար (սերվերից)։
// restaurant՝ որի սեղաններն են պետք, exclude՝ փոխվող ամրագրումը (նրա ժամը զբաղված չի համարվում)
export function useAvailability({ date, restaurant, exclude, enabled = true }) {
  const [state, setState] = useState({ tables: [], busy: {}, key: '' })
  const key = [date, restaurant || '', exclude || ''].join('|')

  useEffect(() => {
    if (!enabled || !date) return
    let cancelled = false
    const query = '?date=' + encodeURIComponent(date) +
      (exclude ? '&exclude=' + encodeURIComponent(exclude) : '') +
      (restaurant ? '&restaurant=' + encodeURIComponent(restaurant) : '')
    fetch('/api/availability' + query)
      .then((res) => (res.ok ? res.json() : { tables: [], busy: {} }))
      .catch(() => ({ tables: [], busy: {} }))
      .then((body) => {
        if (!cancelled) setState({ tables: body.tables || [], busy: body.busy || {}, key })
      })
    return () => {
      cancelled = true
    }
  }, [date, restaurant, exclude, enabled, key])

  // Մինչև նոր պատասխանը ցույց ենք տալիս նախորդը, որ էջը չթարթի
  return { tables: state.tables, busy: state.busy, loaded: state.key === key }
}
