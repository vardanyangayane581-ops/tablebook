import { REGIONS, regionTitle } from '@shared/regions.mjs'

// Ռեստորանների <option>-ները՝ խմբավորված ըստ մարզի
export default function RestaurantOptions({ restaurants }) {
  return REGIONS.map((region) => {
    const list = restaurants.filter((r) => r.region === region.id)
    if (list.length === 0) return null
    return (
      <optgroup key={region.id} label={regionTitle(region)}>
        {list.map((r) => (
          <option key={r.id} value={String(r.id)}>{r.name} · {r.city}</option>
        ))}
      </optgroup>
    )
  })
}
