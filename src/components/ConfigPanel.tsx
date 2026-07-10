import { useState, useEffect, FormEvent } from 'react';
import { Mudanza } from '../types';
import { Settings, ShieldAlert, Key, Trash2, Download, LogOut, User, Users, Plus, Loader2, RefreshCw } from 'lucide-react';
import { getApiUrl } from '../utils/apiConfig';

interface ConfigPanelProps {
  mudanzas: Mudanza[];
  activated: boolean;
  onUnlockClick: () => void;
  onResetAll: () => void;
  trialLimit: number;
  currentUser: { email: string; nombre: string; activated: boolean; isLocal?: boolean };
  onLogout: () => void;
  syncStatus?: 'synced' | 'pending' | 'syncing' | 'error';
  onSync?: () => void;
}

export default function ConfigPanel({
  mudanzas,
  activated,
  onUnlockClick,
  onResetAll,
  trialLimit,
  currentUser,
  onLogout,
  syncStatus = 'synced',
  onSync,
}: ConfigPanelProps) {
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [authorizedList, setAuthorizedList] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminMsg, setAdminMsg] = useState('');

  // Change password states
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const isAdmin = !currentUser.isLocal && currentUser.email.toLowerCase() === 'jeanpaulbarrera@gmail.com';

  useEffect(() => {
    if (isAdmin) {
      loadAuthorizedEmails();
    }
  }, [isAdmin]);

  const loadAuthorizedEmails = async () => {
    try {
      const response = await fetch(getApiUrl(`/api/admin/authorized?requesterEmail=${encodeURIComponent(currentUser.email)}`));
      if (response.ok) {
        const data = await response.json();
        setAuthorizedList(data.authorizedEmails || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!newEmail) return;
    setAdminError('');
    setAdminMsg('');
    setAdminLoading(true);

    try {
      const response = await fetch(getApiUrl('/api/admin/authorized'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterEmail: currentUser.email,
          newEmail: newEmail.trim().toLowerCase()
        })
      });

      const data = await response.json();
      if (response.ok) {
        setAuthorizedList(data.authorizedEmails);
        setNewEmail('');
        setAdminMsg('🎉 ¡Correo electrónico autorizado con éxito!');
        setTimeout(() => setAdminMsg(''), 4000);
      } else {
        setAdminError(data.error || 'No se pudo autorizar.');
      }
    } catch (err) {
      setAdminError('Error de conexión.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleRemoveEmail = async (emailToRemove: string) => {
    if (emailToRemove === currentUser.email) {
      alert('No podés remover tu propio correo de administrador.');
      return;
    }
    if (!confirm(`¿Estás seguro de que querés quitar la autorización para ${emailToRemove}?`)) {
      return;
    }

    setAdminError('');
    setAdminMsg('');
    setAdminLoading(true);

    try {
      const response = await fetch(
        getApiUrl(`/api/admin/authorized?requesterEmail=${encodeURIComponent(currentUser.email)}&email=${encodeURIComponent(emailToRemove)}`),
        { method: 'DELETE' }
      );

      const data = await response.json();
      if (response.ok) {
        setAuthorizedList(data.authorizedEmails);
        setAdminMsg('🗑️ Correo removido de la lista de autorizados.');
        setTimeout(() => setAdminMsg(''), 4000);
      } else {
        setAdminError(data.error || 'No se pudo desautorizar.');
      }
    } catch (err) {
      setAdminError('Error de conexión.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwMsg('');

    if (!currPw || !newPw) {
      setPwError('Completá ambos campos.');
      return;
    }

    if (newPw.length < 6) {
      setPwError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setPwLoading(true);

    try {
      const response = await fetch(getApiUrl('/api/auth/change-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentUser.email,
          currentPassword: currPw,
          newPassword: newPw
        })
      });

      const data = await response.json();
      if (response.ok) {
        setPwMsg('🎉 ¡Contraseña cambiada con éxito!');
        setCurrPw('');
        setNewPw('');
        setTimeout(() => {
          setShowPasswordForm(false);
          setPwMsg('');
        }, 3000);
      } else {
        setPwError(data.error || 'La contraseña actual es incorrecta.');
      }
    } catch (err) {
      setPwError('Error de conexión con el servidor.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg p-4 pb-20 space-y-5">
      {/* User Information Panel */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
          <User className="h-4.5 w-4.5 text-indigo-500" />
          <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Sesión de Usuario</h2>
        </div>

        <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400">Usuario Activo</span>
            <p className="text-sm font-semibold text-slate-800">{currentUser.nombre} {currentUser.isLocal && <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded-md ml-1">Modo Local</span>}</p>
            <p className="text-xs text-slate-500">{currentUser.email}</p>
          </div>
          <button
            onClick={() => {
              if (confirm('¿Estás seguro de que querés cerrar sesión?')) {
                onLogout();
              }
            }}
            className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 active:scale-95 transition text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Salir
          </button>
        </div>

        {/* Change password or Local Mode notice */}
        {currentUser.isLocal ? (
          <div className="mt-3 p-3 bg-emerald-50/50 border border-emerald-100/60 rounded-xl text-center">
            <p className="text-[11px] text-emerald-800 font-medium leading-relaxed">
              📡 Estás usando la aplicación en <strong>Modo Local Offline</strong>. No se requiere contraseña para gestionar o modificar fletes en este dispositivo.
            </p>
          </div>
        ) : (
          <div className="mt-4 border-t border-slate-100 pt-4 space-y-3">
            <button
              type="button"
              onClick={() => {
                setShowPasswordForm(!showPasswordForm);
                setPwError('');
                setPwMsg('');
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer transition animate-none"
            >
              <Key className="h-3.5 w-3.5" /> {showPasswordForm ? 'Ocultar cambio de contraseña' : 'Cambiar mi contraseña'}
            </button>

            {showPasswordForm && (
              <form onSubmit={handleChangePassword} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-150 animate-in fade-in slide-in-from-top-1 duration-200">
                {pwError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-800">
                    ⚠️ {pwError}
                  </div>
                )}
                {pwMsg && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800">
                    {pwMsg}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Contraseña Actual</label>
                  <input
                    type="password"
                    placeholder="Tu contraseña actual"
                    value={currPw}
                    onChange={(e) => setCurrPw(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:outline-none rounded-xl px-3 py-2 text-xs text-slate-800"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Nueva Contraseña</label>
                  <input
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:outline-none rounded-xl px-3 py-2 text-xs text-slate-800"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={pwLoading}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {pwLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    'Guardar Nueva Contraseña'
                  )}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Admin Panel: Authorized Emails */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4 border-b border-indigo-50 pb-2">
            <Users className="h-4.5 w-4.5 text-indigo-600" />
            <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Control de Usuarios Autorizados</h2>
          </div>

          <p className="text-xs text-slate-500 mb-4">
            Como administrador, podés pre-autorizar los correos electrónicos de tus clientes para permitirles registrarse e iniciar sesión.
          </p>

          <form onSubmit={handleAddEmail} className="flex gap-2 mb-4">
            <input
              type="email"
              placeholder="correo@cliente.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 transition"
              required
            />
            <button
              type="submit"
              disabled={adminLoading}
              className="inline-flex items-center justify-center gap-1 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
            >
              {adminLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" /> Autorizar
                </>
              )}
            </button>
          </form>

          {adminError && (
            <div className="mb-3 p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-800">
              ⚠️ {adminError}
            </div>
          )}

          {adminMsg && (
            <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800">
              {adminMsg}
            </div>
          )}

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Correos Autorizados ({authorizedList.length})</span>
            {authorizedList.map((email) => (
              <div key={email} className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-100 text-xs transition">
                <span className="font-medium text-slate-700 truncate mr-2">{email}</span>
                {email === currentUser.email ? (
                  <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-md">
                    Admin
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRemoveEmail(email)}
                    disabled={adminLoading}
                    className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                    title="Remover autorización"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* App Status Panel */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
          <Settings className="h-4.5 w-4.5 text-indigo-500" />
          <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Estado de la Aplicación</h2>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            {activated ? (
              <div className="space-y-1">
                <p className="text-sm font-bold text-emerald-800 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" /> Versión Completa Activa
                </p>
                <p className="text-xs text-slate-500">
                  ¡Felicitaciones! Has desbloqueado mudanzas ilimitadas. Tu agenda de fletes está lista para registrar todos tus servicios sin restricciones.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-bold text-amber-800 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Versión de Prueba
                </p>
                <p className="text-xs text-slate-500">
                  Estás usando el límite de demostración. Podés registrar hasta{' '}
                  <strong className="text-amber-900">{trialLimit} mudanzas</strong> en total.
                </p>
                <div className="text-xs font-mono text-slate-400 mt-2">
                  Mudanzas guardadas: {mudanzas.length} / {trialLimit}
                </div>
              </div>
            )}
          </div>

          {/* Cloud Sync Section */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-400">Resguardo en la Nube</span>
              {syncStatus === 'synced' && (
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-md">
                  Al día
                </span>
              )}
              {syncStatus === 'syncing' && (
                <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-md animate-pulse">
                  Guardando...
                </span>
              )}
              {(syncStatus === 'pending' || syncStatus === 'error') && (
                <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-md">
                  Local
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {syncStatus === 'synced' && 'Todos tus fletes están seguros y sincronizados con el servidor en la nube.'}
              {syncStatus === 'syncing' && 'Sincronizando tus últimos registros de fletes con el servidor...'}
              {syncStatus === 'pending' && 'Tienes cambios guardados en el celular listos para sincronizar con la nube.'}
              {syncStatus === 'error' && 'Sin conexión con el servidor. Tus fletes se guardarán de forma segura en tu celular hasta que tengas internet.'}
            </p>

            {onSync && (
              <button
                type="button"
                onClick={onSync}
                disabled={syncStatus === 'syncing'}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 font-bold py-2 px-3 rounded-xl text-xs cursor-pointer transition"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                {syncStatus === 'syncing' ? 'Sincronizando...' : 'Sincronizar Fletes Ahora'}
              </button>
            )}
          </div>

          {!activated && (
            <button
              onClick={onUnlockClick}
              className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold py-2.5 px-4 rounded-xl shadow-xs transition cursor-pointer active:scale-95"
            >
              <Key className="h-4 w-4" /> Ingresar Código de Activación
            </button>
          )}
        </div>
      </div>

      {/* APK & Install Guide - Only visible to administrator */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
            <Download className="h-4.5 w-4.5 text-indigo-500" />
            <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Instalación y APK Móvil</h2>
          </div>

          <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800">
              Tenés excelentes opciones para instalar, descargar y usar esta aplicación en tu teléfono:
            </p>

            <div className="space-y-2.5">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <strong className="text-slate-800 block mb-1">💡 Opción 1: Instalar como Web App (PWA) — ¡La más fácil!</strong>
                Abri la URL de la aplicación en Chrome en tu celular, tocá los tres puntos de menú y seleccioná <strong className="text-indigo-600">"Agregar a la pantalla de inicio"</strong>. Se instalará al instante como una app real, con icono en tu escritorio y pantalla completa.
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <strong className="text-slate-800 block mb-1">📦 Opción 2: Generar APK Nativo</strong>
                Si preferís un archivo <strong className="text-indigo-600">.apk</strong> instalable, podés envolver este código en un contenedor nativo. Te dejaremos las instrucciones exactas y herramientas recomendadas (como Capacitor o constructores en la nube) en un instructivo al final.
              </div>

              <div className="bg-indigo-50/50 p-3.5 rounded-xl border border-indigo-100/80 space-y-2">
                <strong className="text-indigo-950 block">💾 Descargar Iconos Oficiales (PNGs Originales Sanos)</strong>
                <p className="text-[11px] text-indigo-800 leading-normal">
                  Si al exportar el código en un archivo ZIP los iconos PNG se dañan o corrompen (un problema común de algunos extractores de texto), descargalos directamente desde acá en tu navegador. Están 100% verificados y correctos:
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href="/icon-192.png"
                    download="icon-192.png"
                    className="inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold py-2 px-3 rounded-lg text-xs transition cursor-pointer text-center"
                  >
                    <Download className="h-3.5 w-3.5" /> Icono 192x192 (PNG)
                  </a>
                  <a
                    href="/icon-512.png"
                    download="icon-512.png"
                    className="inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold py-2 px-3 rounded-lg text-xs transition cursor-pointer text-center"
                  >
                    <Download className="h-3.5 w-3.5" /> Icono 512x512 (PNG)
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Danger Zone: Reset All */}
      <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3 border-b border-rose-50 pb-2">
          <ShieldAlert className="h-4.5 w-4.5 text-rose-500" />
          <h2 className="text-xs font-bold text-rose-700 uppercase tracking-wider">Zona de Peligro</h2>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            Borra definitivamente todo el historial de fletes, clientes, mudanzas y configuraciones guardadas en tu celular. Esta acción es irreversible.
          </p>

          {showConfirmReset ? (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800 space-y-3">
              <p className="font-semibold">⚠️ ¿Estás completamente seguro de borrar todo? No podrás recuperar la agenda.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowConfirmReset(false)}
                  className="flex-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold py-1.5 px-3 rounded-lg cursor-pointer transition text-center"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    onResetAll();
                    setShowConfirmReset(false);
                  }}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-1.5 px-3 rounded-lg cursor-pointer transition text-center"
                >
                  Sí, Borrar Todo
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirmReset(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 border border-rose-200 hover:bg-rose-50 active:scale-95 text-rose-600 font-semibold py-2 px-4 rounded-xl text-xs transition cursor-pointer"
            >
              <Trash2 className="h-4 w-4" /> Borrar Todos los Datos de la Agenda
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
