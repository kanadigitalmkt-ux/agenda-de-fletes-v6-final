import { useState, useEffect } from 'react';
import { Mudanza, TabId } from './types';
import Header from './components/Header';
import NuevaMudanza from './components/NuevaMudanza';
import AgendaList from './components/AgendaList';
import TimelineView from './components/TimelineView';
import ConfigPanel from './components/ConfigPanel';
import ActivationModal from './components/ActivationModal';
import LoginScreen from './components/LoginScreen';
import { getApiUrl } from './utils/apiConfig';

const TRIAL_LIMIT = 5;
const ACTIVATION_CODE = 'FLET-2025';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('nueva');
  const [mudanzas, setMudanzas] = useState<Mudanza[]>([]);
  const [activated, setActivated] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<{ email: string; nombre: string; activated: boolean; isLocal?: boolean } | null>(null);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'pending' | 'syncing' | 'error'>('synced');

  // Load session from localStorage on mount
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('fletes_current_user_obj');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
        setActivated(parsedUser.activated);
      }
    } catch (error) {
      console.error('Error loading stored session:', error);
    }
  }, []);

  // Fetch mudanzas when currentUser changes
  useEffect(() => {
    if (currentUser) {
      fetchMudanzas(currentUser.email);
      setActivated(currentUser.activated);
    }
  }, [currentUser]);

  // Auto-sync when device gets internet connection back
  useEffect(() => {
    const handleOnline = () => {
      if (currentUser && !currentUser.isLocal) {
        const localKey = `fletes_local_mudanzas_${currentUser.email}`;
        const localData = localStorage.getItem(localKey);
        const localList: Mudanza[] = localData ? JSON.parse(localData) : [];
        syncWithServer(currentUser.email, localList);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [currentUser, mudanzas]);

  const syncWithServer = async (email: string, localList: Mudanza[]) => {
    setSyncStatus('syncing');
    try {
      const response = await fetch(getApiUrl('/api/mudanzas/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userEmail: email, mudanzas: localList })
      });
      if (response.ok) {
        const data = await response.json();
        const serverList = data.mudanzas || [];
        localStorage.setItem(`fletes_local_mudanzas_${email}`, JSON.stringify(serverList));
        setMudanzas(serverList);
        setSyncStatus('synced');
        return true;
      } else {
        setSyncStatus('error');
        return false;
      }
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncStatus('error');
      return false;
    }
  };

  const handleForceSync = async () => {
    if (!currentUser) return;
    const localKey = `fletes_local_mudanzas_${currentUser.email}`;
    const localData = localStorage.getItem(localKey);
    const localList: Mudanza[] = localData ? JSON.parse(localData) : [];
    const success = await syncWithServer(currentUser.email, localList);
    if (success) {
      alert('🎉 ¡Fletes sincronizados con el servidor con éxito!');
    } else {
      alert('⚠️ No se pudo sincronizar. Por favor, verificá tu conexión a internet.');
    }
  };

  const fetchMudanzas = async (email: string) => {
    // 1. Cargar local primero (rápido y offline)
    const localKey = `fletes_local_mudanzas_${email}`;
    let localList: Mudanza[] = [];
    try {
      const localData = localStorage.getItem(localKey);
      if (localData) {
        localList = JSON.parse(localData);
        setMudanzas(localList);
      }
    } catch (e) {
      console.error('Error loading local mudanzas:', e);
    }

    // 2. Sincronizar con el servidor en segundo plano
    if (currentUser?.isLocal) {
      setSyncStatus('synced');
      return;
    }
    setSyncStatus('syncing');
    try {
      const response = await fetch(getApiUrl('/api/mudanzas/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userEmail: email, mudanzas: localList })
      });
      if (response.ok) {
        const data = await response.json();
        const serverList = data.mudanzas || [];
        localStorage.setItem(localKey, JSON.stringify(serverList));
        setMudanzas(serverList);
        setSyncStatus('synced');
      } else {
        setSyncStatus('error');
      }
    } catch (error) {
      console.error('Error syncing/fetching fletes from server:', error);
      setSyncStatus('error');
    }
  };

  const handleSaveMudanza = async (nueva: Omit<Mudanza, 'id'>) => {
    if (!currentUser) return;

    // 1. Guardar localmente de inmediato
    const localKey = `fletes_local_mudanzas_${currentUser.email}`;
    const nextId = Date.now();
    const newMudanza: Mudanza = { ...nueva, id: nextId };
    const updatedList = [...mudanzas, newMudanza];
    
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    setMudanzas(updatedList);
    setActiveTab('agenda');
    alert(`✅ Flete guardado en el celular.`);

    // 2. Intentar guardar en servidor
    if (currentUser.isLocal) {
      setSyncStatus('synced');
      return;
    }
    try {
      setSyncStatus('syncing');
      const response = await fetch(getApiUrl('/api/mudanzas'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userEmail: currentUser.email, mudanza: nueva })
      });

      if (response.ok) {
        setSyncStatus('synced');
        await fetchMudanzas(currentUser.email); // Recargar para sincronizar ids
      } else {
        setSyncStatus('pending');
      }
    } catch (error) {
      console.error('Error saving flete on server:', error);
      setSyncStatus('pending');
    }
  };

  const handleDeleteMudanza = async (id: number) => {
    if (!currentUser) return;

    // 1. Eliminar localmente de inmediato
    const localKey = `fletes_local_mudanzas_${currentUser.email}`;
    const updatedList = mudanzas.filter(m => m.id !== id);
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    setMudanzas(updatedList);

    // 2. Intentar eliminar en servidor
    if (currentUser.isLocal) {
      setSyncStatus('synced');
      return;
    }
    try {
      setSyncStatus('syncing');
      const response = await fetch(getApiUrl(`/api/mudanzas/${id}?userEmail=${encodeURIComponent(currentUser.email)}`), {
        method: 'DELETE'
      });
      if (response.ok) {
        setSyncStatus('synced');
      } else {
        setSyncStatus('pending');
      }
    } catch (error) {
      console.error('Error deleting flete on server:', error);
      setSyncStatus('pending');
    }
  };

  const handleUpdateStatus = async (id: number, status: 'pendiente' | 'confirmado' | 'cancelado') => {
    if (!currentUser) return;

    // 1. Actualizar localmente de inmediato
    const localKey = `fletes_local_mudanzas_${currentUser.email}`;
    const updatedList = mudanzas.map(m => m.id === id ? { ...m, status } : m);
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    setMudanzas(updatedList);

    // 2. Intentar actualizar en servidor
    if (currentUser.isLocal) {
      setSyncStatus('synced');
      return;
    }
    try {
      setSyncStatus('syncing');
      const response = await fetch(getApiUrl(`/api/mudanzas/${id}/status`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userEmail: currentUser.email, status })
      });
      if (response.ok) {
        setSyncStatus('synced');
      } else {
        setSyncStatus('pending');
      }
    } catch (error) {
      console.error('Error updating status on server:', error);
      setSyncStatus('pending');
    }
  };

  const handleActivateApp = async (success: boolean) => {
    if (success && currentUser) {
      if (currentUser.isLocal) {
        const updatedUser = { ...currentUser, activated: true };
        setCurrentUser(updatedUser);
        localStorage.setItem('fletes_current_user_obj', JSON.stringify(updatedUser));
        setActivated(true);
        setSyncStatus('synced');
        return;
      }
      try {
        setSyncStatus('syncing');
        const response = await fetch(getApiUrl('/api/auth/activate'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: currentUser.email, code: 'FLET-2025' })
        });
        if (response.ok) {
          const updatedUser = { ...currentUser, activated: true };
          setCurrentUser(updatedUser);
          localStorage.setItem('fletes_current_user_obj', JSON.stringify(updatedUser));
          setActivated(true);
          setSyncStatus('synced');
        }
      } catch (error) {
        console.error('Error activating app:', error);
        // Permitir activarlo localmente si está offline temporalmente
        const updatedUser = { ...currentUser, activated: true };
        setCurrentUser(updatedUser);
        localStorage.setItem('fletes_current_user_obj', JSON.stringify(updatedUser));
        setActivated(true);
        setSyncStatus('pending');
      }
    }
  };

  const handleResetAll = async () => {
    if (!currentUser) return;
    if (confirm('¿Estás seguro de que querés vaciar todo el registro?')) {
      const localKey = `fletes_local_mudanzas_${currentUser.email}`;
      localStorage.removeItem(localKey);
      setMudanzas([]);

      if (currentUser.isLocal) {
        setSyncStatus('synced');
        return;
      }
      try {
        setSyncStatus('syncing');
        const response = await fetch(getApiUrl('/api/mudanzas/reset'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userEmail: currentUser.email })
        });
        if (response.ok) {
          setSyncStatus('synced');
        } else {
          setSyncStatus('pending');
        }
      } catch (error) {
        console.error('Error resetting database:', error);
        setSyncStatus('pending');
      }
    }
  };

  const handleLoginSuccess = (email: string, nombre: string, activatedUser: boolean, isLocalMode: boolean = false) => {
    const userSession = { email, nombre, activated: activatedUser, isLocal: isLocalMode };
    setCurrentUser(userSession);
    localStorage.setItem('fletes_current_user_obj', JSON.stringify(userSession));
    setActivated(activatedUser);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('fletes_current_user_obj');
  };

  // If there is no logged-in user, render the Login/Registration gate
  if (currentUser === null) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans flex flex-col">
      {/* App Bar Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activated={activated}
        onUnlockClick={() => setIsModalOpen(true)}
        syncStatus={syncStatus}
        onSync={handleForceSync}
      />

      {/* Main Tab Screen Area */}
      <main className="flex-1 w-full overflow-y-auto">
        {activeTab === 'nueva' && (
          <NuevaMudanza
            mudanzas={mudanzas}
            onSave={handleSaveMudanza}
            activated={activated}
            onUnlockClick={() => setIsModalOpen(true)}
            trialLimit={TRIAL_LIMIT}
          />
        )}

        {activeTab === 'agenda' && (
          <AgendaList
            mudanzas={mudanzas}
            onDelete={handleDeleteMudanza}
            onUpdateStatus={handleUpdateStatus}
          />
        )}

        {activeTab === 'timeline' && <TimelineView mudanzas={mudanzas} />}

        {activeTab === 'config' && (
          <ConfigPanel
            mudanzas={mudanzas}
            activated={activated}
            onUnlockClick={() => setIsModalOpen(true)}
            onResetAll={handleResetAll}
            trialLimit={TRIAL_LIMIT}
            currentUser={currentUser}
            onLogout={handleLogout}
            syncStatus={syncStatus}
            onSync={handleForceSync}
          />
        )}
      </main>

      {/* Floating unlock triggers for trial limits */}
      {!activated && mudanzas.length > 0 && activeTab !== 'config' && (
        <div className="fixed bottom-4 right-4 z-40">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 active:scale-95 transition text-amber-950 text-xs font-bold px-4 py-2.5 rounded-full shadow-lg border border-amber-400/30 cursor-pointer"
          >
            🔑 Activar PRO
          </button>
        </div>
      )}

      {/* Unlock / Activation dialog */}
      <ActivationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onActivate={handleActivateApp}
        correctCode={ACTIVATION_CODE}
      />
    </div>
  );
}
