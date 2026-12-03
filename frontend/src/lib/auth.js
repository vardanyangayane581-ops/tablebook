// Մուտք գործած հյուրը. AuthProvider-ը (components/AuthProvider.jsx) այն բերում է /api/me-ից,
// իսկ էջերը կարդում են useAuth()-ով

import { createContext, useContext } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

// user՝ undefined (դեռ բեռնվում է), null (մուտք չի գործել) կամ օգտատիրոջ տվյալները
export const AuthContext = createContext({
  user: undefined,
  setUser: () => {},
  refresh: async () => null,
  logout: async () => false,
})

export function useAuth() {
  return useContext(AuthContext)
}

// Մուտքից հետո վերադառնում ենք այն էջը, որտեղից եկել է հյուրը (?next=/book)։
// Թույլ ենք տալիս միայն մեր կայքի հասցեները, ոչ թե արտաքին կայքեր
export function safeNext(next) {
  return /^\/[a-z0-9-]*$/.test(next || '') ? next : '/'
}

export function useNextPage() {
  const [params] = useSearchParams()
  return safeNext(params.get('next'))
}

// «/login?next=/book» հասցեն ընթացիկ էջի համար
export function useLoginUrl() {
  const location = useLocation()
  return '/login?next=' + encodeURIComponent(location.pathname)
}
