import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

const tones = {
  error: 'border-danger/30 bg-danger-soft text-danger',
  warning: 'border-amber-300 bg-amber-50 text-amber-950',
  success: 'border-success/30 bg-success-soft text-success',
}

const stackId = 'floating-notices'

// Todos los avisos comparten una misma pila fija arriba a la derecha: si hay varios
// salen uno debajo del otro en lugar de taparse.
function getStack() {
  let stack = document.getElementById(stackId)
  if (!stack) {
    stack = document.createElement('div')
    stack.id = stackId
    stack.className =
      'pointer-events-none fixed right-4 top-20 z-[70] flex w-[min(28rem,calc(100vw-2rem))] flex-col gap-3'
    document.body.appendChild(stack)
  }
  return stack
}

// Aviso emergente: se ve estés donde estés en la página y desaparece solo a los pocos
// segundos o al cerrarlo con la ×.
function FloatingNotice({ tone = 'error', duration = 6000, children }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), duration)
    return () => clearTimeout(timer)
  }, [duration])

  if (!visible) return null

  return createPortal(
    <div
      role={tone === 'success' ? 'status' : 'alert'}
      className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 text-sm shadow-lg ${tones[tone]}`}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label={t('common.closeNotice')}
        className="shrink-0 rounded-full px-1 text-lg leading-none opacity-70 transition hover:opacity-100"
      >
        ×
      </button>
    </div>,
    getStack(),
  )
}

export default FloatingNotice
