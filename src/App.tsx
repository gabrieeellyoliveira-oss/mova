import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import Home from '@/pages/Home'
import Vault from '@/pages/Vault'
import Studies from '@/pages/Studies'
import Reading from '@/pages/Reading'
import Profile from '@/pages/Profile'
import Montagem from '@/pages/Montagem'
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
          <Route path="financeiro" element={<Vault />} />
          <Route path="financas" element={<KeepQuery to="/financeiro" />} />
          <Route path="sair-de-casa" element={<KeepQuery to="/financeiro" />} />
          <Route path="estudos" element={<Studies />} />
          <Route path="leitura" element={<Reading />} />
          <Route path="metas" element={<Navigate to="/" replace />} />
          <Route path="diario" element={<Navigate to="/" replace />} />
          <Route path="conquistas" element={<Navigate to="/" replace />} />
          <Route path="notas" element={<Navigate to="/" replace />} />
          <Route path="montagem" element={<Montagem />} />
          <Route path="perfil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

/** Redireciona mantendo o ?aba= (ex.: links antigos de /sair-de-casa?aba=enxoval). */
function KeepQuery({ to }: { to: string }) {
  const { search } = useLocation()
  return <Navigate to={`${to}${search}`} replace />
}
