import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import ExperienceCard from '../../components/cards/ExperienceCard.jsx'
import MobileFilters from '../../components/experience/MobileFilters.jsx'
import Icon from '../../components/ui/Icon.jsx'
import LeafletMap from '../../components/map/LeafletMap.jsx'
import PriceRange from '../../components/ui/PriceRange.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { addFavorite, getMyFavoriteIds, removeFavorite } from '../../lib/bookingApi.js'
import {
  extractApiError,
  getCategories,
  getDepartments,
  getPublicExperiences,
} from '../../lib/catalogApi.js'
import { categoryLabel, categorySlug } from '../../lib/categorySlug.js'
import { difficultyLabels, formatDuration } from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'
import useIsDesktop from '../../lib/useIsDesktop.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const pageSize = 6

const sortValues = ['recent', 'price_asc', 'price_desc', 'rating']
const peopleCounts = [1, 2, 3, 4, 5, 6, 8, 10]

const emptyFilters = {
  zone: '',
  people: 2,
  difficulty: '',
  priceMin: '',
  priceMax: '',
  categories: [],
}

function CheckGroup({ title, options, selected, onToggle }) {
  if (options.length === 0) return null
  return (
    <fieldset className="border-t border-mist pt-4">
      <legend className="mb-2 text-sm font-bold text-ink">{title}</legend>
      <div className="space-y-2">
        {options.map((option) => (
          <label key={option.id} className="flex cursor-pointer items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={() => onToggle(option.id)}
              className="h-4 w-4 rounded border-mist text-brand focus:ring-brand"
            />
            {categoryLabel(option.name)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// Explorar: búsqueda por zona y personas, filtros laterales, orden, vista en lista o
// mapa y paginación. El precio y el orden los resuelve la API; el resto se filtra aquí.
function ExperienceExplorer() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const isDesktop = useIsDesktop()
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q')?.trim() ?? ''
  // Las tarjetas del inicio enlazan con ?categoria=surf,playa
  const categoryParam = searchParams.get('categoria') ?? ''

  const [draft, setDraft] = useState({ ...emptyFilters })
  const [applied, setApplied] = useState({ ...emptyFilters })
  const [sort, setSort] = useState('recent')
  const [view, setView] = useState('lista')
  const [page, setPage] = useState(1)
  const [selectedMapExp, setSelectedMapExp] = useState(null)

  const [categories, setCategories] = useState([])
  const [departments, setDepartments] = useState([])
  const [experiences, setExperiences] = useState([])
  const [favoriteIds, setFavoriteIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getCategories(), getDepartments()])
      .then(([cats, depts]) => {
        if (cancelled) return
        setCategories(cats)
        setDepartments(depts)

        const wanted = categoryParam.split(',').filter(Boolean)
        if (wanted.length === 0) return
        const ids = cats.filter((cat) => wanted.includes(categorySlug(cat.name))).map((cat) => cat.id)
        setDraft((current) => ({ ...current, categories: ids }))
        setApplied((current) => ({ ...current, categories: ids }))
        setPage(1)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [categoryParam])

  useEffect(() => {
    if (!isAuthenticated) return undefined
    let cancelled = false
    getMyFavoriteIds()
      .then((ids) => {
        if (!cancelled) setFavoriteIds(ids)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  useEffect(() => {
    let cancelled = false
    getPublicExperiences({
      pageNumber: 1,
      pageSize: 100,
      search: query || undefined,
      minPrice: applied.priceMin !== '' ? Number(applied.priceMin) : undefined,
      maxPrice: applied.priceMax !== '' ? Number(applied.priceMax) : undefined,
      difficulty: applied.difficulty || undefined,
      sortBy: sort,
    })
      .then((response) => {
        if (cancelled) return
        setErrorMessage('')
        setExperiences(response?.data ?? [])
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(extractApiError(error, t('explorer.loadError')).message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [query, applied.priceMin, applied.priceMax, applied.difficulty, sort, t])

  const results = useMemo(() => {
    const zoneId = applied.zone ? Number(applied.zone) : null
    return experiences.filter((experience) => {
      if (zoneId !== null && experience.departmentId !== zoneId) return false
      if (applied.categories.length > 0) {
        const ids = (experience.categories ?? []).map((category) => category.id)
        if (!applied.categories.some((id) => ids.includes(id))) return false
      }
      if (experience.hasLimitedCapacity && experience.maxPeople && Number(applied.people) > experience.maxPeople) {
        return false
      }
      return true
    })
  }, [experiences, applied])

  const totalPages = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visible = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFavoriteIds = isAuthenticated ? favoriteIds : []

  const update = (field) => (event) => setDraft((current) => ({ ...current, [field]: event.target.value }))
  const toggle = (field) => (value) =>
    setDraft((current) => ({
      ...current,
      [field]: current[field].includes(value)
        ? current[field].filter((item) => item !== value)
        : [...current[field], value],
    }))

  function changeNow(patch) {
    setDraft((current) => ({ ...current, ...patch }))
    setApplied((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  function apply(event) {
    event?.preventDefault()
    setApplied({ ...draft, people: Number(draft.people) })
    setPage(1)
  }

  function clear() {
    setDraft({ ...emptyFilters })
    setApplied({ ...emptyFilters })
    setPage(1)
  }

  async function handleToggleFavorite(experienceId) {
    if (!isAuthenticated) {
      notify.error(t('explorer.loginForFavorites'))
      return
    }
    const isFav = activeFavoriteIds.includes(experienceId)
    try {
      if (isFav) {
        await removeFavorite(experienceId)
        setFavoriteIds((prev) => prev.filter((id) => id !== experienceId))
        notify.success(t('explorer.favoriteRemoved'))
      } else {
        await addFavorite(experienceId)
        setFavoriteIds((prev) => [...prev, experienceId])
        notify.success(t('explorer.favoriteAdded'))
      }
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  const zoneName = departments.find((department) => String(department.id) === String(applied.zone))?.name
  const summary = [zoneName ?? t('explorer.allCountry'), t('common.people', { count: Number(applied.people) })].join(' · ')
  const sortOptions = sortValues.map((value) => ({ value, label: t(`explorer.sort.${value}`) }))
  const peopleOptions = peopleCounts.map((count) => ({ value: count, label: t('common.people', { count }) }))
  const mapTarget = selectedMapExp ?? visible[0] ?? null

  return (
    <div className="w-full px-6 pt-6">
      <nav aria-label={t('common.breadcrumb')} className="text-xs text-muted">
        {t('common.home')} / {t('explorer.breadcrumb')}
      </nav>

      <header className="mt-4">
        <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('explorer.eyebrow')}</p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink sm:text-4xl">{t('explorer.title')}</h1>
        <p className="mt-2 text-muted">
          {query ? t('explorer.resultsFor', { query }) : t('explorer.subtitle')}
        </p>
      </header>

      {isDesktop ? (
        <form
          onSubmit={apply}
          role="search"
          aria-label={t('nav.searchLabel')}
          className="mt-6 grid gap-4 rounded-2xl border border-mist bg-surface p-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end"
        >
          <div>
            <label htmlFor="explorer-zone" className="mb-1.5 block text-xs font-semibold text-ink">
              {t('explorer.zone')}
            </label>
            <FilterSelect
              id="explorer-zone"
              options={[{ value: '', label: t('explorer.allCountry') }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
              value={draft.zone}
              onChange={update('zone')}
              wrapperClassName="block w-full"
            />
          </div>
          <div>
            <label htmlFor="explorer-difficulty" className="mb-1.5 block text-xs font-semibold text-ink">
              {t('explorer.difficulty')}
            </label>
            <FilterSelect
              id="explorer-difficulty"
              options={[
                { value: '', label: t('explorer.anyLevel') },
                ...Object.entries(difficultyLabels).map(([value, label]) => ({ value, label })),
              ]}
              value={draft.difficulty}
              onChange={update('difficulty')}
              wrapperClassName="block w-full"
            />
          </div>
          <div>
            <label htmlFor="explorer-people" className="mb-1.5 block text-xs font-semibold text-ink">
              {t('explorer.people')}
            </label>
            <FilterSelect
              id="explorer-people"
              options={peopleOptions}
              value={draft.people}
              onChange={update('people')}
              wrapperClassName="block w-full"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:bg-accent-dark"
          >
            {t('explorer.update')}
          </button>
        </form>
      ) : (
        <MobileFilters
          filters={applied}
          departments={departments}
          categories={categories}
          onChange={changeNow}
          onClear={clear}
        />
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {isDesktop && (
          <form onSubmit={apply} aria-label={t('explorer.filters')} className="space-y-4 rounded-2xl border border-mist bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{t('explorer.filters')}</h2>
              <button type="button" onClick={clear} className="text-xs font-semibold text-brand hover:underline">
                {t('explorer.clear')}
              </button>
            </div>

            <fieldset className="border-t border-mist pt-4">
              <legend className="mb-2 text-sm font-bold text-ink">{t('explorer.priceTitle')}</legend>
              <PriceRange
                max={250}
                minValue={draft.priceMin}
                maxValue={draft.priceMax}
                onChange={(priceMin, priceMax) => setDraft((current) => ({ ...current, priceMin, priceMax }))}
              />
            </fieldset>

            <CheckGroup title={t('explorer.category')} options={categories} selected={draft.categories} onToggle={toggle('categories')} />

            <button
              type="submit"
              className="w-full rounded-xl bg-brand py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              {t('explorer.applyFilters')}
            </button>
          </form>
        )}

        <section aria-labelledby="explorer-results">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="explorer-results" className="text-lg font-bold text-ink">
                {loading ? t('explorer.loadingCatalog') : t('explorer.count', { count: results.length })}
              </h2>
              <p className="text-xs text-muted">{summary}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex rounded-xl border border-mist bg-surface p-1">
                {[
                  { value: 'lista', icon: 'grid', label: t('explorer.listView'), short: t('explorer.listShort') },
                  { value: 'mapa', icon: 'pin', label: t('explorer.mapView'), short: t('explorer.mapShort') },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setView(option.value)}
                    aria-pressed={view === option.value}
                    aria-label={option.label}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      view === option.value ? 'bg-ink text-white' : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    <Icon name={option.icon} className="h-4 w-4" />
                    <span className="hidden sm:inline">{option.short}</span>
                  </button>
                ))}
              </div>
              <label className="sr-only" htmlFor="explorer-sort">
                {t('explorer.sortBy')}
              </label>
              <FilterSelect
                id="explorer-sort"
                options={sortOptions}
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value)
                  setPage(1)
                }}
                className="py-2 text-xs font-semibold"
              />
            </div>
          </div>

          {errorMessage && (
            <FloatingNotice key={errorMessage} tone="error">
              {errorMessage}
            </FloatingNotice>
          )}

          {loading ? (
            <LoadingIndicator label={t('explorer.loading')} className="mt-6" />
          ) : results.length === 0 ? (
            <div role="status" className="mt-6 rounded-2xl border border-mist bg-surface p-8 text-center">
              <p className="font-bold text-ink">{t('explorer.emptyTitle')}</p>
              <p className="mt-1 text-sm text-muted">{t('explorer.emptyText')}</p>
              <button type="button" onClick={clear} className="mt-4 text-sm font-semibold text-brand hover:underline">
                {t('explorer.clearFilters')}
              </button>
            </div>
          ) : view === 'mapa' ? (
            <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="overflow-hidden rounded-[18px] border border-mist xl:sticky xl:top-6 xl:order-last">
                <LeafletMap
                  position={mapTarget ? { lat: Number(mapTarget.latitude), lng: Number(mapTarget.longitude) } : null}
                  label={t('explorer.mapLabel')}
                  className="h-[420px] xl:h-[560px]"
                />
              </div>
              <ul className="divide-y divide-mist overflow-hidden rounded-[18px] border border-mist bg-surface">
                {visible.map((experience) => (
                  <li
                    key={experience.id}
                    className={`flex flex-col gap-1.5 p-4 text-sm ${
                      mapTarget?.id === experience.id ? 'bg-info-soft' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedMapExp(experience)}
                      className="text-left font-semibold text-ink hover:text-brand"
                    >
                      {experience.title}
                    </button>
                    <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted">
                      {experience.municipalityName}, {experience.departmentName}
                      <Link to={`/experiencias/${experience.slug}`} className="font-semibold text-brand hover:underline">
                        {t('explorer.viewDetail')}
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((experience) => (
                <li key={experience.id}>
                  <ExperienceCard
                    slug={experience.slug}
                    image={experience.coverImageUrl}
                    location={`${experience.municipalityName}, ${experience.departmentName}`}
                    rating={experience.averageRating}
                    title={experience.title}
                    details={`${formatDuration(experience.durationMinutes)} · ${experience.shortDescription}`}
                    price={experience.price}
                    spots={experience.hasLimitedCapacity ? experience.maxPeople : t('card.open')}
                    isFavorite={activeFavoriteIds.includes(experience.id)}
                    onToggleFavorite={() => handleToggleFavorite(experience.id)}
                  />
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <nav aria-label={t('explorer.pagination')} className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-xl border border-mist bg-surface px-3 py-2 text-xs font-semibold text-ink disabled:opacity-40"
              >
                {t('explorer.previous')}
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setPage(number)}
                  aria-current={number === currentPage ? 'page' : undefined}
                  aria-label={t('explorer.page', { number })}
                  className={`h-9 w-9 rounded-xl text-xs font-semibold ${
                    number === currentPage ? 'bg-brand text-white' : 'border border-mist bg-surface text-ink'
                  }`}
                >
                  {number}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="rounded-xl border border-mist bg-surface px-3 py-2 text-xs font-semibold text-ink disabled:opacity-40"
              >
                {t('explorer.next')}
              </button>
            </nav>
          )}
        </section>
      </div>
    </div>
  )
}

export default ExperienceExplorer
