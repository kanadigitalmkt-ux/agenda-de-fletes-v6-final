import { useState } from 'react';
import { Mudanza, FilterType } from '../types';
import { fmtFecha, fromMin, toMin, fmtPesos } from '../utils/helpers';
import { Calendar, Phone, MapPin, Truck, HelpCircle, Inbox, Trash2, Search, ExternalLink } from 'lucide-react';

interface AgendaListProps {
  mudanzas: Mudanza[];
  onDelete: (id: number) => void;
  onUpdateStatus: (id: number, status: 'pendiente' | 'confirmado' | 'cancelado') => void;
}

export default function AgendaList({ mudanzas, onDelete, onUpdateStatus }: AgendaListProps) {
  const [filter, setFilter] = useState<FilterType>('todas');
  const [search, setSearch] = useState('');

  // Status badges mapping
  const statusConfig = {
    pendiente: { bg: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Pendiente' },
    confirmado: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Confirmado' },
    cancelado: { bg: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Cancelado' },
  };

  const cycleStatus = (id: number, current: 'pendiente' | 'confirmado' | 'cancelado') => {
    const sequence: ('pendiente' | 'confirmado' | 'cancelado')[] = ['pendiente', 'confirmado', 'cancelado'];
    const nextIndex = (sequence.indexOf(current) + 1) % sequence.length;
    onUpdateStatus(id, sequence[nextIndex]);
  };

  // Sort chronologically
  const sorted = [...mudanzas].sort((a, b) => {
    return `${a.fecha}T${a.hora}`.localeCompare(`${b.fecha}T${b.hora}`);
  });

  // Filter logic
  const hoy = new Date().toISOString().split('T')[0];
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekStr = nextWeek.toISOString().split('T')[0];

  const filtered = sorted.filter((m) => {
    // 1. Tab filter
    if (filter === 'hoy' && m.fecha !== hoy) return false;
    if (filter === 'semana' && (m.fecha < hoy || m.fecha > nextWeekStr)) return false;

    // 2. Search text filter
    if (search.trim() !== '') {
      const q = search.toLowerCase();
      return (
        m.nombre.toLowerCase().includes(q) ||
        m.tel.includes(q) ||
        m.dir.toLowerCase().includes(q) ||
        m.tipo.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="mx-auto max-w-lg p-4 pb-20">
      {/* Search Input */}
      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400 pointer-events-none" />
        <input
          type="text"
          placeholder="Buscar por cliente, teléfono o dirección..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-2.5 text-sm text-slate-800 shadow-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition"
        />
      </div>

      {/* Filter Segmented Control */}
      <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl mb-5 shadow-inner">
        {(['todas', 'hoy', 'semana'] as FilterType[]).map((f) => {
          const isActive = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg capitalize transition cursor-pointer ${
                isActive ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f === 'todas' ? 'Todas' : f === 'hoy' ? 'Hoy' : 'Esta semana'}
            </button>
          );
        })}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center shadow-xs">
          <Inbox className="mx-auto h-12 w-12 text-slate-300 mb-2.5" />
          <h3 className="text-slate-500 font-medium text-sm">No se encontraron mudanzas</h3>
          <p className="text-xs text-slate-400 mt-1">Cambiá los filtros o agregá una nueva desde la pestaña correspondiente.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const end = fromMin(toMin(m.hora) + Math.round(m.duracion * 60));
            const total = m.precio > 0 ? m.precio * m.duracion : 0;
            const status = statusConfig[m.estado];

            return (
              <div key={m.id} className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden hover:shadow-md transition duration-200">
                {/* Card Header */}
                <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-start gap-3">
                  <div>
                    <h3 className="font-display font-bold text-slate-800 text-[15px] leading-tight">
                      {m.nombre}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-indigo-600 font-medium">
                      <Calendar className="h-3.5 w-3.5" />
                      <span className="capitalize">{fmtFecha(m.fecha)}</span>
                      <span>·</span>
                      <span className="font-mono">{m.hora} - {end}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => cycleStatus(m.id, m.estado)}
                    className={`px-3 py-1 text-xs font-semibold border rounded-full transition duration-150 cursor-pointer ${status.bg}`}
                    title="Click para cambiar estado"
                  >
                    {status.label}
                  </button>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-2.5 text-xs">
                  {/* Phone */}
                  {m.tel && (
                    <div className="flex justify-between items-center py-1 border-b border-slate-50">
                      <span className="text-slate-400 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-indigo-400" /> Teléfono</span>
                      <a
                        href={`tel:${m.tel}`}
                        className="text-indigo-600 hover:underline font-mono flex items-center gap-1 font-medium"
                      >
                        {m.tel} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  {/* Dirección */}
                  {m.dir && (
                    <div className="flex justify-between items-start py-1 border-b border-slate-50">
                      <span className="text-slate-400 flex items-center gap-1.5 flex-shrink-0 mt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-indigo-400" /> Dirección
                      </span>
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(m.dir)}`}
                        target="_blank"
                        referrerPolicy="no-referrer"
                        className="text-slate-700 hover:text-indigo-600 font-medium text-right max-w-[70%] line-clamp-2 hover:underline inline-flex items-center justify-end gap-1"
                      >
                        {m.dir} <ExternalLink className="h-3 w-3 flex-shrink-0" />
                      </a>
                    </div>
                  )}

                  {/* Detalle Mudanza */}
                  <div className="grid grid-cols-2 gap-4 py-2 bg-slate-50/50 rounded-xl px-3 my-2 border border-slate-100">
                    <div>
                      <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-0.5">Tipo y Carga</div>
                      <div className="font-semibold text-slate-800">{m.tipo || 'General'}</div>
                      <div className="text-slate-500 mt-0.5">{m.items ? `${m.items} ítems` : 'Sin carga det.'}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-0.5">Logística</div>
                      <div className="font-semibold text-slate-800">
                        {m.servicio === 'ayuda' ? 'Traslado + Descarga' : 'Solo Traslado'}
                      </div>
                      <div className="text-slate-500 mt-0.5">{m.dist ? `${m.dist} km` : 'Flete local'}</div>
                    </div>
                  </div>

                  {/* Costos */}
                  <div className="space-y-1 bg-indigo-50/40 border border-indigo-100/40 rounded-xl p-3 my-2 text-indigo-950">
                    <div className="flex justify-between">
                      <span>Duración estimada:</span>
                      <span className="font-bold font-mono">{m.duracion.toFixed(2)} hs</span>
                    </div>
                    {m.precio > 0 && (
                      <>
                        <div className="flex justify-between text-[11px] text-indigo-800/80">
                          <span>Precio por hora:</span>
                          <span className="font-mono">{fmtPesos(m.precio)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-sm border-t border-indigo-100/50 pt-1.5 mt-1">
                          <span>Total Estimado:</span>
                          <span className="font-mono text-indigo-600">{fmtPesos(total)}</span>
                        </div>
                      </>
                    )}
                    {m.pago && (
                      <div className="flex justify-between text-[11px] text-indigo-800/80 pt-1">
                        <span>Forma de pago:</span>
                        <span className="font-semibold">{m.pago}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      if (confirm(`¿Eliminar de la agenda la mudanza de ${m.nombre}?`)) {
                        onDelete(m.id);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 active:scale-95 transition text-[11px] font-semibold py-1.5 px-3 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
