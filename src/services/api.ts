export const API_BASE_URL = 'https://anbinumcharitable-api.anbinum-charity.workers.dev'

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  const isMultipart = typeof FormData !== 'undefined' && init.body instanceof FormData
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init.body && !isMultipart ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers
      },
      cache: 'no-store'
    })
  } catch {
    throw new Error('Could not connect to the Anbinum API. Check your connection and try again.')
  }

  const text = await response.text()
  let data: { message?: string } = {}
  try { data = text ? JSON.parse(text) as { message?: string } : {} }
  catch { data = { message: text } }
  if (!response.ok) throw new Error(data.message || `API request failed (${response.status}).`)
  return data as T
}
