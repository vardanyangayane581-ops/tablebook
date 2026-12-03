import { useEffect, useState } from 'react'
import { getJSON } from './api.js'

// Կայքի տեքստերը և կոնտակտները (ադմինը կարող է փոխել)
export default function useSite() {
  const [settings, setSettings] = useState(null)
  useEffect(() => {
    getJSON('/api/site')
      .then((res) => setSettings(res.data.settings || {}))
      .catch(() => setSettings({}))
  }, [])
  return settings
}
