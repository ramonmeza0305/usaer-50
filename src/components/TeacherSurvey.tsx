import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Lock,
  Send,
  Shield,
} from 'lucide-react';
import coverHeroDesk from '../assets/images/cover_hero_desk_1795584187865.jpg';
import coverSectionExhaustion from '../assets/images/cover_section_exhaustion_1795584187533.jpg';
import coverSectionDepersonalization from '../assets/images/cover_section_depersonalization_1795584188274.jpg';
import coverSectionAccomplishment from '../assets/images/cover_section_accomplishment_1795584189437.jpg';
import {
  computeSubscales,
  DEFAULT_SESSION_CODE,
  DEFAULT_SESSION_LABEL,
  FREQUENCY_OPTIONS,
  RESPONSE_ITEM_COUNT,
  sanitizeSessionCode,
  SESSION_CODE_MAX_LENGTH,
  SESSION_CODE_REGEX,
  SUBSCALE_META,
  SubscaleKey,
  SubscaleScores,
  SURVEY_ITEMS,
  WELCOME_GREETING_PARAGRAPHS,
} from '../data/surveyItems';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { PersonalReflection } from './PersonalReflection';
import { PodcastPlayer } from './PodcastPlayer';

export interface WorkshopSettings {
  activeSessionCode: string;
  activeSessionLabel: string;
  isOpen: boolean;
}

interface TeacherSurveyProps {
  workshopSettings: WorkshopSettings;
  settingsLoaded: boolean;
  urlSessionCode: string | null;
}

const DIMENSIONS_ORDER: {
  key: SubscaleKey;
  indexLabel: string;
  start: number;
  end: number;
  coverSrc: string;
  coverAlt: string;
}[] = [
  {
    key: 'exhaustion',
    indexLabel: '01',
    start: 0,
    end: 8,
    coverSrc: coverSectionExhaustion,
    coverAlt:
      'Mesa escolar tranquila con libreta cerrada, lentes de lectura y taza tibia junto a una ventana iluminada',
  },
  {
    key: 'depersonalization',
    indexLabel: '02',
    start: 8,
    end: 14,
    coverSrc: coverSectionDepersonalization,
    coverAlt:
      'Dos tazas de cerámica y una pequeña planta verde sobre una mesa de madera clara junto a la ventana',
  },
  {
    key: 'accomplishment',
    indexLabel: '03',
    start: 14,
    end: 20,
    coverSrc: coverSectionAccomplishment,
    coverAlt:
      'Escritorio iluminado por la luz de la mañana con hojas de trabajo, lápices y ramas verdes frescas',
  },
];

function EditorialCoverImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState<boolean>(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-[#F1EFE9] via-[#E7EAE4] to-[#D6DFD9] flex flex-col items-center justify-center p-6 text-center`}
      >
        <BookOpen className="w-6 h-6 text-[#0F766E] mb-2" />
        <span className="text-xs text-[#4A5753] max-w-xs leading-relaxed">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function buildUniqueResponseId(): string {
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
  return `resp_${Date.now()}_${randomSuffix}`;
}

function classifySubmitError(error: unknown): string {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (msg.includes('quota')) {
    return 'Se alcanzó temporalmente el límite diario de lecturas o escrituras de la base de datos. Intenta más tarde o avisa al psicólogo.';
  }
  if (msg.includes('permission') || msg.includes('missing or insufficient')) {
    return 'El servidor rechazó el formato de la captura. Verifica el código de sesión e intenta de nuevo.';
  }
  if (msg.includes('offline') || msg.includes('network') || msg.includes('unavailable') || msg.includes('failed to fetch')) {
    return 'No se pudo conectar con la base de datos por señal débil o falta de internet. Tus 20 respuestas siguen guardadas aquí; presiona "Enviar y ver resultado" nuevamente.';
  }
  return 'Ocurrió un problema momentáneo de conexión al guardar tu respuesta. Tus respuestas siguen marcadas; intenta enviar nuevamente.';
}

export function TeacherSurvey({
  workshopSettings,
  settingsLoaded,
  urlSessionCode,
}: TeacherSurveyProps) {
  const prefersReduced = useReducedMotion();
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(RESPONSE_ITEM_COUNT).fill(null)
  );
  const [customSessionCode, setCustomSessionCode] = useState<string>('');
  const [editingSession, setEditingSession] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [missingIndexes, setMissingIndexes] = useState<number[]>([]);
  const [submittedScores, setSubmittedScores] =
    useState<SubscaleScores | null>(null);
  const [submittedSessionCode, setSubmittedSessionCode] = useState<string>('');
  const [submittedResponseId, setSubmittedResponseId] = useState<string>('');
  const [lastAnsweredIdx, setLastAnsweredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (urlSessionCode) {
      const sanitized = sanitizeSessionCode(urlSessionCode);
      if (sanitized && SESSION_CODE_REGEX.test(sanitized)) {
        setCustomSessionCode(sanitized);
        return;
      }
    }
    if (workshopSettings.activeSessionCode) {
      setCustomSessionCode(workshopSettings.activeSessionCode);
    }
  }, [urlSessionCode, workshopSettings.activeSessionCode]);

  const effectiveSessionCode =
    sanitizeSessionCode(
      customSessionCode ||
        workshopSettings.activeSessionCode ||
        DEFAULT_SESSION_CODE
    ) || DEFAULT_SESSION_CODE;

  const effectiveSessionLabel =
    workshopSettings.activeSessionLabel || DEFAULT_SESSION_LABEL;

  const answeredCount = answers.filter((v) => v !== null).length;
  const progressPct = Math.round((answeredCount / RESPONSE_ITEM_COUNT) * 100);
  const firstUnansweredIndex = answers.findIndex((v) => v === null);

  const handleSelectAnswer = (itemIndex: number, value: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[itemIndex] = value;
      return next;
    });
    setLastAnsweredIdx(itemIndex);
    if (missingIndexes.includes(itemIndex)) {
      setMissingIndexes((prev) => prev.filter((idx) => idx !== itemIndex));
    }
    if (validationError) {
      setValidationError(null);
    }
  };

  const handleJumpToNextPending = () => {
    if (firstUnansweredIndex < 0) return;
    const el = document.getElementById(`survey-item-${firstUnansweredIndex}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const missing: number[] = [];
    answers.forEach((val, idx) => {
      if (val === null) missing.push(idx);
    });

    if (missing.length > 0) {
      setMissingIndexes(missing);
      setValidationError(
        `Faltan ${missing.length} ${
          missing.length === 1
            ? 'afirmación por responder'
            : 'afirmaciones por responder'
        }. Revisa los reactivos marcados antes de enviar.`
      );
      const firstElement = document.getElementById(`survey-item-${missing[0]}`);
      if (firstElement) {
        firstElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const sanitizedCode = sanitizeSessionCode(effectiveSessionCode);
    if (
      !sanitizedCode ||
      sanitizedCode.length > SESSION_CODE_MAX_LENGTH ||
      !SESSION_CODE_REGEX.test(sanitizedCode)
    ) {
      setValidationError(
        'El código de sesión debe usar solo letras, números, guiones o guion bajo (máximo 40 caracteres).'
      );
      setEditingSession(true);
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setValidationError(
        'Este dispositivo parece estar sin conexión a internet. Conéctate a Wi-Fi o datos móviles y vuelve a presionar "Enviar y ver resultado"; tus 20 respuestas siguen aquí.'
      );
      return;
    }

    const numericAnswers = answers.map((v) => Math.trunc(Number(v)));
    const allValidInts =
      numericAnswers.length === RESPONSE_ITEM_COUNT &&
      numericAnswers.every((v) => Number.isInteger(v) && v >= 0 && v <= 3);

    if (!allValidInts) {
      setValidationError(
        'Algunas respuestas no tienen un valor válido entre 0 y 3. Revisa tus selecciones.'
      );
      return;
    }

    const subscales = computeSubscales(numericAnswers);

    setSubmitting(true);
    setValidationError(null);

    const responseId = buildUniqueResponseId();
    const docPath = `responses/${responseId}`;

    try {
      await setDoc(doc(db, 'responses', responseId), {
        answers: numericAnswers,
        subscales,
        sessionCode: sanitizedCode,
        createdAt: serverTimestamp(),
      });
      setSubmittedResponseId(responseId);
      setSubmittedSessionCode(sanitizedCode);
      setSubmittedScores(subscales);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setValidationError(classifySubmitError(error));
      try {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      } catch {
        // Error estructurado ya registrado en consola; el usuario ve validationError con opción de reintento
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setAnswers(Array(RESPONSE_ITEM_COUNT).fill(null));
    setMissingIndexes([]);
    setLastAnsweredIdx(null);
    setValidationError(null);
    setSubmittedScores(null);
    setSubmittedResponseId('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (submittedScores) {
    return (
      <PersonalReflection
        scores={submittedScores}
        sessionCode={submittedSessionCode}
        sessionLabel={effectiveSessionLabel}
        responseId={submittedResponseId}
        onResetSurvey={handleReset}
      />
    );
  }

  if (settingsLoaded && !workshopSettings.isOpen) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E2E7E4] rounded-2xl p-8 sm:p-10 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F1F5F3] text-[#4A5753] mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18221F] mb-3 text-balance">
            La captura del cuestionario está cerrada por el momento
          </h1>
          <p className="text-base text-[#4A5753] max-w-xl mx-auto leading-relaxed mb-4">
            El psicólogo de la USAER 50 abrirá el cuestionario durante la sesión
            activa de taller en tu escuela. Si ya estás en el taller, solicita
            que habiliten el acceso.
          </p>
          <div className="text-xs text-[#5B6863]">
            <span>{effectiveSessionLabel}</span>
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            <span className="font-mono">{effectiveSessionCode}</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Portada editorial minimalista y bienvenida de Ramón Meza */}
      <div className="bg-white border border-[#E2E7E4] rounded-2xl p-6 sm:p-10 mb-7">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6863]">
            <span>USAER 50 · Educación Primaria</span>
            <span aria-hidden="true">·</span>
            <span>20 afirmaciones</span>
            <span aria-hidden="true">·</span>
            <span>Último mes de clases</span>
          </div>

          <button
            type="button"
            onClick={() => setEditingSession((prev) => !prev)}
            className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0"
          >
            {editingSession
              ? 'Ocultar código de sesión'
              : 'Cambiar código de sesión'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#18221F] tracking-tight leading-[1.15] text-balance mb-6">
                Termómetro de Desgaste Docente
              </h1>

              <div className="space-y-4 text-[15.5px] sm:text-[17px] text-[#2D3A36] leading-[1.75] max-w-[62ch]">
                {WELCOME_GREETING_PARAGRAPHS.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-[#E2E7E4] space-y-2.5">
              <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#2D3A36]">
                <Shield className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong className="font-semibold">
                    Captura 100% anónima y confidencial:
                  </strong>{' '}
                  no se registra nombre, correo ni plantel individual.
                </span>
              </div>

              <div className="text-xs text-[#5B6863]">
                <span>Sesión vigente: </span>
                <span className="font-medium text-[#18221F]">
                  {effectiveSessionLabel}
                </span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span className="font-mono text-[#0F766E]">
                  {effectiveSessionCode}
                </span>
              </div>
            </div>
          </div>

          {/* Fotografía editorial minimalista de portada */}
          <div className="lg:col-span-5">
            <div className="h-60 sm:h-72 lg:h-full rounded-xl overflow-hidden bg-[#F1EFE9] border border-[#E2E7E4]">
              <EditorialCoverImage
                src={coverHeroDesk}
                alt="Escritorio escolar minimalista de madera junto a una ventana iluminada con libreta abierta, taza y ramas verdes"
                className="w-full h-full object-cover block"
              />
            </div>
          </div>
        </div>

        {editingSession && (
          <div className="mt-6 pt-5 border-t border-[#E2E7E4]">
            <label
              htmlFor="session-code-input"
              className="block text-xs font-medium text-[#4A5753] mb-2"
            >
              Código de sesión o escuela (sin espacios, ej. PRIM-MORELOS-01)
            </label>
            <div className="flex flex-col sm:flex-row gap-3 max-w-md">
              <input
                id="session-code-input"
                type="text"
                maxLength={SESSION_CODE_MAX_LENGTH}
                value={customSessionCode}
                onChange={(e) =>
                  setCustomSessionCode(
                    e.target.value.replace(/[^a-zA-Z0-9_\-\s]/g, '')
                  )
                }
                placeholder={DEFAULT_SESSION_CODE}
                className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
              <button
                type="button"
                onClick={() => {
                  setCustomSessionCode(sanitizeSessionCode(customSessionCode));
                  setEditingSession(false);
                }}
                className="px-4 py-2.5 text-sm font-medium bg-[#18221F] text-white rounded-lg hover:bg-[#2C3A36] transition-colors whitespace-nowrap shrink-0"
              >
                Aplicar código
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Podcast del Docente */}
      <PodcastPlayer />

      {/* Barra de progreso compacta con salto suave a la siguiente pendiente */}
      <div className="sticky top-2 z-20 mb-8 bg-white/95 backdrop-blur-sm border border-[#E2E7E4] rounded-xl px-4 sm:px-5 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-3 text-xs sm:text-sm mb-2">
          <div className="flex items-center gap-2 min-w-0">
            {answeredCount === RESPONSE_ITEM_COUNT ? (
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
            ) : null}
            <span className="font-medium text-[#18221F] truncate">
              {answeredCount === RESPONSE_ITEM_COUNT
                ? 'Cuestionario completo · Listo para enviar'
                : 'Avance de tu autorreflexión'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {firstUnansweredIndex >= 0 && (
              <button
                type="button"
                onClick={handleJumpToNextPending}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap"
              >
                <span>Ir a pendiente #{firstUnansweredIndex + 1}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="font-mono tabular-nums text-[#0F766E] font-semibold">
              {answeredCount} / {RESPONSE_ITEM_COUNT} ({progressPct}%)
            </span>
          </div>
        </div>
        <div className="w-full h-1.5 bg-[#E2E7E4] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Formulario fluido: portadas minimalistas por sección + tipografía amplia y serena */}
      <form onSubmit={handleSubmit} noValidate className="space-y-10">
        {DIMENSIONS_ORDER.map((section) => {
          const meta = SUBSCALE_META[section.key];
          const sectionItems = SURVEY_ITEMS.slice(section.start, section.end);
          const sectionAnswered = sectionItems.filter(
            (it) => answers[it.index] !== null
          ).length;

          return (
            <div
              key={section.key}
              className="bg-white border border-[#E2E7E4] rounded-2xl overflow-hidden"
            >
              {/* Cabecera editorial de sección con portada minimalista */}
              <div className="p-6 sm:p-8 border-b border-[#E2E7E4] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-7 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6863]">
                    <span className="font-mono text-[#0F766E] font-semibold">
                      Sección {section.indexLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{meta.itemRangeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#18221F]">
                      {sectionAnswered} de {sectionItems.length} respondidas
                    </span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-[1.75rem] font-semibold text-[#18221F] leading-snug text-balance">
                    {meta.title}
                  </h2>

                  <p className="text-sm sm:text-[15.5px] text-[#4A5753] leading-relaxed max-w-xl">
                    {meta.description}
                  </p>
                </div>

                <div className="md:col-span-5">
                  <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#F1EFE9] border border-[#E2E7E4]">
                    <EditorialCoverImage
                      src={section.coverSrc}
                      alt={section.coverAlt}
                      className="w-full h-full object-cover block"
                    />
                  </div>
                </div>
              </div>

              {/* Fila de cabecera exacta para las 4 columnas (escritorio/tableta md+) */}
              <div className="hidden md:grid md:grid-cols-[minmax(0,1.45fr)_repeat(4,minmax(0,0.44fr))] bg-[#F7F8F7] border-b border-[#E2E7E4] px-8 py-4 text-xs font-semibold text-[#2D3A36] items-center gap-2">
                <div className="pr-4 text-[#5B6863]">
                  Afirmación sobre el último mes
                </div>
                {FREQUENCY_OPTIONS.map((opt) => (
                  <div
                    key={opt.value}
                    className="text-center leading-snug px-1"
                  >
                    <span className="font-mono text-[#0F766E] mr-1">
                      {opt.value}
                    </span>
                    <span>- {opt.label}</span>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-[#E2E7E4]">
                {sectionItems.map((item) => {
                  const selected = answers[item.index];
                  const isMissing = missingIndexes.includes(item.index);
                  const isAnswered = selected !== null;
                  const justAnswered = lastAnsweredIdx === item.index;

                  return (
                    <motion.div
                      key={item.id}
                      id={`survey-item-${item.index}`}
                      animate={
                        justAnswered && !prefersReduced
                          ? { opacity: [0.92, 1] }
                          : undefined
                      }
                      transition={{ duration: 0.2 }}
                      className={`px-5 py-6 sm:px-8 sm:py-7 transition-colors ${
                        isMissing
                          ? 'bg-[#FEF2F2]/75'
                          : isAnswered
                            ? 'bg-[#F7F8F7]/55'
                            : 'hover:bg-[#F7F8F7]/40'
                      }`}
                    >
                      {/* Vista escritorio/tableta: matriz de 4 columnas */}
                      <div className="hidden md:grid md:grid-cols-[minmax(0,1.45fr)_repeat(4,minmax(0,0.44fr))] items-center gap-3">
                        <div className="pr-5">
                          <div className="text-[16px] font-medium text-[#18221F] leading-[1.65]">
                            <span className="font-mono text-xs text-[#5B6863] mr-2.5 tabular-nums">
                              {String(item.id).padStart(2, '0')}.
                            </span>
                            {item.text}
                          </div>
                          {isMissing && (
                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] mt-2">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Selecciona una columna para continuar.
                            </p>
                          )}
                        </div>

                        {FREQUENCY_OPTIONS.map((opt) => {
                          const isChecked = selected === opt.value;
                          return (
                            <div key={opt.value} className="flex justify-center">
                              <button
                                type="button"
                                role="radio"
                                aria-checked={isChecked}
                                aria-label={`Afirmación ${item.id}: ${opt.fullLabel}`}
                                onClick={() =>
                                  handleSelectAnswer(item.index, opt.value)
                                }
                                className={`w-12 h-12 rounded-xl border flex items-center justify-center font-mono text-sm font-semibold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                                  isChecked
                                    ? 'bg-[#0F766E] border-[#0F766E] text-white shadow-sm'
                                    : 'bg-white border-[#D4DDD8] text-[#4A5753] hover:border-[#0F766E] hover:text-[#0F766E]'
                                }`}
                              >
                                {isChecked ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  opt.value
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Vista celular: tarjetas táctiles amplias y serenas */}
                      <fieldset className="md:hidden">
                        <legend className="text-[16px] font-medium text-[#18221F] leading-[1.65] mb-4 w-full">
                          <span className="font-mono text-xs text-[#5B6863] mr-2 tabular-nums">
                            {String(item.id).padStart(2, '0')}.
                          </span>
                          {item.text}
                        </legend>

                        {isMissing && (
                          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] mb-3.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            Selecciona una frecuencia para continuar.
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {FREQUENCY_OPTIONS.map((opt) => {
                            const isChecked = selected === opt.value;
                            return (
                              <label
                                key={opt.value}
                                className={`flex items-center gap-3.5 min-h-[50px] px-4 py-3 rounded-xl border cursor-pointer transition-all duration-150 active:scale-[0.99] select-none ${
                                  isChecked
                                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                                    : 'bg-white border-[#E2E7E4] text-[#2D3A36] hover:border-[#0F766E]/50'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`item-mobile-${item.id}`}
                                  value={opt.value}
                                  checked={isChecked}
                                  onChange={() =>
                                    handleSelectAnswer(item.index, opt.value)
                                  }
                                  className="sr-only"
                                />
                                <span
                                  className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-mono font-semibold shrink-0 tabular-nums ${
                                    isChecked
                                      ? 'bg-white text-[#0F766E]'
                                      : 'bg-[#F7F8F7] border border-[#D4DDD8] text-[#4A5753]'
                                  }`}
                                >
                                  {isChecked ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    opt.value
                                  )}
                                </span>
                                <span className="text-[15px] font-medium leading-snug">
                                  {opt.fullLabel}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="bg-white border border-[#E2E7E4] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#18221F] mb-1">
              ¿Listo para ver tu lectura personal?
            </h3>
            <p className="text-sm text-[#5B6863] leading-relaxed">
              Al enviar, tus respuestas se integran de forma anónima a la sesión{' '}
              <span className="font-mono text-[#18221F]">
                {effectiveSessionCode}
              </span>
              .
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting ? 'Guardando respuesta...' : 'Enviar y ver resultado'}
            </span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </form>
    </section>
  );
}
