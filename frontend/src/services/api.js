const API_BASE = '/api'
const TOKEN_KEY = 'pfm_access_token'

async function request(path, options = {}) {
  const token = sessionStorage.getItem(TOKEN_KEY)
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const message = typeof body?.detail === 'string' ? body.detail : `Request failed (${response.status})`
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  if (response.status === 204) return null
  return response.json()
}

export async function getServiceStatus() {
  try {
    const response = await fetch(`${API_BASE}/`)
    return response.ok
  } catch {
    return false
  }
}

export async function login(email, password) {
  const result = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  sessionStorage.setItem(TOKEN_KEY, result.access_token)
  return result
}

export async function register(username, email, password) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  })
}

export async function getCurrentUser() {
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (!token) return null

  try {
    return await request('/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (error) {
    if (error.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY)
      return null
    }
    throw error
  }
}

export function getTransactions() {
  return request('/transactions')
}

export function getDashboardSummary() {
  return request('/transactions/summary')
}

export function getTransactionAnalytics(months) {
  return request(`/transactions/analytics?months=${months}`)
}

export function createTransaction(transaction) {
  return request('/transactions', {
    method: 'POST',
    body: JSON.stringify(transaction),
  })
}

export function updateTransaction(id, transaction) {
  return request(`/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(transaction),
  })
}

export function deleteTransaction(id) {
  return request(`/transactions/${id}`, { method: 'DELETE' })
}

export function getBudgets(month) {
  return request(`/budgets?month=${encodeURIComponent(month)}`)
}

export function createBudget(budget) {
  return request('/budgets', {
    method: 'POST',
    body: JSON.stringify(budget),
  })
}

export function updateBudget(id, budget) {
  return request(`/budgets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(budget),
  })
}

export function deleteBudget(id) {
  return request(`/budgets/${id}`, { method: 'DELETE' })
}

export function signOut() {
  sessionStorage.removeItem(TOKEN_KEY)
}
