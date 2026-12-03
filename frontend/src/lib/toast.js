// Փոքր ծանուցում էկրանի ներքևում։ toast("տեքստ") կարելի է կանչել ցանկացած տեղից,
// իսկ <Toast /> բաղադրիչը (App-ում) այն ցույց է տալիս

import { useSyncExternalStore } from 'react'

let state = { text: '', show: false, id: 0 }
let timer = null
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn()
}

export function toast(text) {
  state = { text, show: true, id: state.id + 1 }
  emit()
  clearTimeout(timer)
  timer = setTimeout(() => {
    state = { ...state, show: false }
    emit()
  }, 2200)
}

export function useToast() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => state
  )
}
