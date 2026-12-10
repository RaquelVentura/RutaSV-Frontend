import { useId, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import usePanelSearch from '../../lib/usePanelSearch.js'
import Icon from '../ui/Icon.jsx'
import SearchInput from '../ui/SearchInput.jsx'

// Buscador de los paneles (admin y operador): al escribir propone ir a una sección
// o buscar el término en cualquiera de las listas (`sections` con `searchable`).
// En la lista abierta filtra en vivo (comparte ?q= con el buscador de la lista).
// Enter elige la opción resaltada.
function PanelSearch({ sections, label, className = '' }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const listboxId = useId()
  const [urlQuery, setUrlQuery] = usePanelSearch()
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const lists = sections.filter((section) => section.searchable)
  const currentList = lists.find((list) => list.to === pathname)
  const value = currentList ? urlQuery : draft
  const term = value.trim()

  const sectionMatches = term
    ? sections.filter((section) => section.label.toLowerCase().includes(term.toLowerCase()))
    : []
  const orderedLists = currentList ? [currentList, ...lists.filter((list) => list !== currentList)] : lists
  const options = term
    ? [
        ...sectionMatches.map((section) => ({
          id: `go-${section.key}`,
          icon: section.icon,
          label: t('panelSearch.goTo', { section: section.label }),
          to: section.to,
        })),
        ...orderedLists.map((list) => ({
          id: `search-${list.key}`,
          icon: 'search',
          label: t('panelSearch.searchIn', { term, section: list.label }),
          to: `${list.to}?q=${encodeURIComponent(term)}`,
          isCurrent: list === currentList,
        })),
      ]
    : []
  const showOptions = open && options.length > 0

  function handleChange(event) {
    if (currentList) setUrlQuery(event.target.value)
    else setDraft(event.target.value)
    setOpen(true)
    setActive(0)
  }

  function choose(option) {
    setOpen(false)
    if (!option || option.isCurrent) return
    navigate(option.to)
    setDraft('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!term) return
    choose(options[active] ?? options[0])
  }

  function handleKeyDown(event) {
    if (!showOptions) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % options.length)
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={`relative ${className}`.trim()}>
      <SearchInput
        label={label}
        placeholder={label}
        value={value}
        onChange={handleChange}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        aria-controls={listboxId}
        aria-expanded={showOptions}
        aria-activedescendant={showOptions ? `${listboxId}-${options[active]?.id}` : undefined}
        autoComplete="off"
      />
      {showOptions && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={t('panelSearch.suggestions')}
          className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-mist bg-surface py-1 shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={option.id}
              id={`${listboxId}-${option.id}`}
              role="option"
              aria-selected={index === active}
              // mousedown para que el clic llegue antes de que el campo pierda el foco
              onMouseDown={(event) => {
                event.preventDefault()
                choose(option)
              }}
              onMouseEnter={() => setActive(index)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm ${
                index === active ? 'bg-info-soft text-brand' : 'text-ink'
              }`}
            >
              <Icon name={option.icon} className="h-4 w-4 shrink-0 text-muted" />
              <span className="truncate">{option.label}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}

export default PanelSearch
