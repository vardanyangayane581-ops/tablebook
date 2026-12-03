import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import usePage from '../lib/usePage.js'

export default function NotFound() {
  usePage('page-not-found', 'Էջը չի գտնվել · Tablebook')
  return (
    <div className="container">
      <Header />
      <main className="page-main narrow">
        <div className="empty">
          <p className="empty-emoji" aria-hidden="true">🍽️</p>
          <p>Այսպիսի էջ չկա։</p>
          <Link className="btn-pill primary" to="/">Գլխավոր էջ</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
