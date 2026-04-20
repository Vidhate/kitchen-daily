import axios from 'axios'

export const api = axios.create({ baseURL: '/api' })

export const onboardingApi = {
  status: () => api.get<{ complete: boolean; profile: any }>('/onboarding/status').then(r => r.data),
  complete: (data: any) => api.post('/onboarding/complete', data).then(r => r.data),
}

export const profileApi = {
  get: () => api.get('/profile').then(r => r.data),
  update: (data: any) => api.put('/profile', data).then(r => r.data),
}

export const recipesApi = {
  list: (params?: { mealType?: string; search?: string }) =>
    api.get('/recipes', { params }).then(r => r.data),
  get: (id: string) => api.get(`/recipes/${id}`).then(r => r.data),
  create: (data: any) => api.post('/recipes', data).then(r => r.data),
  update: (id: string, data: any) => api.put(`/recipes/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/recipes/${id}`).then(r => r.data),
  generate: (dishName: string) => api.post('/recipes/generate', { dishName }).then(r => r.data),
  feedback: (id: string, data: any) => api.post(`/recipes/${id}/feedback`, data).then(r => r.data),
}

export const suggestionsApi = {
  get: (date: string, slot: string) =>
    api.get('/suggestions', { params: { date, slot } }).then(r => r.data),
}

export const planningApi = {
  week: (weekStart: string) =>
    api.get('/planning/week', { params: { weekStart } }).then(r => r.data),
  commit: (data: { date: string; breakfast: string | null; lunch: string | null; dinner: string | null }) =>
    api.post('/planning/commit', data).then(r => r.data),
  updateStatus: (id: string, status: string) =>
    api.put(`/planning/${id}/status`, { status }).then(r => r.data),
  shuffle: (data: { date: string; breakfastIds: string[]; lunchIds: string[]; dinnerIds: string[] }) =>
    api.post('/planning/shuffle', data).then(r => r.data),
}
