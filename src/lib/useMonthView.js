import { useState } from 'react'
import { currentLocale } from '../i18n/index.js'
import { capitalize } from './formatters.js'

// Mes visible de un calendario: año/mes, su nombre ("Diciembre de 2026") y navegación.
function useMonthView(initial) {
  const [view, setView] = useState(initial)
  const monthLabel = capitalize(
    new Intl.DateTimeFormat(currentLocale(), { month: 'long', year: 'numeric' }).format(
      new Date(view.year, view.month, 1),
    ),
  )

  function move(delta) {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  function goToday() {
    const today = new Date()
    setView({ year: today.getFullYear(), month: today.getMonth() })
  }

  return { view, monthLabel, move, goToday }
}

export default useMonthView
