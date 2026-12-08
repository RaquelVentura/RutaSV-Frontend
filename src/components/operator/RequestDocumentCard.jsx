import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Pill from '../ui/Pill.jsx'
import {
  DocumentTypeLabels,
  OperatorRequestDocumentType,
  resolveDocumentImageUrl,
} from '../../lib/operatorRequests.js'

// owner: lo ve quien envió la solicitud; admin: lo ve el administrador
const missingPreviewKey = {
  owner: 'requestDoc.missingOwner',
  admin: 'requestDoc.missingAdmin',
}

// Documento de una solicitud de operador (DUI, fotos, enlace de redes) con vista previa ampliable.
// Lo usan el panel del administrador y la vista «Mi solicitud» del solicitante.
function RequestDocumentCard({ document, onPreview, viewer = 'admin' }) {
  const { t } = useTranslation()
  const [imageError, setImageError] = useState(false)
  const typeKey = String(document.type || 'OTRO').toUpperCase()
  const label = DocumentTypeLabels[typeKey] || typeKey
  const reference = document.objectKey || document.url || t('requestDoc.attached')
  const isSocialLink = typeKey === OperatorRequestDocumentType.ENLACE_REDES
  const imageUrl = resolveDocumentImageUrl(document)

  return (
    <div className="flex flex-col justify-between rounded-xl border border-mist bg-canvas p-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink">{label}</span>
          <Pill tone="info">{typeKey}</Pill>
        </div>

        {isSocialLink && document.url ? (
          <a
            href={document.url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 block truncate text-xs font-semibold text-brand hover:underline"
          >
            {document.url}
          </a>
        ) : imageUrl && !imageError ? (
          <div className="mt-3 overflow-hidden rounded-lg border border-mist bg-white">
            <button
              type="button"
              onClick={() => onPreview?.({ label, imageUrl, reference })}
              className="group relative block w-full text-left focus:outline-none"
              title={t('requestDoc.zoomHint')}
            >
              <img
                src={imageUrl}
                alt={label}
                onError={() => setImageError(true)}
                className="h-44 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span className="absolute right-2 bottom-2 rounded-md bg-black/65 px-2 py-1 text-[11px] font-semibold text-white">
                {t('requestDoc.zoom')}
              </span>
            </button>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-mist bg-white/70 p-3 text-xs text-muted">
            {t(missingPreviewKey[viewer])}
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="truncate text-xs text-muted" title={reference}>
          {reference}
        </p>
        {imageUrl && !imageError && (
          <a
            href={imageUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 text-xs font-semibold text-brand hover:underline"
          >
            {t('requestDoc.open')}
          </a>
        )}
      </div>
    </div>
  )
}

export default RequestDocumentCard
