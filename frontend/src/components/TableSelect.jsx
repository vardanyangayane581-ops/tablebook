// Սեղանների ցանկ. փոքր սեղանները (հյուրերը չեն տեղավորվում) անջատված են
export default function TableSelect({ id, name = 'table_id', tables, value, guests, onChange, emptyText, describedBy, invalid }) {
  const g = Number(guests) || 1
  return (
    <select
      id={id}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-describedby={describedBy}
      aria-invalid={invalid ? 'true' : undefined}
      required
    >
      {tables.length === 0 && <option value="">{emptyText}</option>}
      {tables.map((t) => (
        <option key={t.id} value={String(t.id)} disabled={t.seats < g}>
          {t.name} · {t.seats} տեղ
        </option>
      ))}
    </select>
  )
}
