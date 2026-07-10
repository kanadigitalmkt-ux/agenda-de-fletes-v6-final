import { useState, useEffect, FormEvent } from 'react';
import { Truck, LogIn, UserPlus, Eye, EyeOff, Loader2, WifiOff, ArrowLeft, Mail, Key } from 'lucide-react';
import { getApiUrl, getBackendBaseUrl, setBackendBaseUrl } from '../utils/apiConfig';

interface LoginScreenProps {
  onLoginSuccess: (email: string, name: string, activated: boolean, isLocal?: boolean) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getBackendBaseUrl());
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'checking' | 'connected' | 'failed'>('idle');
  const [lastCheckedUrl, setLastCheckedUrl] = useState('');

  // Password reset states
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [tempRecoveryCode, setTempRecoveryCode] = useState('');



  const testConnection = async (urlToCheck?: string) => {
    setConnectionStatus('checking');
    const baseUrl = (urlToCheck || serverUrlInput || getBackendBaseUrl()).trim().replace(/\/$/, '');
    setLastCheckedUrl(baseUrl);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 seconds timeout
      const checkUrl = `${baseUrl}/api/ping`;
      
      const res = await fetch(checkUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Cache-Control': 'no-cache' }
      });
      clearTimeout(timeoutId);
      
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && !contentType.includes('text/html')) {
        setConnectionStatus('connected');
      } else {
        setConnectionStatus('failed');
      }
    } catch (e) {
      console.error('Connection test failed:', e);
      setConnectionStatus('failed');
    }
  };

  // Test on open
  useEffect(() => {
    if (showServerConfig) {
      testConnection();
    }
  }, [showServerConfig]);

  const handleSaveServerUrl = async () => {
    let cleanUrl = serverUrlInput.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    setBackendBaseUrl(cleanUrl);
    setServerUrlInput(getBackendBaseUrl());
    await testConnection(cleanUrl);
  };

  const handleResetServerUrl = async () => {
    setBackendBaseUrl('');
    const defaultUrl = getBackendBaseUrl();
    setServerUrlInput(defaultUrl);
    await testConnection(defaultUrl);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');

    if (!email || !password || (isRegister && !nombre)) {
      setError('Por favor, completá todos los campos.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setIsLoading(true);

    try {
      if (isRegister) {
        // Register API call
        const response = await fetch(getApiUrl('/api/auth/register'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, nombre })
        });

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html')) {
          throw new Error('HTML_RESPONSE');
        }

        const data = await response.json().catch(() => {
          throw new Error('HTML_RESPONSE');
        });

        if (!response.ok) {
          throw new Error(data.error || 'Ocurrió un error al registrarse.');
        }

        setMsg('🎉 ¡Cuenta creada con éxito! Ahora podés iniciar sesión.');
        setIsRegister(false);
        setPassword('');
      } else {
        // Login API call
        const response = await fetch(getApiUrl('/api/auth/login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html')) {
          throw new Error('HTML_RESPONSE');
        }

        const data = await response.json().catch(() => {
          throw new Error('HTML_RESPONSE');
        });

        if (!response.ok) {
          throw new Error(data.error || 'Correo o contraseña incorrectos.');
        }

        onLoginSuccess(data.email, data.nombre, data.activated, false);
      }
    } catch (err: any) {
      console.error('Login error details:', err);
      if (err.message === 'HTML_RESPONSE' || err.message?.includes('Unexpected token') || err.message?.includes('doctype')) {
        setError('SERVER_PROTECTED');
      } else if (err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
        setError('SERVER_OFFLINE');
      } else {
        setError(err.message || 'Error de conexión con el servidor.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Password recovery handlers
  const handleRequestRecoveryCode = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setTempRecoveryCode('');

    if (!forgotEmail) {
      setError('Por favor, ingresá tu correo electrónico registrado.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(getApiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error('HTML_RESPONSE');
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Ocurrió un error al procesar la solicitud.');
      }

      setTempRecoveryCode(data.code || '');
      setMsg('📧 ¡Código de recuperación generado! Por favor, completá los campos abajo.');
      setForgotStep(2);
    } catch (err: any) {
      console.error('Request recovery code error:', err);
      if (err.message === 'HTML_RESPONSE') {
        setError('SERVER_PROTECTED');
      } else if (err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
        setError('SERVER_OFFLINE');
      } else {
        setError(err.message || 'Error al conectar con el servidor.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');

    if (!forgotEmail || !forgotCode || !newPassword) {
      setError('Por favor, completá todos los campos.');
      return;
    }

    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(getApiUrl('/api/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, code: forgotCode, newPassword })
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error('HTML_RESPONSE');
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Código incorrecto o vencido.');
      }

      setMsg('🎉 ¡Contraseña restablecida con éxito! Ya podés iniciar sesión.');
      setIsForgotPassword(false);
      setForgotStep(1);
      setEmail(forgotEmail);
      setPassword('');
      setForgotEmail('');
      setForgotCode('');
      setNewPassword('');
      setTempRecoveryCode('');
    } catch (err: any) {
      console.error('Reset password error:', err);
      if (err.message === 'HTML_RESPONSE') {
        setError('SERVER_PROTECTED');
      } else if (err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
        setError('SERVER_OFFLINE');
      } else {
        setError(err.message || 'Error al conectar con el servidor.');
      }
    } finally {
      setIsLoading(false);
    }
  };



  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 antialiased font-sans">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden p-6 space-y-6">
        
        {/* Logo and Brand Title */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <Truck className="h-6 w-6" />
          </div>
          <h1 className="font-display font-bold text-2xl text-slate-900 tracking-tight">Mis Fletes</h1>
          <p className="text-xs text-slate-500">
            {isForgotPassword 
              ? 'Recuperación de Contraseña' 
              : isRegister 
                ? 'Registrate para gestionar tus fletes' 
                : 'Iniciá sesión para acceder a tu agenda'}
          </p>
        </div>

        {/* Global Notifications / Error Messages */}
        <div className="space-y-3">
          {error && error !== 'SERVER_PROTECTED' && error !== 'SERVER_OFFLINE' && (
            <div className="bg-rose-50 border border-rose-150 rounded-xl p-3 text-xs text-rose-800 font-medium">
              ⚠️ {error}
            </div>
          )}

          {error === 'SERVER_PROTECTED' && (
            <div className="bg-amber-50 border border-amber-250 rounded-2xl p-4 text-xs text-amber-800 space-y-3.5">
              <div className="space-y-1">
                <p className="font-bold text-amber-900 flex items-center gap-1.5">⚠️ Conexión Protegida</p>
                <p className="leading-relaxed">
                  El servidor de la aplicación devolvió una respuesta inesperada (HTML en lugar de JSON). Esto suele ocurrir si la URL del servidor guardada en tu celular es incorrecta o está desactualizada.
                </p>
              </div>
              <div className="pt-2 border-t border-amber-200">
                <button
                  type="button"
                  onClick={async () => {
                    setError('');
                    await handleResetServerUrl();
                  }}
                  className="w-full py-2.5 px-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-center text-xs transition duration-200 cursor-pointer shadow-xs active:scale-[0.98]"
                >
                  🔄 Usar el Servidor Oficial de la App
                </button>
              </div>
            </div>
          )}

          {error === 'SERVER_OFFLINE' && (
            <div className="bg-rose-50 border border-rose-250 rounded-2xl p-4 text-xs text-rose-800 space-y-3.5">
              <div className="space-y-1">
                <p className="font-bold text-rose-900 flex items-center gap-1.5">🔴 Servidor Desconectado</p>
                <p className="leading-relaxed font-medium">
                  No se pudo establecer conexión con el servidor en la nube. Se requiere una conexión a internet activa para verificar y autorizar tu cuenta.
                </p>
              </div>
              <div className="pt-2 border-t border-rose-200">
                <button
                  type="button"
                  onClick={async () => {
                    setError('');
                    await handleResetServerUrl();
                  }}
                  className="w-full py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-center text-xs transition duration-200 cursor-pointer shadow-xs active:scale-[0.98]"
                >
                  🔄 Restablecer al Servidor Oficial
                </button>
              </div>
            </div>
          )}

          {msg && (
            <div className="bg-emerald-50 border border-emerald-150 rounded-xl p-3 text-xs text-emerald-800 font-medium">
              {msg}
            </div>
          )}
        </div>

        {/* Form Selection */}
        {isForgotPassword ? (
          /* FORGOT PASSWORD FORM */
          <div className="space-y-4">
            {forgotStep === 1 ? (
              <form onSubmit={handleRequestRecoveryCode} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Correo Registrado
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      placeholder="correo@ejemplo.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition"
                      required
                    />
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition text-white font-semibold py-3 px-4 rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    'Obtener Código de Recuperación'
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                {tempRecoveryCode && (
                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-950 space-y-1">
                    <p className="font-semibold text-indigo-900">🔑 Simulación de Mail:</p>
                    <p>Como la app está en desarrollo, tu código de recuperación temporal es:</p>
                    <code className="block bg-white border border-indigo-200 text-center text-sm font-bold tracking-widest py-1 px-2 rounded-lg font-mono text-indigo-600">
                      {tempRecoveryCode}
                    </code>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    disabled
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Código de Recuperación (6 dígitos)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Ingresá los 6 dígitos"
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value)}
                      maxLength={6}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition tracking-widest font-mono"
                      required
                    />
                    <Key className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Nueva Contraseña
                  </label>
                  <input
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition text-white font-semibold py-3 px-4 rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    'Restablecer Contraseña'
                  )}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setForgotStep(1);
                setError('');
                setMsg('');
              }}
              className="w-full flex items-center justify-center gap-1.5 text-slate-500 hover:text-slate-800 text-xs py-1 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Atrás al inicio de sesión
            </button>
          </div>
        ) : (
          /* LOGIN / REGISTRATION FORM */
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    placeholder="Ej: Juan Pérez"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase">Contraseña</label>
                  {!isRegister && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setForgotStep(1);
                        setForgotEmail(email);
                        setError('');
                        setMsg('');
                      }}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition text-white font-semibold py-3 px-4 rounded-xl shadow-md cursor-pointer mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : isRegister ? (
                  <>
                    <UserPlus className="h-4.5 w-4.5" /> Crear Cuenta
                  </>
                ) : (
                  <>
                    <LogIn className="h-4.5 w-4.5" /> Iniciar Sesión
                  </>
                )}
              </button>
            </form>

            {/* Toggle Login/Register */}
            <div className="text-center border-t border-slate-100 pt-4 text-xs">
              <p className="text-slate-500">
                {isRegister ? '¿Ya tenés una cuenta?' : '¿No tenés una cuenta todavía?'}
              </p>
              <button
                onClick={() => {
                  if (isLoading) return;
                  setIsRegister(!isRegister);
                  setError('');
                  setMsg('');
                }}
                disabled={isLoading}
                className="text-indigo-600 font-bold hover:underline mt-1 cursor-pointer disabled:opacity-50"
              >
                {isRegister ? 'Iniciá Sesión' : 'Crear nueva cuenta'}
              </button>
            </div>


          </>
        )}

        {/* Info footer */}
        <div className="text-center text-[10px] text-slate-400 border-t border-slate-50 pt-2">
          Tus credenciales y datos se guardan de forma segura y privada.
        </div>

        {/* Server Settings Link/Panel */}
        <div className="border-t border-slate-100 pt-3 text-center">
          <button
            type="button"
            onClick={() => setShowServerConfig(!showServerConfig)}
            className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer transition"
          >
            ⚙️ {showServerConfig ? 'Ocultar ajuste de servidor' : 'Ajustes de conexión (APK / Vercel)'}
          </button>
          
          {showServerConfig && (
            <div className="mt-2 text-left p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-in fade-in slide-in-from-bottom-1 duration-200">
              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                  URL del Servidor Backend
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={serverUrlInput}
                    onChange={(e) => setServerUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={handleSaveServerUrl}
                    className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-[10px] px-3 py-1.5 rounded-xl transition cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>

              {/* Connection Status Indicator */}
              <div className="p-2 rounded-xl bg-white border border-slate-100 flex items-center justify-between text-xs">
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Estado de conexión</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {connectionStatus === 'checking' && (
                      <span className="text-amber-600 font-semibold inline-flex items-center gap-1 text-[11px]">
                        <Loader2 className="h-3 w-3 animate-spin text-amber-500" />
                        Verificando...
                      </span>
                    )}
                    {connectionStatus === 'connected' && (
                      <span className="text-emerald-600 font-semibold inline-flex items-center gap-1 text-[11px]">
                        🟢 Conectado con éxito
                      </span>
                    )}
                    {connectionStatus === 'failed' && (
                      <span className="text-rose-600 font-semibold inline-flex items-center gap-1 text-[11px]">
                        🔴 No se pudo conectar
                      </span>
                    )}
                    {connectionStatus === 'idle' && (
                      <span className="text-slate-500 font-semibold text-[11px]">
                        Sin verificar
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => testConnection()}
                    disabled={connectionStatus === 'checking'}
                    className="text-[9px] font-bold text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded-lg transition disabled:opacity-50 cursor-pointer"
                  >
                    Probar
                  </button>
                  <button
                    type="button"
                    onClick={handleResetServerUrl}
                    className="text-[9px] font-bold text-slate-500 hover:bg-slate-100 px-2 py-1 rounded-lg transition cursor-pointer"
                  >
                    Restablecer
                  </button>
                </div>
              </div>

              <div className="text-[9px] text-slate-400 space-y-1 leading-normal">
                <p>
                  <strong>Actual:</strong> <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[8.5px] break-all">{lastCheckedUrl || getBackendBaseUrl()}</code>
                </p>
                <p className="text-indigo-800 bg-indigo-50/80 p-2 rounded-lg font-medium leading-normal">
                  💡 <strong>¿Usás Vercel?</strong> Si subiste tu código a Vercel, pegá acá tu link (ej: <code>https://tu-proyecto.vercel.app</code>) para conectar de forma directa y autónoma.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
