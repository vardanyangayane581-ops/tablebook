import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Toast from './components/Toast.jsx'
import Home from './pages/Home.jsx'
import AuthPage from './pages/AuthPage.jsx'
import Restaurants from './pages/Restaurants.jsx'
import Restaurant from './pages/Restaurant.jsx'
import Book from './pages/Book.jsx'
import Cart from './pages/Cart.jsx'
import MyMenus from './pages/MyMenus.jsx'
import MyReservations from './pages/MyReservations.jsx'
import Events from './pages/Events.jsx'
import Contact from './pages/Contact.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import Admin from './pages/admin/Admin.jsx'
import NotFound from './pages/NotFound.jsx'

// Նոր էջ բացելիս վերադառնում ենք էջի սկիզբ (բացի #բաժին հղումներից)
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurant" element={<Restaurant />} />
        <Route path="/book" element={<Book />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/my-menus" element={<MyMenus />} />
        <Route path="/my-reservations" element={<MyReservations />} />
        <Route path="/events" element={<Events />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toast />
    </>
  )
}
