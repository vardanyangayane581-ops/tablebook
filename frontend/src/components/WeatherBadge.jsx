import { useEffect, useState } from 'react'

// Ընթացիկ հարցումը։ StrictMode-ը dev-ում useEffect-ը երկու անգամ է կանչում,
// և երկրորդ կանչը օգտագործում է նույն հարցումը, ոչ թե նորն է ուղարկում
let pendingRequest = null

function loadWeather() {
  if (!pendingRequest) {
    // Դիմում ենք միայն մեր սերվերին, ոչ թե ուղիղ Open-Meteo-ին
    pendingRequest = fetch('/api/weather')
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        return res.json()
      })
      .then((data) => {
        if (typeof data.temperature !== 'number' || !data.text) throw new Error('bad data')
        return data
      })
      .finally(() => { pendingRequest = null })
  }
  return pendingRequest
}

// Երևանի եղանակը մեր սերվերից (/api/weather)։ Սխալի դեպքում ոչինչ չի ցույց տալիս
export default function WeatherBadge() {
  const [weather, setWeather] = useState(null)
  const [status, setStatus] = useState('loading')

  // Էջը բացվելիս մեկ անգամ ենք բերում եղանակը
  useEffect(() => {
    let active = true
    loadWeather()
      .then((data) => {
        if (!active) return
        setWeather(data)
        setStatus('ready')
      })
      .catch(() => active && setStatus('error'))
    return () => { active = false }
  }, [])

  if (status === 'loading') return <p className="weather-badge">Եղանակը բեռնվում է…</p>
  // Եղանակը լրացուցիչ տեղեկություն է, սխալի դեպքում բլոկը պարզապես չկա
  if (status === 'error') return null

  return (
    <p className="weather-badge">
      <span>Երևան՝ {weather.temperature}°C, {weather.text}</span>
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Եղանակ՝ Open-Meteo</a>
    </p>
  )
}
