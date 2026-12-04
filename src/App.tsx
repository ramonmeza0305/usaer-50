import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Menu, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MethodologyView } from './components/MethodologyView';
import { PsychologistDashboard } from './components/PsychologistDashboard';
import { TeacherSurvey, WorkshopSettings } from './components/TeacherSurvey';
import {
  DEFAULT_SESSION_CODE,
  DEFAULT_SESSION_LABEL,
  sanitizeSessionCode,
} from './data/surveyItems';
import {
  auth,
  checkIsAdminUser,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';

type ActiveTab = 'survey' | 'methodology' | 'admin';

function MainApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('survey');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState<boolean>(false);

  const [workshopSettings, setWorkshopSettings] = useState<WorkshopSettings>({
    activeSessionCode: DEFAULT_SESSION_CODE,
    activeSessionLabel: DEFAULT_SESSION_LABEL,
    isOpen: true,
  });
  const [settingsLoaded, setSettingsLoaded] = useState<boolean>(false);

  const [urlSessionCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const sesion = params.get('sesion') || params.get('session');
    return sesion ? sanitizeSessionCode(sesion) : null;
  });

  useEffect(() => {
    testConnection();
  }, []);

  const refreshAdminStatus = useCallback(async (targetUser: User | null) => {
    if (!targetUser) {
      setIsAdmin(false);
      setAdminCheckLoading(false);
      return;
    }

    setAdminCheckLoading(true);
    try {
      const verified = await checkIsAdminUser(targetUser);
      setIsAdmin(verified);
    } finally {
      setAdminCheckLoading(false);
    }
  }, []);

  // Listen to auth state and verify admin authorization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      await refreshAdminStatus(currentUser);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [refreshAdminStatus]);

  // Subscribe to public single document /settings/workshop (contains zero PII)
  useEffect(() => {
    const ref = doc(db, 'settings', 'workshop');
    const unsubscribe = onSnapshot(
      ref,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setWorkshopSettings({
            activeSessionCode: String(
              data.activeSessionCode || DEFAULT_SESSION_CODE
            ),
            activeSessionLabel: String(
              data.activeSessionLabel || DEFAULT_SESSION_LABEL
            ),
            isOpen: typeof data.isOpen === 'boolean' ? data.isOpen : true,
          });
        }
        setSettingsLoaded(true);
      },
      (error) => {
        setSettingsLoaded(true);
        try {
          handleFirestoreError(error, OperationType.GET, 'settings/workshop');
        } catch {
          // Mantiene la configuración predeterminada abierta si falla temporalmente la lectura pública
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F7] text-[#18221F]">
      {/* Top Bar Contract: Brand wordmark — Nav links — 1 Primary Action + Mobile Drawer */}
      <header className="bg-white border-b border-[#E2E7E4] no-print relative z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('survey')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#18221F] whitespace-nowrap shrink-0 text-left"
          >
            USAER 50
          </button>

          {/* Navegación escritorio (md+) */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5B6863]"
          >
            <button
              type="button"
              onClick={() => handleNavigate('survey')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'survey'
                  ? 'text-[#18221F] border-[#0F766E]'
                  : 'border-transparent hover:text-[#18221F]'
              }`}
            >
              Cuestionario
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('methodology')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'methodology'
                  ? 'text-[#18221F] border-[#0F766E]'
                  : 'border-transparent hover:text-[#18221F]'
              }`}
            >
              Metodología
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'admin'
                  ? 'text-[#18221F] border-[#0F766E]'
                  : 'border-transparent hover:text-[#18221F]'
              }`}
            >
              Panel del administrador
            </button>
          </nav>

          {/* Acción principal escritorio */}
          <div className="hidden md:flex items-center shrink-0">
            {activeTab !== 'survey' ? (
              <button
                type="button"
                onClick={() => handleNavigate('survey')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Responder cuestionario
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="px-4 py-2 text-xs font-semibold text-[#18221F] border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Panel del administrador
              </button>
            )}
          </div>

          {/* Botón de menú móvil (< md) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="md:hidden inline-flex items-center gap-2 px-3 py-2 min-h-[40px] border border-[#D4DDD8] bg-white rounded-lg text-xs font-semibold text-[#18221F] whitespace-nowrap shrink-0"
          >
            {mobileMenuOpen ? (
              <>
                <X className="w-4 h-4" />
                <span>Cerrar</span>
              </>
            ) : (
              <>
                <Menu className="w-4 h-4" />
                <span>Menú</span>
              </>
            )}
          </button>
        </div>

        {/* Menú desplegable para teléfono */}
        {mobileMenuOpen && (
          <nav
            aria-label="Menú móvil"
            className="md:hidden border-t border-[#E2E7E4] bg-white px-4 py-3 space-y-1.5"
          >
            <button
              type="button"
              onClick={() => handleNavigate('survey')}
              className={`w-full text-left px-3.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                activeTab === 'survey'
                  ? 'bg-[#0F766E]/10 text-[#0F766E] font-semibold'
                  : 'text-[#2D3A36] hover:bg-[#F7F8F7]'
              }`}
            >
              <span>Cuestionario</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('methodology')}
              className={`w-full text-left px-3.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                activeTab === 'methodology'
                  ? 'bg-[#0F766E]/10 text-[#0F766E] font-semibold'
                  : 'text-[#2D3A36] hover:bg-[#F7F8F7]'
              }`}
            >
              <span>Metodología</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className={`w-full text-left px-3.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                activeTab === 'admin'
                  ? 'bg-[#0F766E]/10 text-[#0F766E] font-semibold'
                  : 'text-[#2D3A36] hover:bg-[#F7F8F7]'
              }`}
            >
              <span>Panel del administrador</span>
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {activeTab === 'survey' && (
          <TeacherSurvey
            workshopSettings={workshopSettings}
            settingsLoaded={settingsLoaded}
            urlSessionCode={urlSessionCode}
          />
        )}
        {activeTab === 'methodology' && (
          <MethodologyView onGoToSurvey={() => handleNavigate('survey')} />
        )}
        {activeTab === 'admin' && (
          <PsychologistDashboard
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            adminCheckLoading={adminCheckLoading}
            workshopSettings={workshopSettings}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E7E4] bg-white py-6 mt-12 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5B6863]">
          <span>USAER 50 · Termómetro de Desgaste Docente</span>
          <span>Captura anónima sin registro de datos personales</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
