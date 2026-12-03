import Header from '../components/Header.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import usePage from '../lib/usePage.js'
import useSite from '../lib/useSite.js'

export default function Contact() {
  usePage('page-contact', 'Կապ · Tablebook')
  // Հեռախոսն ու էլ. փոստը վերցնում ենք կայքի կարգավորումներից (ադմինը կարող է փոխել)
  const site = useSite() || {}
  const phone = site.contact_phone || '+374 10 00 00 00'
  const email = site.contact_email || 'hello@tablebook.example'

  return (
    <div className="container">
      <Header current="contact" />

      <main className="page-main">
        <div className="page-intro">
          <span className="eyebrow">💬 Մենք միշտ կապի մեջ ենք</span>
          <h1>Կապվեք մեզ հետ</h1>
          <p>Հարցեր ունե՞ք ամրագրման, ճաշացանկի կամ վճարման մասին։ Զանգահարեք, գրեք կամ հետևեք մեզ սոցիալական ցանցերում։</p>
        </div>

        <ul className="contact-grid">
          <li>
            <a className="card contact-card" id="c-phone" href={'tel:' + phone.replace(/[^+\d]/g, '')}>
              <span className="contact-icon" aria-hidden="true">📞</span>
              <span className="contact-label">Հեռախոս</span>
              <span className="contact-value" id="c-phone-value">{phone}</span>
              <span className="contact-note">Երկ–Կիր, 10:00–22:00</span>
            </a>
          </li>
          <li>
            <a className="card contact-card" id="c-email" href={'mailto:' + email}>
              <span className="contact-icon" aria-hidden="true">✉️</span>
              <span className="contact-label">Էլ. փոստ</span>
              <span className="contact-value" id="c-email-value">{email}</span>
              <span className="contact-note">Պատասխանում ենք 24 ժամվա ընթացքում</span>
            </a>
          </li>
          <li>
            <a className="card contact-card" href="https://facebook.com/tablebook.example" target="_blank" rel="noopener">
              <span className="contact-icon fb" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z" /></svg>
              </span>
              <span className="contact-label">Facebook</span>
              <span className="contact-value">facebook.com/tablebook.example</span>
              <span className="contact-note">Նորություններ և ակցիաներ</span>
            </a>
          </li>
          <li>
            <a className="card contact-card" href="https://instagram.com/tablebook.example" target="_blank" rel="noopener">
              <span className="contact-icon ig" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
                </svg>
              </span>
              <span className="contact-label">Instagram</span>
              <span className="contact-value">@tablebook.example</span>
              <span className="contact-note">Ուտեստների և ռեստորանների լուսանկարներ</span>
            </a>
          </li>
        </ul>

        <p className="muted contact-disclaimer">Էջի բոլոր կոնտակտային տվյալները օրինակային են։</p>
      </main>

      <SiteFooter />
    </div>
  )
}
