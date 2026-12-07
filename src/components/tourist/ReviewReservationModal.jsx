import { useState } from 'react'
import Dialog from '../ui/Dialog.jsx'
import Input from '../forms/Input.jsx'
import Textarea from '../forms/Textarea.jsx'
import { extractApiError } from '../../lib/catalogApi.js'
import { formatDateReadable } from '../../lib/formatters.js'
import { createReservationReview } from '../../lib/reviewsApi.js'

const ratingLabels = {
  1: 'Muy mala',
  2: 'Regular',
  3: 'Buena',
  4: 'Muy buena',
  5: 'Excelente',
}

function StarSvg({ filled, className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? '0' : '1.4'}
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 0 0-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 0 0-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 0 0-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
    </svg>
  )
}

function ReviewReservationModal({ reservation, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const displayedRating = hoveredRating || rating

  async function handleSubmit(event) {
    event.preventDefault()

    if (rating < 1 || rating > 5) {
      setErrorMessage('Selecciona una calificación de 1 a 5 estrellas.')
      return
    }

    setSubmitting(true)
    setErrorMessage('')

    try {
      const created = await createReservationReview(reservation.id, {
        rating,
        title: title.trim() || null,
        comment: comment.trim() || null,
      })
      onSubmitted(created)
    } catch (error) {
      setErrorMessage(
        extractApiError(error, 'No se pudo publicar tu reseña. Inténtalo de nuevo.').message,
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      title="Calificar experiencia"
      size="md"
      onClose={() => {
        if (!submitting) onClose()
      }}
    >
      <div className="mt-3 rounded-xl border border-mist bg-canvas p-3.5 text-xs">
        <p className="font-bold text-ink">{reservation.experienceTitle}</p>
        <p className="mt-1 text-muted">
          Reserva <span className="font-mono font-semibold text-brand">{reservation.reservationCode}</span>
          {reservation.activityDate ? ` · ${formatDateReadable(reservation.activityDate)}` : ''}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold uppercase tracking-wide text-muted">
            Tu calificación *
          </legend>

          <div
            role="radiogroup"
            aria-label="Seleccionar calificación de 1 a 5 estrellas"
            onMouseLeave={() => setHoveredRating(0)}
            className="flex flex-wrap items-center gap-2"
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const isSelected = rating === value
              const isFilled = value <= displayedRating
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${value} ${value === 1 ? 'estrella' : 'estrellas'} — ${ratingLabels[value]}`}
                  onMouseEnter={() => setHoveredRating(value)}
                  onFocus={() => setHoveredRating(value)}
                  onBlur={() => setHoveredRating(0)}
                  onClick={() => {
                    setRating(value)
                    setErrorMessage('')
                  }}
                  className={`rounded-xl p-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    isFilled ? 'text-amber-500 scale-105' : 'text-mist hover:text-amber-400'
                  }`}
                >
                  <StarSvg filled={isFilled} />
                </button>
              )
            })}

            <span className="ml-1 text-xs font-bold text-ink">
              {displayedRating > 0
                ? `${displayedRating}/5 · ${ratingLabels[displayedRating]}`
                : 'Elige las estrellas'}
            </span>
          </div>
        </fieldset>

        <div>
          <label htmlFor="review-title" className="mb-1 block text-xs font-semibold text-muted">
            Título de tu reseña (opcional)
          </label>
          <Input
            id="review-title"
            size="sm"
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ej. Una experiencia inolvidable"
            className="bg-surface focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="review-comment" className="text-xs font-semibold text-muted">
              Cuéntanos cómo te fue (opcional)
            </label>
            <span className="text-[11px] text-muted tabular-nums">{comment.length}/2000</span>
          </div>
          <Textarea
            id="review-comment"
            size="sm"
            rows={4}
            maxLength={2000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Comparte detalles sobre el guía, la puntualidad, el lugar o recomendaciones para otros visitantes…"
            className="bg-surface focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-full border border-mist px-4 py-2 text-sm font-semibold text-ink transition hover:bg-canvas disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-50"
          >
            {submitting ? 'Publicando…' : 'Publicar reseña'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export default ReviewReservationModal
