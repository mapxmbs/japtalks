import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { Home } from './pages/Home'
import { FormFill } from './pages/FormFill'
import { Success } from './pages/Success'
import { Login } from './pages/Login'
import { SubmissionHistory } from './pages/SubmissionHistory'
import { Loading } from './components/layout/Loading'
import { ErrorBoundary } from '@japhub/shared'

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className="min-h-screen bg-neutral-50">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/form/:id" element={<FormFill />} />
            <Route path="/success" element={<Success />} />
            <Route path="/history" element={<SubmissionHistory />} />
            <Route path="/loading" element={<Loading />} />
          </Routes>
        </div>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
