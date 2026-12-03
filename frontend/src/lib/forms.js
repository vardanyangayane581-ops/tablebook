// Ձևերի օգնականներ

// Կենտրոնանում ենք առաջին սխալ դաշտի վրա (ձևի հերթականությամբ)
export function focusFirstError(form, errors) {
  if (!form) return
  for (const el of form.elements) {
    if (el.name && errors[el.name] && typeof el.focus === 'function' && el.type !== 'radio') {
      el.focus()
      return
    }
  }
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}

// Դաշտի հատկանիշները սխալի դեպքում
export function invalid(errors, name) {
  return errors[name] ? 'true' : undefined
}

// Ձևի տվյալները օբյեկտի տեսքով (ինչպես նախկին Object.fromEntries(new FormData(form)))
export function formValues(form) {
  return Object.fromEntries(new FormData(form))
}

// Սխալների օբյեկտը առանց մեկ դաշտի (երբ օգտատերը ուղղում է այն)
export function withoutKey(obj, key) {
  const copy = { ...obj }
  delete copy[key]
  return copy
}
