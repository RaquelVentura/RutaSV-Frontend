import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import useAdminSearch from '../../lib/useAdminSearch.js'
import SearchInput from '../ui/SearchInput.jsx'

// Listas donde el buscador del panel filtra en vivo.
const searchableRoutes = ['/admin/solicitudes', '/admin/usuarios', '/admin/operadores', '/admin/experiencias']

// Buscador del panel de administración. En las listas filtra en vivo (comparte ?q=
// con la lista); en las demás páginas lleva a solicitudes con el término.
function AdminSearch({ className = '' }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [urlQuery, setUrlQuery] = useAdminSearch()
  const [draft, setDraft] = useState('')
  const isSearchable = searchableRoutes.includes(pathname)

  function handleSubmit(event) {
    event.preventDefault()
    if (isSearchable) return
    const term = draft.trim()
    navigate(term ? `/admin/solicitudes?q=${encodeURIComponent(term)}` : '/admin/solicitudes')
    setDraft('')
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <SearchInput
        label={t('adminNav.search')}
        placeholder={t('adminNav.search')}
        value={isSearchable ? urlQuery : draft}
        onChange={(event) => (isSearchable ? setUrlQuery(event.target.value) : setDraft(event.target.value))}
      />
    </form>
  )
}

export default AdminSearch
