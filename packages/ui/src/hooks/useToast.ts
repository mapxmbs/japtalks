import { useState, useCallback, useRef, useEffect } from 'react';
import type { ToastVariant } from '../components/feedback/ToastNotification';

export interface ToastOptions {
  title: string;
  message?: string;
  variant?: ToastVariant;
  duration?: number;
}

export interface UseToastReturn {
  toast: ToastOptions | null;
  isVisible: boolean;
  show: (options: ToastOptions) => void;
  hide: () => void;
}

export function useToast(): UseToastReturn {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearToastRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (clearToastRef.current) {
      clearTimeout(clearToastRef.current);
      clearToastRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  const show = useCallback(
    (options: ToastOptions) => {
      clearTimers();
      setToast(options);
      setIsVisible(true);
      const duration = options.duration ?? 4000;
      if (duration > 0) {
        timeoutRef.current = setTimeout(() => {
          timeoutRef.current = null;
          setIsVisible(false);
          clearToastRef.current = setTimeout(() => {
            clearToastRef.current = null;
            setToast(null);
          }, 200);
        }, duration);
      }
    },
    [clearTimers]
  );

  const hide = useCallback(() => {
    clearTimers();
    setIsVisible(false);
    clearToastRef.current = setTimeout(() => {
      clearToastRef.current = null;
      setToast(null);
    }, 200);
  }, [clearTimers]);

  return { toast, isVisible, show, hide };
}
