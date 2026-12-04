import React, { useEffect, useMemo, useState } from 'react';
import {
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  Copy,
  Download,
  Lock,
  LogIn,
  LogOut,
  Minimize2,
  Presentation,
  Printer,
  QrCode,
  Save,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  classifySubscale,
  DEFAULT_SESSION_CODE,
  DEFAULT_SESSION_LABEL,
  getWorkshopFocusRecommendation,
  sanitizeSessionCode,
  SESSION_CODE_MAX_LENGTH,
  SESSION_CODE_REGEX,
  SESSION_LABEL_MAX_LENGTH,
  SUBSCALE_META,
  SubscaleKey,
  SubscaleScores,
  SURVEY_ITEMS,
} from '../data/surveyItems';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAILS,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { ResultsCharts } from './ResultsCharts';
import { WorkshopSettings } from './TeacherSurvey';

interface StoredResponse {
  id: string;
  answers: number[];
  subscales: SubscaleScores;
  sessionCode: string;
  createdAt: Date | null;
}

interface PsychologistDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  workshopSettings: WorkshopSettings;
}

const SUBSCALE_KEYS: SubscaleKey[] = [
  'exhaustion',
  'depersonalization',
  'accomplishment',
];

export function PsychologistDashboard({
  user,
  authReady,
  isAdmin,
  adminCheckLoading,
  workshopSettings,
}: PsychologistDashboardProps) {
  const [responses, setResponses] = useState<StoredResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState<boolean>(false);
  const [responsesError, setResponsesError] = useState<string | null>(null);
  const [listenerRetryTick, setListenerRetryTick] = useState<number>(0);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [selectedDimension, setSelectedDimension] = useState<
    SubscaleKey | 'ALL'
  >('ALL');

  // Workshop settings editor state
  const [sessionCodeDraft, setSessionCodeDraft] = useState<string>(
    workshopSettings.activeSessionCode || DEFAULT_SESSION_CODE
  );
  const [sessionLabelDraft, setSessionLabelDraft] = useState<string>(
    workshopSettings.activeSessionLabel || DEFAULT_SESSION_LABEL
  );
  const [isOpenDraft, setIsOpenDraft] = useState<boolean>(
    workshopSettings.isOpen
  );
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // QR code & projection mode
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isProjectionMode, setIsProjectionMode] = useState<boolean>(false);

  // Filters & table state
  const [sessionFilter, setSessionFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [itemSortMode, setItemSortMode] = useState<'order' | 'highest'>(
    'highest'
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setSessionCodeDraft(
      workshopSettings.activeSessionCode || DEFAULT_SESSION_CODE
    );
    setSessionLabelDraft(
      workshopSettings.activeSessionLabel || DEFAULT_SESSION_LABEL
    );
    setIsOpenDraft(workshopSettings.isOpen);
  }, [workshopSettings]);

  useEffect(() => {
    if (!isProjectionMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProjectionMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isProjectionMode]);

  const directSurveyUrl = useMemo(() => {
    const code = sanitizeSessionCode(
      workshopSettings.activeSessionCode || DEFAULT_SESSION_CODE
    );
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/?sesion=${encodeURIComponent(code)}`;
  }, [workshopSettings.activeSessionCode]);

  useEffect(() => {
    if (!directSurveyUrl) return;
    let cancelled = false;
    QRCode.toDataURL(directSurveyUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#18221F', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [directSurveyUrl]);

  // Attach onSnapshot ONLY when auth is ready and user is a verified admin
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setResponses([]);
      setLoadingResponses(false);
      return;
    }

    setLoadingResponses(true);
    setResponsesError(null);
    const q = query(
      collection(db, 'responses'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: StoredResponse[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const ts = data.createdAt as Timestamp | undefined;
          return {
            id: docSnap.id,
            answers: Array.isArray(data.answers) ? data.answers : [],
            subscales: data.subscales ?? {
              exhaustion: 0,
              depersonalization: 0,
              accomplishment: 0,
            },
            sessionCode: String(data.sessionCode ?? DEFAULT_SESSION_CODE),
            createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
          };
        });
        setResponses(rows);
        setResponsesError(null);
        setLoadingResponses(false);
      },
      (error) => {
        setLoadingResponses(false);
        const raw = error instanceof Error ? error.message.toLowerCase() : '';
        setResponsesError(
          raw.includes('permission')
            ? 'La base de datos rechazó la lectura. Verifica haber iniciado sesión con la cuenta Google autorizada rmezag@bcedu.mx.'
            : 'No se pudo sincronizar con la base de datos. Revisa tu conexión e intenta nuevamente.'
        );
        try {
          handleFirestoreError(error, OperationType.LIST, 'responses');
        } catch {
          // Error estructurado registrado en consola; se muestra aviso recuperable en UI
        }
      }
    );

    return () => unsubscribe();
  }, [authReady, user, isAdmin, listenerRetryTick]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError(
          'Se cerró la ventana de inicio de sesión antes de completar.'
        );
      } else {
        setAuthError(`No se pudo iniciar sesión con Google: ${msg}`);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettings) return;

    const cleanCode = sanitizeSessionCode(sessionCodeDraft);
    const cleanLabel = sessionLabelDraft.trim().slice(0, SESSION_LABEL_MAX_LENGTH);

    if (
      !cleanCode ||
      cleanCode.length > SESSION_CODE_MAX_LENGTH ||
      !SESSION_CODE_REGEX.test(cleanCode)
    ) {
      setSettingsFeedback({
        type: 'error',
        text: 'El código de sesión solo puede incluir letras, números, guiones (-) o guion bajo (_), máximo 40 caracteres.',
      });
      return;
    }

    if (!cleanLabel) {
      setSettingsFeedback({
        type: 'error',
        text: 'Escribe un nombre legible para la sesión o plantel (máximo 80 caracteres).',
      });
      return;
    }

    setSavingSettings(true);
    setSettingsFeedback(null);

    try {
      await setDoc(doc(db, 'settings', 'workshop'), {
        activeSessionCode: cleanCode,
        activeSessionLabel: cleanLabel,
        isOpen: Boolean(isOpenDraft),
        updatedAt: serverTimestamp(),
      });
      setSessionCodeDraft(cleanCode);
      setSessionLabelDraft(cleanLabel);
      setSettingsFeedback({
        type: 'success',
        text: 'Configuración del taller actualizada en tiempo real.',
      });
    } catch (error) {
      setSettingsFeedback({
        type: 'error',
        text: 'No se pudo guardar la configuración en la base de datos. Verifica tu conexión e inténtalo nuevamente.',
      });
      try {
        handleFirestoreError(error, OperationType.WRITE, 'settings/workshop');
      } catch {
        // Error estructurado registrado en consola
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCopyLink = async () => {
    if (!directSurveyUrl) return;
    try {
      await navigator.clipboard.writeText(directSurveyUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleDeleteResponse = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'responses', id));
      setConfirmDeleteId(null);
    } catch (error) {
      setResponsesError(
        'No se pudo eliminar el registro seleccionado. Revisa tu conexión e intenta de nuevo.'
      );
      try {
        handleFirestoreError(error, OperationType.DELETE, `responses/${id}`);
      } catch {
        // Error estructurado registrado en consola
      }
    } finally {
      setDeletingId(null);
    }
  };

  const availableSessions = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of responses) {
      map.set(r.sessionCode, (map.get(r.sessionCode) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [responses]);

  const filteredResponses = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return responses.filter((r) => {
      if (sessionFilter !== 'ALL' && r.sessionCode !== sessionFilter) {
        return false;
      }
      if (term) {
        return (
          r.id.toLowerCase().includes(term) ||
          r.sessionCode.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [responses, sessionFilter, searchTerm]);

  const stats = useMemo(() => {
    const n = filteredResponses.length;
    if (n === 0) {
      return {
        n: 0,
        averages: { exhaustion: 0, depersonalization: 0, accomplishment: 0 },
        distributions: {
          exhaustion: { low: 0, mod: 0, high: 0 },
          depersonalization: { low: 0, mod: 0, high: 0 },
          accomplishment: { low: 0, mod: 0, high: 0 },
        },
        itemStats: SURVEY_ITEMS.map((item) => ({
          item,
          avg: 0,
          counts: [0, 0, 0, 0] as [number, number, number, number],
        })),
      };
    }

    let sumExh = 0;
    let sumDep = 0;
    let sumAcc = 0;

    const dist = {
      exhaustion: { low: 0, mod: 0, high: 0 },
      depersonalization: { low: 0, mod: 0, high: 0 },
      accomplishment: { low: 0, mod: 0, high: 0 },
    };

    const itemSums = Array(20).fill(0) as number[];
    const itemCounts: [number, number, number, number][] = Array.from(
      { length: 20 },
      () => [0, 0, 0, 0]
    );

    for (const row of filteredResponses) {
      const exh = row.subscales.exhaustion;
      const dep = row.subscales.depersonalization;
      const acc = row.subscales.accomplishment;

      sumExh += exh;
      sumDep += dep;
      sumAcc += acc;

      if (exh <= 8) dist.exhaustion.low++;
      else if (exh <= 15) dist.exhaustion.mod++;
      else dist.exhaustion.high++;

      if (dep <= 5) dist.depersonalization.low++;
      else if (dep <= 10) dist.depersonalization.mod++;
      else dist.depersonalization.high++;

      if (acc <= 6) dist.accomplishment.low++;
      else if (acc <= 12) dist.accomplishment.mod++;
      else dist.accomplishment.high++;

      for (let i = 0; i < 20; i++) {
        const val = row.answers[i] ?? 0;
        itemSums[i] += val;
        if (val >= 0 && val <= 3) {
          itemCounts[i][val]++;
        }
      }
    }

    const itemStats = SURVEY_ITEMS.map((item, idx) => ({
      item,
      avg: itemSums[idx] / n,
      counts: itemCounts[idx],
    }));

    return {
      n,
      averages: {
        exhaustion: sumExh / n,
        depersonalization: sumDep / n,
        accomplishment: sumAcc / n,
      },
      distributions: dist,
      itemStats,
    };
  }, [filteredResponses]);

  const sortedItemStats = useMemo(() => {
    const filtered =
      selectedDimension === 'ALL'
        ? [...stats.itemStats]
        : stats.itemStats.filter(
            (entry) => entry.item.subscale === selectedDimension
          );
    if (itemSortMode === 'highest') {
      filtered.sort((a, b) => b.avg - a.avg);
    }
    return filtered;
  }, [stats.itemStats, itemSortMode, selectedDimension]);

  const handleExportCsv = () => {
    if (filteredResponses.length === 0) return;

    const headers = [
      'id_anonimo',
      'codigo_sesion',
      'fecha_hora',
      'agotamiento_0_24',
      'distanciamiento_0_18',
      'realizacion_0_18',
      ...SURVEY_ITEMS.map((item) => `item_${item.id}`),
    ];

    const escapeCsv = (val: string | number) => {
      const s = String(val);
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const lines = [
      headers.join(','),
      ...filteredResponses.map((row) => {
        const dateStr = row.createdAt ? row.createdAt.toISOString() : '';
        return [
          escapeCsv(row.id),
          escapeCsv(row.sessionCode),
          escapeCsv(dateStr),
          row.subscales.exhaustion,
          row.subscales.depersonalization,
          row.subscales.accomplishment,
          ...Array.from({ length: 20 }, (_, i) => row.answers[i] ?? 0),
        ].join(',');
      }),
    ];

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix = sessionFilter === 'ALL' ? 'todas' : sessionFilter;
    link.download = `usaer50_termometro_${suffix}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!authReady || adminCheckLoading) {
    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E2E7E4] rounded-xl p-8 animate-pulse space-y-4">
          <div className="h-6 w-48 bg-[#E2E7E4] rounded" />
          <div className="h-4 w-80 bg-[#E2E7E4] rounded" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
            <div className="h-24 bg-[#F7F8F7] rounded-lg" />
            <div className="h-24 bg-[#F7F8F7] rounded-lg" />
            <div className="h-24 bg-[#F7F8F7] rounded-lg" />
            <div className="h-24 bg-[#F7F8F7] rounded-lg" />
          </div>
        </div>
      </section>
    );
  }

  // Pantalla de acceso exclusivo con Google para Panel del administrador
  if (!user) {
    return (
      <section className="max-w-lg mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 sm:p-10">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#F1F5F3] text-[#0F766E] mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18221F] mb-2 text-balance">
            Panel del administrador
          </h1>
          <p className="text-sm text-[#4A5753] leading-relaxed mb-6">
            El concentrado de todas las respuestas, gráficas y reportes de la
            base de datos está resguardado exclusivamente para la cuenta Google{' '}
            <span className="font-mono text-[#18221F] font-medium">
              rmezag@bcedu.mx
            </span>
            .
          </p>

          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 mb-5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs sm:text-sm leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="inline-flex items-center justify-center gap-2.5 w-full px-5 py-3.5 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>
              {signingIn
                ? 'Conectando con Google...'
                : 'Ingresar con Google (rmezag@bcedu.mx)'}
            </span>
          </button>

          <p className="text-xs text-[#5B6863] mt-4 leading-relaxed">
            Acceso exclusivo mediante Google. Las respuestas docentes se reciben
            de forma anónima y se concentran automáticamente en tu panel.
          </p>
        </div>
      </section>
    );
  }

  // Usuario autenticado sin permisos
  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E2E7E4] rounded-xl p-8 sm:p-10">
          <div className="inline-flex items-center gap-2 text-[#B91C1C] text-sm font-semibold mb-3">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>Acceso restringido</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#18221F] mb-3">
            Cuenta sin permisos de administración
          </h1>
          <p className="text-sm text-[#4A5753] leading-relaxed mb-6">
            Has iniciado sesión como{' '}
            <span className="font-mono text-[#18221F]">{user.email}</span>, pero
            únicamente la cuenta{' '}
            <span className="font-mono text-[#18221F]">rmezag@bcedu.mx</span>{' '}
            está autorizada para revisar los resultados del Panel del
            administrador.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-[#18221F] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión e ingresar con rmezag@bcedu.mx
          </button>
        </div>
      </section>
    );
  }

  const groupGuidance = getWorkshopFocusRecommendation(
    stats.averages.exhaustion,
    stats.averages.depersonalization,
    stats.averages.accomplishment
  );

  // Modo proyección limpio a pantalla completa
  if (isProjectionMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[#F7F8F7] overflow-y-auto">
        <div className="sticky top-0 z-20 bg-white border-b border-[#E2E7E4] px-6 py-3.5">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-display font-semibold text-[#18221F]">
                Termómetro de Desgaste Docente
              </span>
              <span aria-hidden="true" className="text-[#5B6863]">
                ·
              </span>
              <span className="text-[#0F766E] font-medium">
                {workshopSettings.activeSessionLabel}
              </span>
              <span aria-hidden="true" className="text-[#5B6863]">
                ·
              </span>
              <span className="font-mono text-xs text-[#5B6863] tabular-nums">
                {stats.n} participantes
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsProjectionMode(false)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#18221F] hover:bg-[#2C3A36] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Salir de proyección (Esc)
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-8">
          {stats.n === 0 ? (
            <div className="bg-white border border-[#E2E7E4] rounded-xl p-12 text-center">
              <h2 className="font-display text-2xl font-semibold text-[#18221F] mb-2">
                Esperando respuestas del colectivo
              </h2>
              <p className="text-sm text-[#5B6863]">
                Las gráficas aparecerán automáticamente conforme los docentes
                envíen el cuestionario.
              </p>
            </div>
          ) : (
            <ResultsCharts
              stats={stats}
              isProjectionMode={true}
              selectedDimension={selectedDimension}
              onSelectDimension={setSelectedDimension}
            />
          )}
        </div>
      </div>
    );
  }

  const reportDate = new Date().toLocaleDateString('es-MX', {
    dateStyle: 'long',
  });

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Encabezado exclusivo para reporte PDF impreso */}
      <div className="print-only border-b-2 border-[#18221F] pb-4 mb-6">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-[#0F766E] font-semibold">
              USAER 50 · Concentrado Grupal de Resultados
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#18221F]">
              Termómetro de Desgaste Docente
            </h1>
          </div>
          <div className="text-right text-xs text-[#4A5753] font-mono tabular-nums">
            <div>{reportDate}</div>
            <div>Participantes: {stats.n}</div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#4A5753]">
          <span>
            Sesión:{' '}
            <strong className="text-[#18221F]">
              {sessionFilter === 'ALL'
                ? 'Todas las sesiones acumuladas'
                : sessionFilter}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Respaldado por:{' '}
            <strong className="font-mono text-[#18221F]">
              {BOOTSTRAPPED_ADMIN_EMAILS[0]}
            </strong>
          </span>
        </div>
      </div>

      {/* Encabezado del panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E7E4] no-print">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6863] mb-1.5">
            <span>Panel del administrador · USAER 50</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{user.email}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18221F] tracking-tight">
            Termómetro de Desgaste Docente
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsProjectionMode(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <Presentation className="w-4 h-4" />
            Modo proyección
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={filteredResponses.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] disabled:opacity-50 text-[#18221F] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-[#0F766E]" />
            Imprimir / Guardar PDF
          </button>
          <button
            type="button"
            onClick={() => setShowQrModal((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-[#18221F] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-[#0F766E]" />
            {showQrModal ? 'Ocultar QR' : 'Proyectar QR'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredResponses.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] disabled:opacity-50 text-[#18221F] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-[#4A5753] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>
      </div>

      {/* Aviso si la captura docente está cerrada */}
      {!workshopSettings.isOpen && (
        <div
          role="status"
          className="flex items-start gap-3 p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-sm no-print"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>
            La captura docente está <strong>Cerrada</strong> en este momento.
            Cambia "Acceso docente" a <strong>Abierto</strong> y guarda para que
            los docentes puedan enviar sus encuestas.
          </span>
        </div>
      )}

      {/* Aviso recuperable si hubo fallo al leer Firestore */}
      {responsesError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm no-print"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{responsesError}</span>
          </div>
          <button
            type="button"
            onClick={() => setListenerRetryTick((prev) => prev + 1)}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg whitespace-nowrap shrink-0"
          >
            Reintentar conexión
          </button>
        </div>
      )}

      {/* Proyección rápida de QR para el salón */}
      {showQrModal && (
        <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row items-center gap-8 no-print">
          <div className="p-3 bg-white border border-[#E2E7E4] rounded-xl shrink-0">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Código QR para la sesión ${workshopSettings.activeSessionCode}`}
                className="w-48 h-48 block"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center bg-[#F7F8F7] text-xs text-[#5B6863]">
                Generando QR...
              </div>
            )}
          </div>
          <div className="flex-1 space-y-3 text-center md:text-left">
            <div className="text-xs font-mono text-[#0F766E] font-semibold">
              Acceso directo para docentes
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#18221F]">
              {workshopSettings.activeSessionLabel}
            </h2>
            <p className="text-sm text-[#4A5753] leading-relaxed max-w-xl">
              Pide a los docentes escanear este código con la cámara de su
              teléfono para abrir el cuestionario directamente vinculado a la
              sesión{' '}
              <span className="font-mono font-semibold text-[#18221F]">
                {workshopSettings.activeSessionCode}
              </span>
              .
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
              <code className="px-3 py-1.5 text-xs font-mono bg-[#F7F8F7] border border-[#E2E7E4] rounded-lg text-[#2D3A36] max-w-full truncate">
                {directSurveyUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-xs font-medium text-[#18221F] rounded-lg transition-colors whitespace-nowrap"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    Enlace copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar enlace
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Control de la sesión activa */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#E2E7E4] rounded-xl p-6 no-print"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 pb-4 border-b border-[#E2E7E4]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#18221F]">
              Configuración de sesión activa
            </h2>
            <p className="text-xs text-[#5B6863]">
              Define la escuela o taller vigente y habilita o cierra la captura
              de respuestas.
            </p>
          </div>
          <div className="text-xs font-medium text-[#4A5753]">
            Estado actual:{' '}
            <span
              className={
                workshopSettings.isOpen
                  ? 'text-[#15803D] font-semibold'
                  : 'text-[#B91C1C] font-semibold'
              }
            >
              {workshopSettings.isOpen ? 'Captura abierta' : 'Captura cerrada'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label
              htmlFor="admin-session-code"
              className="block text-xs font-medium text-[#4A5753] mb-1.5"
            >
              Código de sesión
            </label>
            <input
              id="admin-session-code"
              type="text"
              maxLength={SESSION_CODE_MAX_LENGTH}
              value={sessionCodeDraft}
              onChange={(e) =>
                setSessionCodeDraft(
                  e.target.value.replace(/[^a-zA-Z0-9_\-\s]/g, '')
                )
              }
              className="w-full px-3 py-2 text-sm font-mono bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            />
          </div>

          <div className="md:col-span-5">
            <label
              htmlFor="admin-session-label"
              className="block text-xs font-medium text-[#4A5753] mb-1.5"
            >
              Nombre de escuela o taller
            </label>
            <input
              id="admin-session-label"
              type="text"
              maxLength={SESSION_LABEL_MAX_LENGTH}
              value={sessionLabelDraft}
              onChange={(e) => setSessionLabelDraft(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#4A5753] mb-1.5">
              Acceso docente
            </label>
            <button
              type="button"
              onClick={() => setIsOpenDraft((prev) => !prev)}
              className={`w-full px-3 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                isOpenDraft
                  ? 'bg-[#ECFDF5] border-[#BBF7D0] text-[#15803D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              {isOpenDraft ? 'Abierto' : 'Cerrado'}
            </button>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#18221F] hover:bg-[#2C3A36] disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {savingSettings ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>

        {settingsFeedback && (
          <p
            className={`mt-3 text-xs font-medium ${
              settingsFeedback.type === 'success'
                ? 'text-[#15803D]'
                : 'text-[#B91C1C]'
            }`}
          >
            {settingsFeedback.text}
          </p>
        )}
      </form>

      {/* Filtro por sesión / búsqueda */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSessionFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              sessionFilter === 'ALL'
                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                : 'bg-white border-[#E2E7E4] text-[#4A5753] hover:text-[#18221F]'
            }`}
          >
            Todas ({responses.length})
          </button>
          {availableSessions.map(([code, count]) => (
            <button
              key={code}
              type="button"
              onClick={() => setSessionFilter(code)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap ${
                sessionFilter === code
                  ? 'bg-[#0F766E] border-[#0F766E] text-white'
                  : 'bg-white border-[#E2E7E4] text-[#4A5753] hover:text-[#18221F]'
              }`}
            >
              {code} ({count})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#5B6863] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar por código o ID..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#E2E7E4] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
          />
        </div>
      </div>

      {/* KPI Strip (4 columnas) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
          <div className="text-xs text-[#5B6863] mb-1">
            Docentes participantes
          </div>
          <div className="font-mono text-3xl font-semibold text-[#18221F] tabular-nums mb-1">
            {loadingResponses ? '—' : stats.n}
          </div>
          <div className="text-xs text-[#5B6863]">
            {sessionFilter === 'ALL'
              ? 'Total acumulado en sesiones'
              : `Sesión ${sessionFilter}`}
          </div>
        </div>

        {SUBSCALE_KEYS.map((key) => {
          const meta = SUBSCALE_META[key];
          const avg = stats.averages[key];
          const cls = classifySubscale(key, Math.round(avg));

          return (
            <div
              key={key}
              className="bg-white border border-[#E2E7E4] rounded-xl p-5"
            >
              <div className="flex items-center justify-between text-xs text-[#5B6863] mb-1">
                <span>{meta.shortTitle} promedio</span>
                <span className="font-mono">{meta.itemRangeLabel}</span>
              </div>
              <div className="font-mono text-3xl font-semibold text-[#18221F] tabular-nums mb-1.5">
                {stats.n === 0 ? '—' : avg.toFixed(1)}
                <span className="text-sm font-normal text-[#5B6863]">
                  {' '}
                  / {meta.maxScore}
                </span>
              </div>
              <div className={`text-xs font-semibold ${cls.textClass}`}>
                {stats.n === 0 ? 'Sin respuestas aún' : cls.label}
              </div>
            </div>
          );
        })}
      </div>

      {stats.n === 0 && !loadingResponses ? (
        <div className="bg-white border border-[#E2E7E4] rounded-xl p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#18221F] mb-2">
            Todavía no hay respuestas en esta vista
          </h2>
          <p className="text-sm text-[#5B6863] max-w-md mx-auto">
            Comparte el código QR o el enlace del cuestionario con los docentes
            del plantel. Las respuestas aparecerán aquí automáticamente conforme
            las envíen.
          </p>
        </div>
      ) : (
        <>
          <ResultsCharts
            stats={stats}
            isProjectionMode={false}
            selectedDimension={selectedDimension}
            onSelectDimension={setSelectedDimension}
          />

          <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 break-inside-avoid">
            <div className="text-xs font-mono text-[#0F766E] font-semibold mb-1">
              Orientación para la intervención USAER 50
            </div>
            <h2 className="font-display text-xl font-semibold text-[#18221F] mb-2">
              {groupGuidance.headline}
            </h2>
            <p className="text-sm text-[#4A5753] leading-relaxed mb-4 max-w-3xl">
              {groupGuidance.summary}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#E2E7E4]">
              {groupGuidance.suggestedActions.map((act, i) => (
                <div key={act} className="space-y-1">
                  <div className="font-mono text-xs text-[#0F766E] font-semibold tabular-nums">
                    0{i + 1}
                  </div>
                  <p className="text-xs sm:text-sm text-[#2D3A36] leading-relaxed">
                    {act}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E2E7E4] rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-[#E2E7E4]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#18221F]">
                  Desglose por reactivo (
                  {selectedDimension === 'ALL'
                    ? '20 afirmaciones'
                    : SUBSCALE_META[selectedDimension].shortTitle}
                  )
                </h2>
                <p className="text-xs text-[#5B6863]">
                  Promedio grupal en escala 0 a 3 para identificar focos
                  específicos dentro del plantel.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
                {selectedDimension !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedDimension('ALL')}
                    className="px-3 py-2 text-xs font-medium border border-[#0F766E] text-[#0F766E] bg-[#0F766E]/5 hover:bg-[#0F766E]/10 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Ver los 20 ítems
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setItemSortMode((prev) =>
                      prev === 'highest' ? 'order' : 'highest'
                    )
                  }
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-xs font-medium text-[#18221F] rounded-lg transition-colors whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#0F766E]" />
                  {itemSortMode === 'highest'
                    ? 'Orden: Mayor promedio primero'
                    : 'Orden: Ítem 1 al 20'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E7E4] text-xs text-[#5B6863]">
                    <th className="py-2.5 pr-3 font-medium w-12">#</th>
                    <th className="py-2.5 pr-4 font-medium w-32">Dimensión</th>
                    <th className="py-2.5 pr-4 font-medium">Afirmación</th>
                    <th className="py-2.5 px-3 font-medium text-right w-24">
                      Promedio
                    </th>
                    <th className="py-2.5 pl-3 font-medium text-right w-36">
                      Conteo (0/1/2/3)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7E4] text-sm">
                  {sortedItemStats.map(({ item, avg, counts }) => {
                    const meta = SUBSCALE_META[item.subscale];
                    const pct = Math.round((avg / 3) * 100);
                    const highFlag = !meta.invertedRisk && avg >= 2.0;
                    const lowProtectiveFlag = meta.invertedRisk && avg <= 1.2;

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F7F8F7]/70 transition-colors"
                      >
                        <td className="py-3 pr-3 font-mono text-xs text-[#5B6863] tabular-nums align-top">
                          {String(item.id).padStart(2, '0')}
                        </td>
                        <td className="py-3 pr-4 text-xs font-medium text-[#4A5753] align-top whitespace-nowrap">
                          {meta.shortTitle}
                        </td>
                        <td className="py-3 pr-4 text-[#18221F] align-top">
                          <div className="leading-snug mb-1.5">{item.text}</div>
                          <div className="w-full max-w-xs h-1.5 bg-[#F1F5F3] rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                highFlag || lowProtectiveFlag
                                  ? 'bg-[#D97706]'
                                  : 'bg-[#0F766E]'
                              }`}
                              style={{ width: `${Math.max(pct, 2)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums align-top text-[#18221F]">
                          {avg.toFixed(2)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-xs text-[#5B6863] tabular-nums align-top whitespace-nowrap">
                          {counts[0]} / {counts[1]} / {counts[2]} / {counts[3]}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 no-print">
            <div className="flex items-center justify-between gap-4 mb-4 pb-4 border-b border-[#E2E7E4]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#18221F]">
                  Registro de envíos anónimos
                </h2>
                <p className="text-xs text-[#5B6863]">
                  Útil para verificar capturas en tiempo real o eliminar envíos
                  de prueba.
                </p>
              </div>
              <span className="text-xs font-mono text-[#5B6863] tabular-nums">
                {filteredResponses.length} registros
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E7E4] text-xs text-[#5B6863]">
                    <th className="py-2.5 pr-4 font-medium">ID anónimo</th>
                    <th className="py-2.5 pr-4 font-medium">Sesión</th>
                    <th className="py-2.5 pr-4 font-medium">Fecha y hora</th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      Agotamiento
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      Distanciamiento
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      Realización
                    </th>
                    <th className="py-2.5 pl-4 font-medium text-right">
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7E4] text-xs sm:text-sm">
                  {filteredResponses.map((row) => {
                    const isConfirming = confirmDeleteId === row.id;
                    const isDeleting = deletingId === row.id;
                    const shortId = row.id.slice(0, 14);
                    const dateLabel = row.createdAt
                      ? row.createdAt.toLocaleString('es-MX', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })
                      : 'Pendiente';

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-[#F7F8F7]/70 transition-colors"
                      >
                        <td className="py-2.5 pr-4 font-mono text-xs text-[#5B6863]">
                          {shortId}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-[#18221F]">
                          {row.sessionCode}
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-[#4A5753] tabular-nums whitespace-nowrap">
                          {dateLabel}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#18221F]">
                          {row.subscales.exhaustion}/24
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#18221F]">
                          {row.subscales.depersonalization}/18
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#18221F]">
                          {row.subscales.accomplishment}/18
                        </td>
                        <td className="py-2.5 pl-4 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeleteResponse(row.id)}
                                className="px-2.5 py-1 text-xs font-medium bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded transition-colors"
                              >
                                {isDeleting ? 'Borrando...' : 'Confirmar'}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 text-xs font-medium border border-[#D4DDD8] bg-white text-[#4A5753] rounded hover:text-[#18221F]"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(row.id)}
                              className="inline-flex items-center gap-1 text-xs text-[#5B6863] hover:text-[#B91C1C] transition-colors"
                              aria-label={`Eliminar registro ${shortId}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
