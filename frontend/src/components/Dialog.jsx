import { useEffect, useRef } from 'react'

// Բրաուզերի <dialog> պատուհանը՝ React-ի վիճակով։ open=true՝ բացել (showModal),
// onClose-ը կանչվում է փակելիս (Esc, «Չեղարկել», կամ ֆոնի վրա սեղմելիս, եթե closeOnBackdrop)
export default function Dialog({ open, onClose, className, labelledBy, closeOnBackdrop, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function onClick(event) {
    if (closeOnBackdrop && event.target === ref.current) onClose()
  }

  return (
    <dialog ref={ref} className={className} aria-labelledby={labelledBy} onClose={onClose} onClick={onClick}>
      {open ? children : null}
    </dialog>
  )
}
