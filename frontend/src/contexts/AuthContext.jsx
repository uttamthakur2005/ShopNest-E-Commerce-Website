import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { Loading } from '../components/common'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api.get('/users/me')
      .then(({ data }) => {
        if (active) setUser(data.user)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const login = (token, nextUser) => {
    sessionStorage.setItem('shopnest_token', token)
    setUser(nextUser)
  }

  const updateUser = useCallback((nextUser) => setUser(nextUser), [])

  const logout = async () => {
    try {
      await api.post('/users/logout')
    } finally {
      sessionStorage.removeItem('shopnest_token')
      setUser(null)
    }
  }

  const value = useMemo(() => ({ user, loading, login, logout, updateUser }), [user, loading])
  return <AuthContext.Provider value={value}>{loading ? <Loading label="Checking your account…" /> : children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
