import { useEffect } from 'react'

// Յուրաքանչյուր էջ ունի իր body դասը (page-login, page-cart, ...), որից կախված են
// ֆոնային նկարներն ու վերնագրի գույները style.css-ում, և իր վերնագիրը բրաուզերի ներդիրում
export default function usePage(bodyClass, title) {
  useEffect(() => {
    document.body.className = bodyClass
    return () => {
      document.body.className = ''
    }
  }, [bodyClass])

  useEffect(() => {
    if (title) document.title = title
  }, [title])
}
