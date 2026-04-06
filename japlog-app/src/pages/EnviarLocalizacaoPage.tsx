import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { sendVehicleLocationByToken } from '@/services/vehicleApi';

export const EnviarLocalizacaoPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (!token.trim()) {
      setStatus('error');
      setMessage('Link inválido. Solicite um novo link ao gestor da frota.');
      return;
    }

    setStatus('loading');
    setMessage('');

    if (!navigator.geolocation) {
      setStatus('error');
      setMessage('Seu navegador não suporta geolocalização.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await sendVehicleLocationByToken(
            token.trim(),
            position.coords.latitude,
            position.coords.longitude
          );
          setStatus('success');
          setMessage('Localização enviada com sucesso.');
        } catch (err: any) {
          setStatus('error');
          setMessage(err?.message || 'Não foi possível enviar a localização. Tente novamente.');
        }
      },
      (err) => {
        setStatus('error');
        if (err.code === 1) {
          setMessage('Permissão negada. Ative a localização nas configurações do dispositivo.');
        } else if (err.code === 2) {
          setMessage('Posição indisponível. Verifique se o GPS está ligado.');
        } else {
          setMessage('Não foi possível obter sua posição. Tente novamente.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  if (!token.trim()) {
    return (
      <div className="min-h-screen bg-zinc-100 flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-card border border-zinc-200 p-8 max-w-md w-full text-center">
          <AlertCircle className="w-14 h-14 text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-zinc-900 mb-2">Link inválido</h1>
          <p className="text-zinc-600">
            Este link não contém um token válido. Solicite um novo link ao gestor da frota para enviar sua localização.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-card border border-zinc-200 p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-6">
          <MapPin className="w-8 h-8 text-blue-600" />
        </div>
        <h1 className="text-xl font-semibold text-zinc-900 mb-2">Enviar minha localização</h1>
        <p className="text-zinc-600 mb-8">
          Toque no botão abaixo para enviar sua posição atual para o sistema da frota.
        </p>

        {status === 'idle' && (
          <button
            type="button"
            onClick={handleSend}
            className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors"
          >
            Enviar localização
          </button>
        )}

        {status === 'loading' && (
          <div className="flex items-center justify-center gap-2 py-4 text-zinc-600">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Obtendo posição e enviando...</span>
          </div>
        )}

        {status === 'success' && (
          <div className="py-4">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
            <p className="text-zinc-700 font-medium">{message}</p>
            <button
              type="button"
              onClick={() => { setStatus('idle'); setMessage(''); }}
              className="mt-4 text-sm text-blue-600 hover:underline"
            >
              Enviar novamente
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="py-4">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-2" />
            <p className="text-zinc-700 mb-4">{message}</p>
            <button
              type="button"
              onClick={() => { setStatus('idle'); setMessage(''); }}
              className="py-2 px-4 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 font-medium rounded-lg transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
