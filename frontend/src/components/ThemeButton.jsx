import { useState } from 'react'

// Թեմայի փոխում՝ մուգի և բացի միջև։ Սկզբնական թեման կիրառվում է index.html-ում,
// դեռ էջը նկարելուց առաջ, որ գույները չթարթեն
export default function ThemeButton() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  )

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    setTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      // ընտրությունը չի պահպանվի, բայց թեման կփոխվի
    }
  }

  return (
    <button id="theme-btn" type="button" onClick={toggle}>
      {theme === 'dark' ? '☀️ Բաց թեմա' : '🌙 Մուգ թեմա'}
    </button>
  )
}
