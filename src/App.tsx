import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import Home from '@/pages/Home'
import Vault from '@/pages/Vault'
import Studies from '@/pages/Studies'
import Reading from '@/pages/Reading'
import Profile from '@/pages/Profile'
import Login from '@/pages/Login'
import { useSession } from '@/lib/auth'
import { BootScreen } from '@/components/auth/BootScreen'

// HashRouter: funciona em qualquer hospedagem estática, sem configurar rewrites.
export default function App() {
  const session = useSession()
  if (session === undefined) return <BootScreen />
  if (!session) return <Login />
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="meu-dia" element={<Navigate to="/" replace />} />
          <Route path="agenda" element={<Navigate to="/" replace />} />
          <Route path="planejamento" element={<Navigate to="/" replace />} />
          <Route path="trabalho" element={<Navigate to="/" replace />} />
          <Route path="evolucao" element={<Navigate to="/" replace />} />
          <Route path="financas" element={<Navigate to="/sair-de-casa" replace />} />
          <Route path="sair-de-casa" element={<Vault />} />
          <Route path="estudos" element={<Studies />} />
          <Route path="leitura" element={<Reading />} />
          <Route path="metas" element={<Navigate to="/" replace />} />
          <Route path="diario" element={<Navigate to="/" replace />} />
          <Route path="conquistas" element={<Navigate to="/" replace />} />
          <Route path="notas" element={<Navigate to="/" replace />} />
          <Route path="perfil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
