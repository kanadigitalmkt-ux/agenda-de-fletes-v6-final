import { useState, useEffect } from 'react';
import { Mudanza } from '../types';
import { fmtFecha, fromMin, toMin } from '../utils/helpers';
import { Clock, AlertTriangle, MapPin, Truck, AlertCircle, Calendar, Sparkles } from 'lucide-react';

interface TimelineViewProps {
  mudanzas: Mudanza[];
}

export default function TimelineView({ mudanzas }: TimelineViewProps) {
  const [selectedFecha, setSelectedFecha] = useState(new Date().toISOString().split('T')[0]);
  const [dailyMudanzas, setDailyMudanzas] = useState<Mudanza[]>([]);
  const [conflicts, setConflicts] = useState<Set<number>>(new Set());

  useEffect(() => {
    // Filter and sort by start time
    const dayList = mudanzas
      .filter((m) => m.fecha === selectedFecha)
      .sort((a, b) => a.hora.localeCompare(b.hora));

    setDailyMudanzas(dayList);

    // Compute overlaps/conflicts
    const conflictSet = new Set<number>();
    for (let i = 0; i < dayList.length; i++) {
      const current = dayList[i];
      const startCurrent = toMin(current.hora);
      const endCurrent = startCurrent + Math.round(current.duracion * 60);

      // Check against all other daily items
      for (let j = 0; j < dayList.length; j++) {
        if (i === j) continue;
        const other = dayList[j];
        const startOther = toMin(other.hora);
        const endOther = startOther + Math.round(other.duracion * 60);

        // Standard overlap interval check
        if (startCurrent < endOther && endCurrent > startOther) {
          conflictSet.add(current.id);
          conflictSet.add(other.id);
        }
      }
    }
    setConflicts(conflictSet);
  }, [selectedFecha, mudanzas]);

  return (
    <div className="mx-auto max-w-lg p-4 pb-20">
      {/* Date Selector */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-indigo-500" />
          <span className="text-sm font-semibold text-slate-700">Ver Cronograma</span>
        </div>
        <input
          type="date"
          value={selectedFecha}
          onChange={(e) => setSelectedFecha(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-800 font-medium focus:outline-none focus:border-indigo-500 transition cursor-pointer"
        />
      </div>

      <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">
        📅 {fmtFecha(selectedFecha) || 'Seleccioná un día'}
      </h2>

      {dailyMudanzas.length === 0 ? (
        <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-10 text-center">
          <Truck className="mx-auto h-12 w-12 text-slate-300 mb-2" />
          <p className="text-sm text-slate-500 font-medium">No hay fletes programados</p>
          <p className="text-xs text-slate-400 mt-1">Este día está completamente libre de mudanzas.</p>
        </div>
      ) : (
        <div className="relative pl-6 border-l-2 border-indigo-100 space-y-6">
          {dailyMudanzas.map((m, index) => {
            const isConflicting = conflicts.has(m.id);
            const startMins = toMin(m.hora);
            const endMins = startMins + Math.round(m.duracion * 60);
            const endTimeStr = fromMin(endMins);

            return (
              <div key={m.id} className="relative group">
                {/* Visual Connector Dot */}
                <div
                  className={`absolute -left-[33px] top-1.5 w-4 h-4 rounded-full border-4 border-white shadow-sm flex items-center justify-center transition-all duration-300 ${
                    isConflicting
                      ? 'bg-rose-500 ring-4 ring-rose-100 animate-pulse'
                      : 'bg-indigo-600 ring-4 ring-indigo-50'
                  }`}
                />

                {/* Card Container */}
                <div
                  className={`rounded-2xl border p-4 shadow-xs transition duration-200 ${
                    isConflicting
                      ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                      : 'bg-white border-slate-100 text-slate-900 hover:shadow-md'
                  }`}
                >
                  {/* Overlap Alarm Badge */}
                  {isConflicting && (
                    <div className="mb-2.5 inline-flex items-center gap-1 bg-rose-100 text-rose-800 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border border-rose-200">
                      <AlertTriangle className="h-3 w-3 text-rose-600" /> Conflicto de Horario
                    </div>
                  )}

                  {/* Top Line */}
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <h4 className="font-display font-bold text-[15px] leading-tight group-hover:text-indigo-600 transition">
                        {m.nombre}
                      </h4>
                      <p className="text-xs text-slate-400 font-medium font-mono mt-0.5">
                        {m.hora} - {endTimeStr} ({m.duracion.toFixed(2)} hs)
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                        m.estado === 'confirmado'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : m.estado === 'cancelado'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {m.estado}
                    </span>
                  </div>

                  {/* Location Info */}
                  {m.dir && (
                    <div className="flex items-start gap-1.5 mt-3 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{m.dir}</span>
                    </div>
                  )}

                  {/* Mudanza Stats */}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {m.tipo || 'General'} · {m.servicio === 'ayuda' ? 'Traslado + Carga' : 'Solo Traslado'}
                    </span>
                    {m.precio > 0 && (
                      <span className="font-mono font-bold text-slate-700">
                        ${Math.round(m.precio * m.duracion).toLocaleString('es-AR')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
