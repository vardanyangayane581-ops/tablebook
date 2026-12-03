// Սերվերի հետ աշխատանք։ Պատասխանը միշտ { ok, status, data } տեսքի է,
// որ էջերը կարողանան ցույց տալ սերվերի սխալները դաշտերի տակ

export async function getJSON(url, options) {
  const res = await fetch(url, options)
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

export function sendJSON(method, url, payload) {
  return getJSON(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
}

// Առաջին սխալի տեքստը (օր.՝ ծանուցման համար)
export function firstError(data, fallback) {
  const errors = (data && data.errors) || {}
  return errors.form || Object.values(errors)[0] || fallback
}
