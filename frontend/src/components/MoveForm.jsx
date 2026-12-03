import { useState } from 'react'
import TimeGrid from './TimeGrid.jsx'
import TableSelect from './TableSelect.jsx'
import { MESSAGES } from '@shared/validation.mjs'
import { dateLimits, effectiveTable, effectiveTime, startDate, useAvailability } from '../lib/booking.js'

// Ամրագրման ժամի փոփոխության ձևը (պատուհանում)։ Օգտագործվում է «Իմ ամրագրումները» էջում
// և ադմին վահանակում։ Անցած ժամերը չեն երևում, սեղանի զբաղված ժամերը անջատված են։
// entry՝ փոխվող ամրագրումը, withTable՝ սեղանով է (մենյուով պատվերը սեղան չունի),
// prefix՝ սխալների id-ների նախածանցը, onSave(payload)՝ վերադարձնում է սխալները կամ null
export default function MoveForm({ entry, withTable, prefix, className, intro, onSave, onCancel }) {
  const [date, setDate] = useState(() => startDate(entry.date))
  const [tableId, setTableId] = useState(entry.table_id ? String(entry.table_id) : '')
  const [time, setTime] = useState(entry.time || '')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const { tables, busy: busyMap } = useAvailability({ date, exclude: withTable ? entry.id : '' })
  const table = withTable ? effectiveTable(tables, tableId, entry.guests) : ''
  const busyTimes = withTable ? busyMap[table] || [] : []
  const chosenTime = effectiveTime(date, busyTimes, time)
  const limits = dateLimits()

  async function onSubmit(event) {
    event.preventDefault()
    if (!chosenTime) return setErrors({ time: MESSAGES.timeEmpty })
    setBusy(true)
    const payload = { date, time: chosenTime }
    if (withTable) payload.table_id = table
    const result = await onSave(payload)
    setBusy(false)
    if (result) setErrors(result)
  }

  return (
    <form className={className} noValidate onSubmit={onSubmit}>
      {intro}
      <div className="field-row">
        <div className="field">
          <label htmlFor={prefix + 'date'}>Օր</label>
          <input id={prefix + 'date'} name="date" type="date" min={limits.min} max={limits.max} value={date}
            onChange={(e) => setDate(e.target.value)} required />
          <p className="field-error" id={prefix + 'date-error'}>{errors.date}</p>
        </div>
        {withTable && (
          <div className="field">
            <label htmlFor={prefix + 'table'}>Սեղան</label>
            <TableSelect id={prefix + 'table'} tables={tables} value={table} guests={entry.guests}
              onChange={setTableId} emptyText="Ազատ սեղաններ չկան" />
            <p className="field-error" id={prefix + 'table_id-error'}>{errors.table_id}</p>
          </div>
        )}
      </div>
      <div className="field">
        <span className="field-label" id={prefix + 'time-label'}>Ժամ</span>
        <TimeGrid id={prefix + 'time'} labelledBy={prefix + 'time-label'} date={date} busy={busyTimes} value={chosenTime} onChange={setTime} />
        <p className="time-legend"><span className="dot free" /> ազատ <span className="dot busy" /> ամրագրված</p>
        <p className="field-error" id={prefix + 'time-error'}>{errors.time}</p>
      </div>
      <p className="field-error" id={prefix + 'form-error'} role="alert">{errors.form}</p>
      <div className="dialog-actions">
        <button className="btn-pill ghost" type="button" onClick={onCancel}>Չեղարկել</button>
        <button className="btn-pill primary" type="submit" disabled={busy}>Պահպանել</button>
      </div>
    </form>
  )
}
