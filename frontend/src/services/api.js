import axios from 'axios'

const configuredBaseURL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
const baseURL = configuredBaseURL
  ? (configuredBaseURL.endsWith('/api') ? configuredBaseURL : `${configuredBaseURL}/api`)
  : '/api'

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('shopnest_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
