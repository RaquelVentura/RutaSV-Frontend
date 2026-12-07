import { useState } from 'react'
import { difficultyLabels } from '../../lib/formatters.js'

// '' significa sin límite. Los botones dan la vuelta: "−" desde "Todos" empieza por el mayor.
const priceSteps = ['', 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200]
const maxPeople = 10

const labelClass = 'mb-1 block text-xs font-semibold text-ink'
const fieldClass =
  'h-10 w-full rounded-xl border border-mist bg-surface px-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30'
const stepClass =
  'flex h-full w-10 shrink-0 items-center justify-center text-xl font-bold text-brand hover:bg-canvas disabled:text-mist focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40'

function Stepper({ label, value, onLess, onMore, lessDisabled, moreDisabled }) {
  const name = label.toLowerCase()
  return (
    <div role="group" aria-label={label}>
      <span className={labelClass}>{label}</span>
      <div className="flex h-10 items-center overflow-hidden rounded-xl border border-mist bg-surface">
        <button type="button" onClick={onLess} disabled={lessDisabled} aria-label={`Menos ${name}`} className={stepClass}>
          −
        </button>
        <output className="flex-1 text-center text-sm font-semibold text-ink">{value}</output>
        <button type="button" onClick={onMore} disabled={moreDisabled} aria-label={`Más ${name}`} className={stepClass}>
          +
        </button>
      </div>
    </div>
  )
}

// Filtros del explorador en teléfono y tablet: compactos y se aplican al instante.
function MobileFilters({ filters, departments, categories, onChange, onClear }) {
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const people = Number(filters.people)

  function movePrice(direction) {
    const current = filters.priceMax === '' ? '' : Number(filters.priceMax)
    let index = priceSteps.indexOf(current)
    // Un precio puesto en computadora puede no ser uno de los pasos.
    if (index === -1) index = priceSteps.findIndex((step) => step > current) - (direction > 0 ? 1 : 0)
    else index += direction
    onChange({ priceMax: priceSteps[(index + priceSteps.length) % priceSteps.length] })
  }

  function toggleCategory(id) {
    onChange({
      categories: filters.categories.includes(id)
        ? filters.categories.filter((item) => item !== id)
        : [...filters.categories, id],
    })
  }

  const selectedNames = categories.filter((cat) => filters.categories.includes(cat.id)).map((cat) => cat.name)
  const hasFilters =
    filters.zone !== '' ||
    filters.difficulty !== '' ||
    filters.priceMin !== '' ||
    filters.priceMax !== '' ||
    filters.categories.length > 0

  return (
    <section aria-label="Filtros" className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-mist bg-surface p-3">
      <div>
        <label htmlFor="mobile-zone" className={labelClass}>
          Zona
        </label>
        <select id="mobile-zone" value={filters.zone} onChange={(event) => onChange({ zone: event.target.value })} className={fieldClass}>
          <option value="">Todo el país</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="mobile-difficulty" className={labelClass}>
          Dificultad
        </label>
        <select
          id="mobile-difficulty"
          value={filters.difficulty}
          onChange={(event) => onChange({ difficulty: event.target.value })}
          className={fieldClass}
        >
          <option value="">Cualquiera</option>
          {Object.entries(difficultyLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <Stepper
        label="Personas"
        value={people}
        onLess={() => onChange({ people: people - 1 })}
        onMore={() => onChange({ people: people + 1 })}
        lessDisabled={people <= 1}
        moreDisabled={people >= maxPeople}
      />
      <Stepper
        label="Precio máximo"
        value={filters.priceMax === '' ? 'Todos' : `$${filters.priceMax}`}
        onLess={() => movePrice(-1)}
        onMore={() => movePrice(1)}
      />

      {categories.length > 0 && (
        <div className="relative col-span-2">
          <button
            type="button"
            onClick={() => setCategoriesOpen((open) => !open)}
            aria-expanded={categoriesOpen}
            className={`${fieldClass} flex items-center justify-between gap-2 px-3 text-left`}
          >
            <span className="truncate">
              Categoría: {selectedNames.length > 0 ? selectedNames.join(', ') : 'Todas'}
            </span>
            <span aria-hidden="true">{categoriesOpen ? '▴' : '▾'}</span>
          </button>
          {categoriesOpen && (
            <div className="absolute inset-x-0 z-30 mt-1 rounded-xl border border-mist bg-surface p-3 shadow-lg">
              <div className="grid max-h-56 grid-cols-2 gap-3 overflow-y-auto">
                {categories.map((category) => (
                  <label key={category.id} className="flex items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={filters.categories.includes(category.id)}
                      onChange={() => toggleCategory(category.id)}
                      className="h-4 w-4 rounded border-mist text-brand focus:ring-brand"
                    />
                    {category.name}
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setCategoriesOpen(false)}
                className="mt-3 w-full rounded-lg bg-brand py-2 text-sm font-semibold text-white"
              >
                Listo
              </button>
            </div>
          )}
        </div>
      )}

      {hasFilters && (
        <button type="button" onClick={onClear} className="col-span-2 text-xs font-semibold text-brand hover:underline">
          Quitar filtros
        </button>
      )}
    </section>
  )
}

export default MobileFilters
