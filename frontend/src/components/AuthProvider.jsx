import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from '../lib/auth.js'
import { getJSON } from '../lib/api.js'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)

  const refresh = useCallback(async () => {
    try {
      const res = await getJSON('/api/me')
      const next = res.data.user || null
      setUser(next)
      return next
    } catch {
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    getJSON('/api/me')
      .then((res) => setUser(res.data.user || null))
      .catch(() => setUser(null))
  }, [])

  // Դուրս գալ՝ սերվերը ջնջում է սեսիան։ Վերադարձնում է true, եթե հաջողվեց
  const logout = useCallback(async () => {
    try {
      const res = await fetch('/api/logout', { method: 'POST' })
      if (res.ok) {
        setUser(null)
        return true
      }
    } catch {
      // սերվերը հասանելի չէ
    }
    return false
  }, [])

  const value = useMemo(() => ({ user, setUser, refresh, logout }), [user, refresh, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
