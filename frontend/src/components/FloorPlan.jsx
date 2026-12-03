import { useRef, useState } from 'react'
import { LIMITS, layoutOf, shapeOf } from '../lib/floorPlan.js'

// Սրահի քարտեզ՝ սեղանները իրենց տեղերում, աթոռներով։
// Ամրագրման էջում հյուրը սեղմում է սեղանի վրա, իսկ ադմին վահանակում սեղանները քաշում և դասավորում են։
// Դիրքերը (x, y) սեղանի կենտրոնն են՝ սրահի լայնության և բարձրության տոկոսներով (0–100)

const HINTS = {
  free: 'ազատ է',
  selected: 'ընտրված է',
  busy: 'այդ ժամին զբաղված է',
  small: 'փոքր է հյուրերի համար',
  hidden: 'թաքցված է',
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

// Աթոռների դիրքերը սեղանի շուրջ՝ սեղանի չափի տոկոսներով
function chairSpots(shape, seats) {
  const spots = []
  if (shape === 'round') {
    for (let i = 0; i < seats; i++) {
      const a = Math.PI + (i * 2 * Math.PI) / seats
      spots.push([50 + 72 * Math.cos(a), 50 + 72 * Math.sin(a)])
    }
  } else if (shape === 'square') {
    const sides = [[50, -24], [124, 50], [50, 124], [-24, 50]]
    for (let i = 0; i < seats; i++) spots.push(sides[i])
  } else {
    const top = Math.ceil(seats / 2)
    const bottom = seats - top
    for (let i = 0; i < top; i++) spots.push([((i + 0.5) / top) * 100, -26])
    for (let i = 0; i < bottom; i++) spots.push([((i + 0.5) / bottom) * 100, 126])
  }
  return spots
}

// «Սեղան 3 · բազմոց» → «3»
function shortName(name) {
  const first = String(name).split('·')[0].trim().replace(/^Սեղան\s*/i, '')
  return first.length > 0 && first.length <= 4 ? first : '🪑'
}

// tables՝ սերվերից, stateOf(table)՝ "free" | "selected" | "busy" | "small" | "hidden"։
// editable՝ ադմինի համար. overrides-ը և onMove(id, pos)-ը տալիս է ծնող բաղադրիչը։
// onSelect(id)՝ ամրագրման էջի համար
export default function FloorPlan({ id, tables, stateOf, emptyText, editable, overrides, onMove, onSelect }) {
  const hallRef = useRef(null)
  const [drag, setDrag] = useState(null)
  const layout = layoutOf(tables, overrides)

  function startDrag(event, t) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.focus()
    const pos = layout[t.id]
    setDrag({ id: t.id, px: event.clientX, py: event.clientY, x: pos.x, y: pos.y, moved: false })
  }

  function moveDrag(event, t) {
    if (!drag || drag.id !== t.id) return
    const box = hallRef.current.getBoundingClientRect()
    const pos = {
      x: clamp(drag.x + ((event.clientX - drag.px) / box.width) * 100, LIMITS.minX, LIMITS.maxX),
      y: clamp(drag.y + ((event.clientY - drag.py) / box.height) * 100, LIMITS.minY, LIMITS.maxY),
    }
    if (pos.x !== layout[t.id].x || pos.y !== layout[t.id].y) {
      onMove(t.id, pos)
      if (!drag.moved) setDrag({ ...drag, moved: true })
    }
  }

  function stopDrag() {
    setDrag(null)
  }

  // Ստեղնաշարով՝ սլաքներով (Shift-ով՝ ավելի մեծ քայլ)
  function onKeyDown(event, t) {
    const step = event.shiftKey ? 5 : 1
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
    if (!delta) return
    event.preventDefault()
    const pos = layout[t.id]
    onMove(t.id, {
      x: clamp(pos.x + delta[0], LIMITS.minX, LIMITS.maxX),
      y: clamp(pos.y + delta[1], LIMITS.minY, LIMITS.maxY),
    })
  }

  return (
    <div id={id} className="floor-plan" aria-label={editable ? undefined : 'Սրահի քարտեզ'}>
      <div ref={hallRef} className={'fp-hall' + (editable ? ' editable' : '')}>
        <div className="fp-windows">Պատուհաններ</div>
        <div className="fp-door">Մուտք</div>
        <p className="fp-empty" hidden={tables.length > 0}>{emptyText || ''}</p>

        {tables.map((t) => {
          const state = stateOf ? stateOf(t) : 'free'
          const shape = shapeOf(t.seats)
          const pos = layout[t.id]
          const hint = HINTS[state]
          const title = t.name + ' · ' + t.seats + ' տեղ' + (hint ? ' · ' + hint : '')
          const className = 'fp-table ' + shape + ' is-' + state + (drag && drag.id === t.id ? ' dragging' : '')
          const style = { left: pos.x + '%', top: pos.y + '%' }
          const inner = (
            <>
              <span className="fp-label">
                {shortName(t.name)}
                <small>{t.seats} տեղ</small>
              </span>
              {chairSpots(shape, Math.min(t.seats, 12)).map((spot, i) => (
                <span key={i} className="fp-chair" style={{ left: spot[0] + '%', top: spot[1] + '%' }} />
              ))}
            </>
          )

          if (editable) {
            return (
              <div
                key={t.id}
                className={className}
                style={style}
                data-id={t.id}
                title={title}
                aria-label={title}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => startDrag(e, t)}
                onPointerMove={(e) => moveDrag(e, t)}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onKeyDown={(e) => onKeyDown(e, t)}
              >
                {inner}
              </div>
            )
          }
          return (
            <button
              key={t.id}
              type="button"
              className={className}
              style={style}
              data-id={t.id}
              title={title}
              aria-label={title}
              aria-pressed={state === 'selected' ? 'true' : 'false'}
              disabled={state === 'busy' || state === 'small'}
              onClick={() => onSelect && onSelect(t.id)}
            >
              {inner}
            </button>
          )
        })}
      </div>
    </div>
  )
}
