import { TabId } from '../types';
import { Truck, PlusCircle, Calendar, Clock, Settings, ShieldCheck, Key, RefreshCw, Check, AlertCircle } from 'lucide-react';

interface HeaderProps {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  activated: boolean;
  onUnlockClick: () => void;
  syncStatus?: 'synced' | 'pending' | 'syncing' | 'error';
  onSync?: () => void;
}

export default function Header({ activeTab, setActiveTab, activated, onUnlockClick, syncStatus = 'synced', onSync }: HeaderProps) {
  const tabs = [
    { id: 'nueva' as TabId, label: 'Nueva', icon: PlusCircle },
    { id: 'agenda' as TabId, label: 'Agenda', icon: Calendar },
    { id: 'timeline' as TabId, label: 'Timeline', icon: Clock },
    { id: 'config' as TabId, label: 'Config', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-50 bg-indigo-600 text-white shadow-md">
      <div className="mx-auto max-w-lg px-4 pt-4 pb-2">
        {/* Branding & Status */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/10 rounded-lg">
              <Truck className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight leading-none">Fletes JP</h1>
              
              {/* Sync Status Badge */}
              <div className="mt-1 flex items-center">
                {syncStatus === 'synced' && (
                  <span className="text-[10px] text-emerald-200 font-medium inline-flex items-center gap-1">
                    <Check className="h-3 w-3" /> Sincronizado
                  </span>
                )}
                {syncStatus === 'syncing' && (
                  <span className="text-[10px] text-indigo-200 font-medium inline-flex items-center gap-1">
                    <RefreshCw className="h-3 w-3 animate-spin" /> Guardando...
                  </span>
                )}
                {(syncStatus === 'pending' || syncStatus === 'error') && (
                  <button
                    onClick={onSync}
                    title="Hacer clic para intentar sincronizar fletes con el servidor"
                    className="text-[10px] text-amber-200 hover:text-white font-semibold inline-flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 active:scale-95 transition px-1.5 py-0.5 rounded border border-amber-500/20 cursor-pointer"
                  >
                    <AlertCircle className="h-3 w-3" /> Sincronizar Fletes 🔄
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            {activated ? (
              <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs px-2.5 py-1 rounded-full font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" /> PRO ✓
              </span>
            ) : (
              <button
                onClick={onUnlockClick}
                className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 active:scale-95 transition border border-amber-500/30 text-xs px-2.5 py-1 rounded-full font-semibold cursor-pointer"
              >
                <Key className="h-3.5 w-3.5" /> PRUEBA
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex justify-between items-center bg-indigo-700/40 p-1 rounded-xl">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center gap-1 flex-1 py-2 text-xs font-medium rounded-lg transition-all duration-200 cursor-pointer ${
                  isActive ? 'text-white bg-indigo-600/80 shadow-sm' : 'text-indigo-200 hover:text-white hover:bg-indigo-700/20'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
