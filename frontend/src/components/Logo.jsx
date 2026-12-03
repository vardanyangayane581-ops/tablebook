import { Link } from 'react-router-dom'

// Լոգո՝ սուրճի բաժակ
export default function Logo() {
  return (
    <Link className="logo" to="/">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="20" className="f-accent" />
        <path d="M11 16h15v6a7.5 7.5 0 0 1-15 0z" className="f-surface" />
        <path d="M26 18h2a3 3 0 0 1 0 6h-2.4" fill="none" className="s-surface" strokeWidth="2" />
        <rect x="9" y="29" width="19" height="2.4" rx="1.2" className="f-warm" />
      </svg>
      Tablebook
    </Link>
  )
}
