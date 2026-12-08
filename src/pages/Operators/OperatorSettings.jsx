import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n/index.js'
import {
  extractApiError,
  getDepartments,
  getMunicipalities,
  getMyCompanies,
  updateCompany,
  uploadCompanyLogo,
} from '../../lib/catalogApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Input from '../../components/forms/Input.jsx'
import Select from '../../components/forms/Select.jsx'
import Textarea from '../../components/forms/Textarea.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import { notify } from '../../lib/notify.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

function OperatorSettings() {
  const { t } = useTranslation()
  const [company, setCompany] = useState(null)
  const [departments, setDepartments] = useState([])
  const [municipalities, setMunicipalities] = useState([])
  const [departmentId, setDepartmentId] = useState('')
  const [form, setForm] = useState({
    tradeName: '',
    legalName: '',
    description: '',
    contactEmail: '',
    contactPhone: '',
    whatsapp: '',
    website: '',
    logoUrl: '',
    municipalityId: '',
    address: '',
  })
  const [loading, setLoading] = useState(true)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorBanner, setErrorBanner] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setErrorBanner('')
      try {
        const [companies, depts, allMuns] = await Promise.all([
          getMyCompanies(),
          getDepartments(),
          getMunicipalities(),
        ])
        if (cancelled) return
        setDepartments(depts)
        const primary = companies[0] || null
        setCompany(primary)
        if (primary) {
          const matchedMuni = allMuns.find((m) => m.id === primary.municipalityId)
          const dept = matchedMuni ? String(matchedMuni.departmentId) : ''
          setDepartmentId(dept)
          setMunicipalities(
            dept ? allMuns.filter((m) => String(m.departmentId) === dept) : allMuns,
          )
          setForm({
            tradeName: primary.tradeName ?? '',
            legalName: primary.legalName ?? '',
            description: primary.description ?? '',
            contactEmail: primary.contactEmail ?? '',
            contactPhone: primary.contactPhone ?? '',
            whatsapp: primary.whatsapp ?? '',
            website: primary.website ?? '',
            logoUrl: primary.logoUrl ?? '',
            municipalityId: primary.municipalityId ? String(primary.municipalityId) : '',
            address: primary.address ?? '',
          })
        }
      } catch (error) {
        if (!cancelled) {
          setErrorBanner(extractApiError(error, i18n.t('settings.loadError')).message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleDepartmentChange(nextDept) {
    setDepartmentId(nextDept)
    setForm((prev) => ({ ...prev, municipalityId: '' }))
    try {
      const muns = await getMunicipalities(nextDept ? Number(nextDept) : undefined)
      setMunicipalities(muns)
    } catch {
      setMunicipalities([])
    }
  }

  async function handleLogoUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploadingLogo(true)
    try {
      const res = await uploadCompanyLogo(file)
      setForm((prev) => ({ ...prev, logoUrl: res.url }))
      notify.success(t('settings.logoUploaded'))
    } catch (error) {
      notify.error(extractApiError(error, t('settings.logoError')).message)
    } finally {
      setUploadingLogo(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!company) return
    if (!form.tradeName.trim()) {
      setErrorBanner(t('settings.tradeRequired'))
      return
    }
    setSaving(true)
    setErrorBanner('')
    try {
      const updated = await updateCompany(company.id, {
        tradeName: form.tradeName.trim(),
        legalName: form.legalName.trim() || null,
        description: form.description.trim() || null,
        contactEmail: form.contactEmail.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
        whatsapp: form.whatsapp.trim() || null,
        website: form.website.trim() || null,
        logoUrl: form.logoUrl || null,
        municipalityId: form.municipalityId ? Number(form.municipalityId) : null,
        address: form.address.trim() || null,
      })
      setCompany(updated)
      notify.success(t('settings.updated'))
    } catch (error) {
      setErrorBanner(extractApiError(error, t('settings.updateError')).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <LoadingIndicator label={t('settings.loading')} />
  }

  if (!company) {
    return (
      <EmptyState description={t('settings.noCompany')} />
    )
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('settings.eyebrow')}</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">{t('settings.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('settings.subtitle')}
        </p>
      </header>

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-mist bg-surface p-6">
        <div className="flex flex-wrap items-center gap-4">
          {form.logoUrl ? (
            <img
              src={resolveMediaUrl(form.logoUrl)}
              alt={form.tradeName}
              className="size-16 rounded-2xl border border-mist object-cover"
            />
          ) : (
            <div className="grid size-16 place-items-center rounded-2xl bg-info-soft text-lg font-bold text-brand">
              {form.tradeName?.slice(0, 2).toUpperCase() || 'SV'}
            </div>
          )}
          <label className="cursor-pointer rounded-full border border-mist bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-brand">
            {uploadingLogo ? t('settings.uploading') : t('settings.changeLogo')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLogoUpload}
              disabled={uploadingLogo}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="comp-trade" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.tradeName')}
            </label>
            <Input
              id="comp-trade"
              type="text"
              required
              value={form.tradeName}
              onChange={(e) => setForm((p) => ({ ...p, tradeName: e.target.value }))}
             
            />
          </div>
          <div>
            <label htmlFor="comp-legal" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.legalName')}
            </label>
            <Input
              id="comp-legal"
              type="text"
              value={form.legalName}
              onChange={(e) => setForm((p) => ({ ...p, legalName: e.target.value }))}
             
            />
          </div>
        </div>

        <div>
          <label htmlFor="comp-desc" className="mb-1 block text-xs font-semibold text-muted">
            {t('settings.description')}
          </label>
          <Textarea size="sm"
            id="comp-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
           
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="comp-email" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.contactEmail')}
            </label>
            <Input
              id="comp-email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
             
            />
          </div>
          <div>
            <label htmlFor="comp-phone" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.phone')}
            </label>
            <Input
              id="comp-phone"
              type="tel"
              value={form.contactPhone}
              onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))}
             
            />
          </div>
          <div>
            <label htmlFor="comp-wa" className="mb-1 block text-xs font-semibold text-muted">
              WhatsApp
            </label>
            <Input
              id="comp-wa"
              type="tel"
              value={form.whatsapp}
              onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
             
            />
          </div>
          <div>
            <label htmlFor="comp-web" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.website')}
            </label>
            <Input
              id="comp-web"
              type="url"
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
              placeholder="https://..."
             
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="comp-dept" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.department')}
            </label>
            <Select
              id="comp-dept"
              value={departmentId}
              onChange={(e) => handleDepartmentChange(e.target.value)}
             
            >
              <option value="">{t('settings.chooseDepartment')}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="comp-muni" className="mb-1 block text-xs font-semibold text-muted">
              {t('settings.municipality')}
            </label>
            <Select
              id="comp-muni"
              value={form.municipalityId}
              onChange={(e) => setForm((p) => ({ ...p, municipalityId: e.target.value }))}
             
            >
              <option value="">{t('settings.chooseMunicipality')}</option>
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <label htmlFor="comp-address" className="mb-1 block text-xs font-semibold text-muted">
            {t('settings.address')}
          </label>
          <Input
            id="comp-address"
            type="text"
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
           
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {saving ? t('common.saving') : t('settings.save')}
          </button>
        </div>
      </form>
    </div>
  )
}

export default OperatorSettings
