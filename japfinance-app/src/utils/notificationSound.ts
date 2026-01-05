/**
 * Utilitário para tocar som de notificação
 * Implementa cooldown para evitar múltiplos sons em sequência
 */

let lastSoundTime = 0;
const SOUND_COOLDOWN = 2000; // 2 segundos entre sons

/**
 * Toca um som de notificação suave
 * Se múltiplas notificações chegarem em menos de 2 segundos, toca apenas um som
 */
export const playNotificationSound = (): void => {
  const now = Date.now();
  const timeSinceLastSound = now - lastSoundTime;
  
  // Se passou menos de 2 segundos desde o último som, não tocar
  if (timeSinceLastSound < SOUND_COOLDOWN) {
    return;
  }
  
  // Atualizar timestamp do último som
  lastSoundTime = now;
  
  try {
    // Criar contexto de áudio
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    // Conectar nós
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Configurar som suave e agradável
    oscillator.frequency.value = 800; // Hz (tom médio, não muito agudo)
    oscillator.type = 'sine'; // Onda senoidal (som suave)

    // Volume (0.3 = 30% do volume máximo)
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    // Fade out suave
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    // Duração do som (300ms)
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);

    // Limpar recursos após tocar
    oscillator.onended = () => {
      audioContext.close();
    };
  } catch (error) {
    // Silenciosamente falhar se áudio não estiver disponível
    // (pode acontecer em alguns navegadores ou se o usuário não interagiu com a página)
    if (process.env.NODE_ENV === 'development') {
      console.warn('Não foi possível reproduzir som de notificação:', error);
    }
  }
};

