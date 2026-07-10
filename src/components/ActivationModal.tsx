import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Key, X, CheckCircle } from 'lucide-react';

interface ActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActivate: (success: boolean) => void;
  correctCode: string;
}

export default function ActivationModal({
  isOpen,
  onClose,
  onActivate,
  correctCode,
}: ActivationModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCode('');
      setError('');
      setSuccess(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (val.length > 4) {
      val = val.slice(0, 4) + '-' + val.slice(4, 8);
    }
    setCode(val);
    setError('');
  };

  const handleActivate = () => {
    if (code === correctCode) {
      setSuccess(true);
      setTimeout(() => {
        onActivate(true);
        onClose();
      }, 1200);
    } else {
      setError('Código incorrecto. Revisá y volvé a intentar.');
    }
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-100 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
    >
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100 relative overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-50 transition cursor-pointer"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {success ? (
          <div className="text-center py-6 space-y-3">
            <div className="mx-auto w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 animate-bounce">
              <CheckCircle className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-emerald-950">
              🎉 ¡Activado Exitosamente!
            </h3>
            <p className="text-xs text-emerald-700/80 px-2">
              Ahora tenés acceso a la versión completa con mudanzas y fletes ilimitados. ¡Éxitos en tu trabajo!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <div className="p-1 bg-amber-500/10 text-amber-600 rounded">
                <Key className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-[16px] text-slate-800">
                Activar Versión Completa
              </h3>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Ingresá tu código de activación para desbloquear el registro ilimitado de mudanzas y fletes de forma permanente.
            </p>

            <div className="space-y-2">
              <input
                ref={inputRef}
                type="text"
                placeholder="XXXX-XXXX"
                maxLength={9}
                value={code}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleActivate();
                }}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl py-3.5 text-center text-lg font-mono font-bold tracking-widest text-slate-800 transition"
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
              />

              {error && (
                <p className="text-rose-600 text-xs text-center font-medium animate-pulse">
                  {error}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={onClose}
                className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-xs cursor-pointer transition active:scale-95"
              >
                Cancelar
              </button>
              <button
                onClick={handleActivate}
                disabled={code.length < 9}
                className={`w-full font-semibold py-2.5 rounded-xl text-xs cursor-pointer transition active:scale-95 flex items-center justify-center gap-1 ${
                  code.length === 9
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                Activar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
