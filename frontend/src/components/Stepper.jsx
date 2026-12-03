import { useState } from 'react'
import { setQty } from '../lib/cart.js'
import { digitsOnly } from '../lib/format.js'

// Քանակ՝ − 2 +, իսկ թիվը կարելի է նաև ձեռքով գրել
export default function Stepper({ itemId, qty }) {
  const [draft, setDraft] = useState(null)

  // Դատարկ կամ 0 գրելու դեպքում վերադարձնում ենք նախորդ քանակը (հեռացնելու համար կա ✕ կոճակը)
  function commit() {
    if (draft === null) return
    const n = Number(draft)
    if (n >= 1) setQty(itemId, n)
    setDraft(null)
  }

  return (
    <div className="stepper">
      <button className="step-btn" type="button" aria-label="Պակասեցնել" onClick={() => setQty(itemId, qty - 1)}>−</button>
      <input
        className="step-value"
        type="text"
        inputMode="numeric"
        maxLength={2}
        autoComplete="off"
        aria-label="Քանակ"
        value={draft === null ? String(qty) : draft}
        onChange={(e) => setDraft(digitsOnly(e.target.value))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
      <button className="step-btn" type="button" aria-label="Ավելացնել" onClick={() => setQty(itemId, qty + 1)}>+</button>
    </div>
  )
}
