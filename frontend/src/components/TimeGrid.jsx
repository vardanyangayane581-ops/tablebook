import { visibleSlots } from '../lib/booking.js'

// Ժամերի գունավոր կոճակներ (radio)։ Անցած ժամերը չեն ցուցադրվում,
// իսկ սեղանի զբաղված ժամերը (մեկ այլ ամրագրումից 1 ժամից քիչ) անջատված են
export default function TimeGrid({ id, labelledBy, describedBy, date, busy, value, onChange }) {
  const slots = visibleSlots(date, busy)
  return (
    <div className="time-grid" id={id} role="radiogroup" aria-labelledby={labelledBy} aria-describedby={describedBy}>
      {slots.map(({ slot, blocked }) => (
        <label
          key={slot}
          className={'time-chip' + (blocked ? ' booked' : '')}
          title={blocked ? 'Այս սեղանն այդ ժամին ամրագրված է' : undefined}
        >
          <input
            type="radio"
            name="time"
            value={slot}
            disabled={blocked}
            checked={!blocked && slot === value}
            onChange={() => onChange(slot)}
          />
          <span>
            {slot}
            {blocked && <small>Ամրագրված</small>}
          </span>
        </label>
      ))}
      {slots.length === 0 && (
        <p className="time-empty">Այս օրվա համար ազատ ժամեր չկան։ Ընտրեք այլ օր։</p>
      )}
    </div>
  )
}
