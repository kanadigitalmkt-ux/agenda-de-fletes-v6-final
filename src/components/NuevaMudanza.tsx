import { useState, useEffect, FormEvent } from 'react';
import { Mudanza } from '../types';
import { estimateDuration, toMin, fromMin } from '../utils/helpers';
import { PlusCircle, Calendar, Users, Briefcase, DollarSign, Clock, MapPin, Sparkles, Key } from 'lucide-react';

interface NuevaMudanzaProps {
  mudanzas: Mudanza[];
  onSave: (nueva: Omit<Mudanza, 'id'>) => void;
  activated: boolean;
  onUnlockClick: () => void;
  trialLimit: number;
}

export default function NuevaMudanza({
  mudanzas,
  onSave,
  activated,
  onUnlockClick,
  trialLimit,
}: NuevaMudanzaProps) {
  // Form state
  const [nombre, setNombre] = useState('');
  const [tel, setTel] = useState('');
  const [dir, setDir] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [hora, setHora] = useState('');
  const [tipo, setTipo] = useState('');
  const [items, setItems] = useState('');
  const [servicio, setServicio] = useState<'solo' | 'ayuda'>('solo');
  const [dist, setDist] = useState('');
  const [tiempoManual, setTiempoManual] = useState('');
  const [precio, setPrecio] = useState('');
  const [pago, setPago] = useState('');

  // Derived states
  const [duration, setDuration] = useState(1);
  const [endStr, setEndStr] = useState('');
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);

  // Calculate duration and preview
  useEffect(() => {
    const itemsNum = parseInt(items) || 0;
    const distNum = parseFloat(dist) || 0;
    const computedDuration = estimateDuration(itemsNum, servicio, distNum, tiempoManual);
    setDuration(computedDuration);

    if (hora) {
      const startMinutes = toMin(hora);
      const endMinutes = startMinutes + Math.round(computedDuration * 60);
      setEndStr(fromMin(endMinutes));

      // Check conflicts
      const startNew = toMin(hora);
      const endNew = startNew + Math.round(computedDuration * 60);

      const conflicts = mudanzas.filter((m) => {
        if (m.fecha !== fecha) return false;
        const ms = toMin(m.hora);
        const me = ms + Math.round(m.duracion * 60);
        return startNew < me && endNew > ms;
      });

      if (conflicts.length > 0) {
        const c = conflicts[0];
        const cEnd = fromMin(toMin(c.hora) + Math.round(c.duracion * 60));
        setConflictMsg(
          `Conflicto con "${c.nombre}" (${c.hora}–${cEnd}). Próximo horario disponible: ${cEnd}`
        );
      } else {
        setConflictMsg(null);
      }
    } else {
      setEndStr('');
      setConflictMsg(null);
    }
  }, [items, servicio, dist, tiempoManual, hora, fecha, mudanzas]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre || !fecha || !hora) {
      alert('Por favor, completá los campos obligatorios: Nombre, Fecha y Hora.');
      return;
    }

    if (!activated && mudanzas.length >= trialLimit) {
      onUnlockClick();
      return;
    }

    // Check conflict on submit
    if (conflictMsg) {
      if (!confirm(`Hay un conflicto de horario para ese día.\n¿Deseás guardar la mudanza de todas formas?`)) {
        return;
      }
    }

    onSave({
      nombre,
      tel,
      dir,
      fecha,
      hora,
      tipo,
      items: parseInt(items) || 0,
      servicio,
      dist: parseFloat(dist) || 0,
      duracion: duration,
      precio: parseFloat(precio) || 0,
      pago,
      estado: 'pendiente',
    });

    // Reset Form
    setNombre('');
    setTel('');
    setDir('');
    setFecha(new Date().toISOString().split('T')[0]);
    setHora('');
    setTipo('');
    setItems('');
    setServicio('solo');
    setDist('');
    setTiempoManual('');
    setPrecio('');
    setPago('');
  };

  const isLimitReached = !activated && mudanzas.length >= trialLimit;
  const remaining = Math.max(0, trialLimit - mudanzas.length);

  return (
    <div className="mx-auto max-w-lg p-4 pb-20">
      {/* Trial Status Banner */}
      <div
        className={`mb-4 flex items-center justify-between p-3.5 rounded-xl border ${
          activated
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}
      >
        <div className="flex items-center gap-2">
          <Sparkles className={`h-5 w-5 ${activated ? 'text-emerald-500' : 'text-amber-500'}`} />
          <p className="text-sm">
            {activated ? (
              <span>Versión completa activa — mudanzas ilimitadas.</span>
            ) : (
              <span>
                Modo prueba: podés cargar hasta <strong>{trialLimit} mudanzas</strong>.
              </span>
            )}
          </p>
        </div>
        {!activated && (
          <span className="font-mono bg-amber-200/50 text-amber-900 text-xs px-2.5 py-1 rounded-full font-semibold">
            {remaining} disp.
          </span>
        )}
      </div>

      {isLimitReached ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center shadow-sm">
          <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-3">
            <Key className="h-6 w-6 text-red-600" />
          </div>
          <h3 className="font-display font-semibold text-lg text-red-900 mb-1">
            🔒 Límite de prueba alcanzado
          </h3>
          <p className="text-sm text-red-700/80 mb-5">
            Llegaste a las {trialLimit} mudanzas permitidas en el modo de prueba. Activá la versión completa con tu código para seguir registrando fletes de manera ilimitada.
          </p>
          <button
            onClick={onUnlockClick}
            className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-amber-950 font-semibold py-3 px-4 rounded-xl shadow-md cursor-pointer transition active:scale-[0.98]"
          >
            <Key className="h-4 w-4" /> Ingresar código de activación
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Conflict Notification Banner */}
          {conflictMsg && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800 flex items-start gap-2.5 shadow-sm animate-pulse">
              <span className="text-rose-500 text-base">⚠️</span>
              <p>{conflictMsg}</p>
            </div>
          )}

          {/* Time & Duration Live Preview */}
          {hora && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-600" />
                <span className="font-medium">
                  Inicio <strong className="font-mono text-emerald-900">{hora}</strong> → Fin estimado <strong className="font-mono text-emerald-900">{endStr}</strong>
                </span>
              </div>
              <span className="bg-emerald-200/50 text-emerald-900 font-mono px-2 py-0.5 rounded font-semibold text-[11px]">
                {duration.toFixed(2)} hs
              </span>
            </div>
          )}

          {/* Section: Cliente */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-100">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
              <Users className="h-4 w-4 text-indigo-500" />
              <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Datos del Cliente</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: María González"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Teléfono</label>
                  <input
                    type="tel"
                    placeholder="Ej: 3515432109"
                    value={tel}
                    onChange={(e) => setTel(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tipo de Mudanza</label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                  >
                    <option value="">Seleccionar...</option>
                    <option value="Casa completa">Casa completa</option>
                    <option value="Departamento">Departamento</option>
                    <option value="Oficina">Oficina</option>
                    <option value="Habitación">Habitación</option>
                    <option value="Galpón">Galpón</option>
                    <option value="Pequeño flete">Pequeño flete</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Dirección (Origen / Destino)</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Calle, número, piso — origen y destino"
                    value={dir}
                    onChange={(e) => setDir(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section: Horario */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-100">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
              <Calendar className="h-4 w-4 text-indigo-500" />
              <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Fecha y Horario</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Día *</label>
                <input
                  type="date"
                  required
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Hora de Inicio *</label>
                <input
                  type="time"
                  required
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Section: Cargo & Logistics */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-100">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
              <Briefcase className="h-4 w-4 text-indigo-500" />
              <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Carga y Logística</h2>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Cant. Ítems Aprox.</label>
                  <input
                    type="number"
                    placeholder="Ej: 15"
                    min="1"
                    value={items}
                    onChange={(e) => setItems(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Distancia (km)</label>
                  <input
                    type="number"
                    placeholder="Ej: 25"
                    min="0"
                    value={dist}
                    onChange={(e) => setDist(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tipo de Servicio</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setServicio('solo')}
                      className={`py-2 px-3 text-xs font-medium rounded-xl border transition ${
                        servicio === 'solo'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Solo Traslado
                    </button>
                    <button
                      type="button"
                      onClick={() => setServicio('ayuda')}
                      className={`py-2 px-3 text-xs font-medium rounded-xl border transition ${
                        servicio === 'ayuda'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Traslado + Carga/Descarga
                    </button>
                  </div>
                </div>

                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Tiempo Manual Estimado (hs — Opcional)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="Fuerza cálculo estimado si ponés valor"
                    value={tiempoManual}
                    onChange={(e) => setTiempoManual(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section: Precios */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-100">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
              <DollarSign className="h-4 w-4 text-indigo-500" />
              <h2 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Presupuesto y Cobro</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Precio por Hora ($)</label>
                <input
                  type="number"
                  placeholder="Ej: 5000"
                  min="0"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Método de Pago</label>
                <select
                  value={pago}
                  onChange={(e) => setPago(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition"
                >
                  <option value="">Seleccionar...</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Mercado Pago">Mercado Pago</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Mixto">Mixto</option>
                </select>
              </div>
            </div>

            {precio && duration > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-sm font-medium">
                <span className="text-slate-500">Monto total estimado:</span>
                <span className="text-lg font-bold text-slate-900 font-mono">
                  ${Math.round(parseFloat(precio) * duration).toLocaleString('es-AR')}
                </span>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition text-white font-semibold py-3 px-4 rounded-xl shadow-md cursor-pointer"
          >
            <PlusCircle className="h-5 w-5" /> Guardar Mudanza
          </button>
        </form>
      )}
    </div>
  );
}
