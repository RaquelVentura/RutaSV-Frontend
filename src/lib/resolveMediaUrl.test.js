import { afterEach, describe, expect, it, vi } from 'vitest'

async function load(apiUrl) {
  vi.resetModules()
  vi.stubEnv('VITE_API_URL', apiUrl)
  return import('./resolveMediaUrl.js')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('resolveMediaUrl', () => {
  it('antepone el origen del backend cuando VITE_API_URL es absoluta', async () => {
    for (const value of ['https://api.ejemplo.com/api', 'https://api.ejemplo.com/api/']) {
      const { apiOrigin, resolveMediaUrl, apiUrl } = await load(value)
      expect(apiOrigin).toBe('https://api.ejemplo.com')
      expect(resolveMediaUrl('/api/companies/logo/file?objectKey=a%2Fb.png')).toBe(
        'https://api.ejemplo.com/api/companies/logo/file?objectKey=a%2Fb.png',
      )
      expect(apiUrl('/auth/me')).toBe('https://api.ejemplo.com/api/auth/me')
    }
  })

  it('deja las rutas relativas para el proxy de Vite cuando VITE_API_URL es relativa o vacía', async () => {
    for (const value of ['/api', '']) {
      const { apiOrigin, resolveMediaUrl, apiUrl } = await load(value)
      expect(apiOrigin).toBe('')
      expect(resolveMediaUrl('/api/experiences/images/file?objectKey=x')).toBe(
        '/api/experiences/images/file?objectKey=x',
      )
      expect(apiUrl('/auth/me')).toBe('/api/auth/me')
    }
  })

  it('no modifica URLs absolutas, blob: ni data: y devuelve "" si está vacía', async () => {
    const { resolveMediaUrl } = await load('https://api.ejemplo.com/api')
    expect(resolveMediaUrl('https://cdn.ejemplo.com/a.png')).toBe('https://cdn.ejemplo.com/a.png')
    expect(resolveMediaUrl('blob:http://x/123')).toBe('blob:http://x/123')
    expect(resolveMediaUrl('data:image/png;base64,AAA')).toBe('data:image/png;base64,AAA')
    expect(resolveMediaUrl('')).toBe('')
    expect(resolveMediaUrl(null)).toBe('')
  })
})
