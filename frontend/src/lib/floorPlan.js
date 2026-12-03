// Սրահի քարտեզի դասավորությունը։ Դիրքերը (x, y) սեղանի կենտրոնն են՝
// սրահի լայնության և բարձրության տոկոսներով (0–100)

// Սեղանը չի կարող դուրս գալ պատերից, պատուհանից և մուտքից
export const LIMITS = { minX: 8, maxX: 92, minY: 17, maxY: 82 }

// Սեղանի զբաղեցրած լայնությունը աթոռներով՝ սրահի լայնության տոկոսներով
const FOOTPRINT = { round: 17, square: 20, long: 23, longer: 28, banquet: 33 }
const GAP = 5

// Սեղանի ձևը՝ ըստ տեղերի քանակի
export function shapeOf(seats) {
  if (seats <= 2) return 'round'
  if (seats <= 4) return 'square'
  if (seats <= 6) return 'long'
  if (seats <= 8) return 'longer'
  return 'banquet'
}

// Դեռ չդասավորված սեղանները շարում ենք տողերով՝ ըստ իրենց լայնության, որ իրար վրա չընկնեն
export function autoLayout(tables) {
  const width = LIMITS.maxX - LIMITS.minX
  const rows = [[]]
  let used = 0
  for (const t of tables) {
    const w = FOOTPRINT[shapeOf(t.seats)]
    if (rows[rows.length - 1].length > 0 && used + GAP + w > width) {
      rows.push([])
      used = 0
    }
    used += (rows[rows.length - 1].length > 0 ? GAP : 0) + w
    rows[rows.length - 1].push({ id: t.id, w })
  }

  const out = []
  rows.forEach((row, r) => {
    const total = row.reduce((sum, item) => sum + item.w, 0) + GAP * (row.length - 1)
    let x = 50 - total / 2
    const y = LIMITS.minY + 6 + ((r + 0.5) / rows.length) * (LIMITS.maxY - LIMITS.minY - 6)
    for (const item of row) {
      out.push({ id: item.id, x: Math.round(x + item.w / 2), y: Math.round(y) })
      x += item.w + GAP
    }
  })
  return out
}

// Յուրաքանչյուր սեղանի դիրքը. ձեռքով տեղաշարժվածը (overrides), պահպանվածը (t.x, t.y) կամ ավտոմատը
export function layoutOf(tables, overrides = {}) {
  const auto = autoLayout(tables)
  const out = {}
  tables.forEach((t, i) => {
    if (overrides[t.id]) out[t.id] = overrides[t.id]
    else if (t.x !== null && t.x !== undefined && t.y !== null && t.y !== undefined) out[t.id] = { x: t.x, y: t.y }
    else out[t.id] = { x: auto[i].x, y: auto[i].y }
  })
  return out
}

// Սերվերին ուղարկելու համար՝ կլորացված դիրքեր
export function positionsList(tables, overrides) {
  const layout = layoutOf(tables, overrides)
  return Object.keys(layout).map((id) => ({
    id: Number(id),
    x: Math.round(layout[id].x * 10) / 10,
    y: Math.round(layout[id].y * 10) / 10,
  }))
}
