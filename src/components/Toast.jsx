import { useState, useCallback, createContext, useContext } from 'react';

const ToastContext = createContext(null);

export function useToast() {
  return useContext(ToastContext);
}

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type, exiting: false }]);
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 150);
    }, 2200);
  }, []);

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      <div className="fixed bottom-4 right-4 flex flex-col-reverse gap-1.5 z-50">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`flex items-center gap-2 pl-3 pr-4 py-2 rounded-lg text-[12px] font-medium ${t.exiting ? 'toast-exit' : 'toast-enter'} ${
              t.type === 'success'
                ? 'bg-[#111113] text-[#4cc38a]'
                : t.type === 'error'
                ? 'bg-[#111113] text-[#e5484d]'
                : 'bg-[#111113] text-[#ededef]'
            } shadow-lg shadow-black/20 border border-white/[0.06]`}
          >
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
              t.type === 'success' ? 'bg-[#30a46c]' : t.type === 'error' ? 'bg-[#e5484d]' : 'bg-[#5b5bd6]'
            }`} />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
