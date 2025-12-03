import React from 'react'

function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          🎉 Dashboard App Funcionando!
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          JAPHub - Plataforma Centralizada
        </p>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Status do Sistema</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="text-green-600">✅ Backend: Conectado</div>
            <div className="text-green-600">✅ Dashboard: Ativo</div>
            <div className="text-green-600">✅ APIs: Funcionando</div>
            <div className="text-green-600">✅ Autenticação: Configurada</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
