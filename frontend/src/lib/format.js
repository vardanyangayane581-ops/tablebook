// Գումարներ և ամսաթվեր՝ հայերեն։ Անունները գրում ենք ձեռքով,
// քանի որ ոչ բոլոր բրաուզերներն ունեն հայերեն ամսաթվեր

export const WEEKDAYS = ['կիրակի', 'երկուշաբթի', 'երեքշաբթի', 'չորեքշաբթի', 'հինգշաբթի', 'ուրբաթ', 'շաբաթ']
export const WEEKDAYS_SHORT = ['Կիր', 'Երկ', 'Երք', 'Չրք', 'Հնգ', 'Ուրբ', 'Շբթ']
export const MONTHS = ['հունվարի', 'փետրվարի', 'մարտի', 'ապրիլի', 'մայիսի', 'հունիսի',
  'հուլիսի', 'օգոստոսի', 'սեպտեմբերի', 'հոկտեմբերի', 'նոյեմբերի', 'դեկտեմբերի']
export const MONTHS_SHORT = ['հուն', 'փետ', 'մար', 'ապր', 'մայ', 'հուն', 'հուլ', 'օգս', 'սեպ', 'հոկ', 'նոյ', 'դեկ']

export function money(n) {
  return Number(n).toLocaleString('en-US').replace(/,/g, ' ') + ' ֏'
}

export function parseDate(iso) {
  return new Date(iso + 'T00:00')
}

// «հինգշաբթի, 5 նոյեմբերի»
export function formatDate(iso) {
  const d = parseDate(iso)
  return WEEKDAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()]
}

// «հինգշաբթի, 5 նոյեմբերի 2026»
export function formatDateLong(iso) {
  return formatDate(iso) + ' ' + parseDate(iso).getFullYear()
}

// «5.11.2026»
export function shortDate(iso) {
  const d = parseDate(iso)
  return d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear()
}

// Թվային դաշտեր առանց վերև-ներքև սլաքների. միայն ամբողջ թվեր
export function digitsOnly(value) {
  return String(value).replace(/[^0-9]/g, '')
}

// Թիվ կետով (ստորակետը դառնում է կետ)
export function decimalOnly(value) {
  let v = String(value).replace(',', '.').replace(/[^0-9.]/g, '')
  const dot = v.indexOf('.')
  if (dot !== -1) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, '')
  return v
}

export const STATUS_TEXT = {
  pending: 'Սպասում է հաստատման',
  confirmed: 'Հաստատված է',
  rejected: 'Մերժված է',
  cancelled: 'Չեղարկված է',
}

export const CATEGORY_NAMES = {
  starter: 'Նախուտեստներ',
  salad: 'Աղցաններ',
  main: 'Հիմնական ուտեստներ',
  dessert: 'Աղանդեր',
  drink: 'Ըմպելիքներ',
}
export const CATEGORY_ORDER = ['starter', 'salad', 'main', 'dessert', 'drink']
