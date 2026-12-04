import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Filter,
  HeartHandshake,
  ShieldCheck,
  Thermometer,
  Users,
} from 'lucide-react';
import {
  classifySubscale,
  formatEverydayRatio,
  FREQUENCY_OPTIONS,
  getEverydayDimensionInsight,
  SUBSCALE_META,
  SubscaleKey,
  SurveyItem,
} from '../data/surveyItems';

export interface GroupStatsPayload {
  n: number;
  averages: {
    exhaustion: number;
    depersonalization: number;
    accomplishment: number;
  };
  distributions: {
    exhaustion: { low: number; mod: number; high: number };
    depersonalization: { low: number; mod: number; high: number };
    accomplishment: { low: number; mod: number; high: number };
  };
  itemStats: {
    item: SurveyItem;
    avg: number;
    counts: [number, number, number, number];
  }[];
}

interface ResultsChartsProps {
  stats: GroupStatsPayload;
  isProjectionMode: boolean;
  selectedDimension?: SubscaleKey | 'ALL';
  onSelectDimension?: (dim: SubscaleKey | 'ALL') => void;
}

const SUBSCALE_KEYS: SubscaleKey[] = [
  'exhaustion',
  'depersonalization',
  'accomplishment',
];

function TrafficLightBadge({
  color,
  label,
}: {
  color: 'green' | 'amber' | 'red';
  label: string;
}) {
  const Icon =
    color === 'green'
      ? CheckCircle2
      : color === 'amber'
        ? AlertTriangle
        : AlertCircle;

  const textStyle =
    color === 'green'
      ? 'text-[#15803D]'
      : color === 'amber'
        ? 'text-[#B45309]'
        : 'text-[#B91C1C]';

  const surfaceStyle =
    color === 'green'
      ? 'bg-[#ECFDF5] border-[#BBF7D0]'
      : color === 'amber'
        ? 'bg-[#FFFBEB] border-[#FDE68A]'
        : 'bg-[#FEF2F2] border-[#FECACA]';

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${surfaceStyle} ${textStyle}`}
    >
      {/* Semáforo de 3 luces compacto (rojo / ámbar / verde) */}
      <span
        aria-hidden="true"
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#18221F]"
      >
        <span
          className={`w-2 h-2 rounded-full ${
            color === 'red' ? 'bg-[#EF4444]' : 'bg-[#475569]/50'
          }`}
        />
        <span
          className={`w-2 h-2 rounded-full ${
            color === 'amber' ? 'bg-[#F59E0B]' : 'bg-[#475569]/50'
          }`}
        />
        <span
          className={`w-2 h-2 rounded-full ${
            color === 'green' ? 'bg-[#22C55E]' : 'bg-[#475569]/50'
          }`}
        />
      </span>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </div>
  );
}

// Termómetro animado SVG + lectura en lenguaje cotidiano
function AnimatedThermometerCard({
  subscaleKey,
  avg,
  n,
  isSelected,
  onToggleSelect,
}: {
  subscaleKey: SubscaleKey;
  avg: number;
  n: number;
  isSelected: boolean;
  onToggleSelect: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const meta = SUBSCALE_META[subscaleKey];
  const cls = classifySubscale(subscaleKey, Math.round(avg));
  const insight = getEverydayDimensionInsight(subscaleKey, avg, n);

  const ratio = n === 0 ? 0 : Math.max(0.06, Math.min(1, avg / meta.maxScore));
  const tubeTop = 18;
  const tubeHeight = 132;
  const tubeBottom = tubeTop + tubeHeight; // 150
  const fillHeight = ratio * tubeHeight;
  const fillY = tubeBottom - fillHeight;

  const thresholdA =
    subscaleKey === 'exhaustion'
      ? 8 / 24
      : subscaleKey === 'depersonalization'
        ? 5 / 18
        : 6 / 18;
  const thresholdB =
    subscaleKey === 'exhaustion'
      ? 15 / 24
      : subscaleKey === 'depersonalization'
        ? 10 / 18
        : 12 / 18;

  const yThresholdA = tubeBottom - thresholdA * tubeHeight;
  const yThresholdB = tubeBottom - thresholdB * tubeHeight;

  const mercuryColor =
    n === 0
      ? '#94A3B8'
      : insight.trafficColor === 'green'
        ? '#15803D'
        : insight.trafficColor === 'amber'
          ? '#D97706'
          : '#DC2626';

  return (
    <button
      type="button"
      onClick={onToggleSelect}
      aria-pressed={isSelected}
      className={`text-left bg-white rounded-xl p-5 sm:p-6 border transition-all flex flex-col justify-between break-inside-avoid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
        isSelected
          ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20'
          : 'border-[#E2E7E4] hover:border-[#B6C7BF]'
      }`}
    >
      <div className="w-full">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5B6863] mb-1">
          <span>{meta.itemRangeLabel}</span>
          <span className="font-mono tabular-nums">Escala 0 a {meta.maxScore}</span>
        </div>

        <h3 className="font-display text-lg sm:text-xl font-semibold text-[#18221F] mb-3 text-balance">
          {meta.title}
        </h3>

        <div className="mb-4">
          <TrafficLightBadge
            color={insight.trafficColor}
            label={insight.trafficTitle}
          />
        </div>

        {/* Termómetro SVG animado + puntaje grande */}
        <div className="flex items-center gap-5 py-2">
          <div className="shrink-0">
            <svg
              viewBox="0 0 84 190"
              className="w-16 sm:w-20 h-40 overflow-visible"
              role="img"
              aria-label={`Termómetro de ${meta.title}: ${avg.toFixed(1)} de ${meta.maxScore}`}
            >
              {/* Bandas de referencia al lado del tubo */}
              {meta.invertedRisk ? (
                <>
                  <rect
                    x={12}
                    y={tubeTop}
                    width={5}
                    height={tubeBottom - yThresholdB > 0 ? yThresholdB - tubeTop : 0}
                    rx={2}
                    fill="#15803D"
                    opacity={0.75}
                  />
                  <rect
                    x={12}
                    y={yThresholdB}
                    width={5}
                    height={yThresholdA - yThresholdB}
                    rx={2}
                    fill="#D97706"
                    opacity={0.75}
                  />
                  <rect
                    x={12}
                    y={yThresholdA}
                    width={5}
                    height={tubeBottom - yThresholdA}
                    rx={2}
                    fill="#DC2626"
                    opacity={0.75}
                  />
                </>
              ) : (
                <>
                  <rect
                    x={12}
                    y={tubeTop}
                    width={5}
                    height={yThresholdB - tubeTop}
                    rx={2}
                    fill="#DC2626"
                    opacity={0.75}
                  />
                  <rect
                    x={12}
                    y={yThresholdB}
                    width={5}
                    height={yThresholdA - yThresholdB}
                    rx={2}
                    fill="#D97706"
                    opacity={0.75}
                  />
                  <rect
                    x={12}
                    y={yThresholdA}
                    width={5}
                    height={tubeBottom - yThresholdA}
                    rx={2}
                    fill="#15803D"
                    opacity={0.75}
                  />
                </>
              )}

              {/* Carcasa del tubo */}
              <rect
                x={26}
                y={tubeTop - 4}
                width={22}
                height={tubeHeight + 12}
                rx={11}
                fill="#F1F5F3"
                stroke="#CBD5E1"
                strokeWidth={2}
              />

              {/* Marcas graduadas */}
              {[0.25, 0.5, 0.75, 1].map((mark) => {
                const my = tubeBottom - mark * tubeHeight;
                return (
                  <g key={mark}>
                    <line
                      x1={50}
                      y1={my}
                      x2={57}
                      y2={my}
                      stroke="#94A3B8"
                      strokeWidth={1.5}
                    />
                    <text
                      x={61}
                      y={my + 3.5}
                      fontSize={9.5}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#5B6863"
                    >
                      {Math.round(mark * meta.maxScore)}
                    </text>
                  </g>
                );
              })}

              {/* Columna de mercurio animada */}
              <motion.rect
                x={31}
                width={12}
                rx={6}
                fill={mercuryColor}
                initial={
                  prefersReduced
                    ? { y: fillY, height: fillHeight }
                    : { y: tubeBottom, height: 0 }
                }
                animate={{ y: fillY, height: fillHeight }}
                transition={{
                  duration: prefersReduced ? 0 : 0.75,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />

              {/* Bulbo inferior del termómetro */}
              <circle
                cx={37}
                cy={164}
                r={17}
                fill="#F1F5F3"
                stroke="#CBD5E1"
                strokeWidth={2}
              />
              <motion.circle
                cx={37}
                cy={164}
                r={12.5}
                fill={mercuryColor}
                initial={prefersReduced ? { scale: 1 } : { scale: 0.85 }}
                animate={{ scale: 1 }}
                transition={{ duration: prefersReduced ? 0 : 0.45 }}
              />
              <circle cx={33} cy={160} r={3} fill="#FFFFFF" opacity={0.45} />
            </svg>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <div className="text-xs text-[#5B6863]">Promedio grupal</div>
              <div className="font-mono text-3xl sm:text-4xl font-semibold text-[#18221F] tabular-nums leading-none mt-1">
                {n === 0 ? '—' : avg.toFixed(1)}
                <span className="text-sm font-normal text-[#5B6863]">
                  {' '}
                  / {meta.maxScore}
                </span>
              </div>
              <div className={`text-xs font-semibold mt-1.5 ${cls.textClass}`}>
                {n === 0 ? 'Sin capturas' : cls.label}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E7E4]">
              <div className="text-[11px] font-semibold text-[#4A5753] mb-0.5">
                ¿Qué significa en el salón?
              </div>
              <p className="text-xs text-[#2D3A36] leading-relaxed">
                {insight.classroomMeaning}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full pt-3 mt-3 border-t border-[#E2E7E4] flex items-center justify-between gap-2 text-xs">
        <span className="text-[#4A5753] leading-snug">
          {insight.groupActionCue}
        </span>
        <span className="font-medium text-[#0F766E] whitespace-nowrap shrink-0 no-print">
          {isSelected ? 'Filtro activo' : 'Ver reactivos'}
        </span>
      </div>
    </button>
  );
}

// Distribución visual humana: "X de cada 10 docentes" por nivel del semáforo
function HumanDistributionCard({
  subscaleKey,
  counts,
  n,
}: {
  subscaleKey: SubscaleKey;
  counts: { low: number; mod: number; high: number };
  n: number;
}) {
  const prefersReduced = useReducedMotion();
  const meta = SUBSCALE_META[subscaleKey];
  const [focusedSegment, setFocusedSegment] = useState<number | null>(null);

  const segments =
    subscaleKey === 'accomplishment'
      ? [
          {
            label: 'Verde · Realización alta',
            everyday:
              'Sienten motivación, calma para resolver retos y satisfacción en el aula.',
            count: counts.high,
            color: '#15803D',
            textClass: 'text-[#15803D]',
            bgSoft: 'bg-[#ECFDF5]',
          },
          {
            label: 'Ámbar · Realización moderada',
            everyday:
              'Su percepción de logro fluctúa según el ritmo y presión de cada semana.',
            count: counts.mod,
            color: '#D97706',
            textClass: 'text-[#B45309]',
            bgSoft: 'bg-[#FFFBEB]',
          },
          {
            label: 'Rojo · Realización baja',
            everyday:
              'Les cuesta percibir avances frente a la sobrecarga diaria; requieren apoyo cercano.',
            count: counts.low,
            color: '#DC2626',
            textClass: 'text-[#B91C1C]',
            bgSoft: 'bg-[#FEF2F2]',
          },
        ]
      : [
          {
            label: 'Verde · Zona saludable',
            everyday:
              subscaleKey === 'exhaustion'
                ? 'Mantienen energía estable y logran descansar al salir de la escuela.'
                : 'Conservan trato cálido, paciencia y cercanía con alumnos y familias.',
            count: counts.low,
            color: '#15803D',
            textClass: 'text-[#15803D]',
            bgSoft: 'bg-[#ECFDF5]',
          },
          {
            label: 'Ámbar · Atención preventiva',
            everyday:
              subscaleKey === 'exhaustion'
                ? 'Muestran cansancio acumulado que pide pausas y mejor cierre de jornada.'
                : 'En días intensos recurren al piloto automático o sienten mayor impaciencia.',
            count: counts.mod,
            color: '#D97706',
            textClass: 'text-[#B45309]',
            bgSoft: 'bg-[#FFFBEB]',
          },
          {
            label: 'Rojo · Atención prioritaria',
            everyday:
              subscaleKey === 'exhaustion'
                ? 'Reportan agotamiento físico y mental frecuente al límite de sus fuerzas.'
                : 'Experimentan desgaste emocional fuerte o distancia defensiva ante la presión.',
            count: counts.high,
            color: '#DC2626',
            textClass: 'text-[#B91C1C]',
            bgSoft: 'bg-[#FEF2F2]',
          },
        ];

  const total = Math.max(n, 1);
  const activeItem = focusedSegment !== null ? segments[focusedSegment] : null;

  return (
    <div className="bg-white border border-[#E2E7E4] rounded-xl p-5 flex flex-col justify-between break-inside-avoid">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3 className="font-display text-lg font-semibold text-[#18221F]">
            {meta.shortTitle}
          </h3>
          <span className="text-xs font-mono text-[#5B6863] tabular-nums">
            n = {n}
          </span>
        </div>
        <p className="text-xs text-[#5B6863] mb-4">
          Toca un nivel del semáforo para explicar qué vive ese grupo.
        </p>

        {/* Barra apilada proporcional */}
        <div className="h-4 w-full bg-[#F1F5F3] rounded-full overflow-hidden flex mb-4">
          {segments.map((seg, idx) => {
            const pct = (seg.count / total) * 100;
            if (pct <= 0) return null;
            return (
              <motion.button
                key={seg.label}
                type="button"
                aria-label={`${seg.label}: ${seg.count} de ${n} docentes`}
                onClick={() =>
                  setFocusedSegment((prev) => (prev === idx ? null : idx))
                }
                initial={prefersReduced ? false : { opacity: 0.4 }}
                animate={{
                  opacity:
                    focusedSegment === null || focusedSegment === idx ? 1 : 0.4,
                }}
                transition={{ duration: prefersReduced ? 0 : 0.2 }}
                style={{
                  width: `${pct}%`,
                  backgroundColor: seg.color,
                }}
                className="h-full transition-opacity focus-visible:outline-none"
              />
            );
          })}
        </div>

        {/* Botones por nivel con traducción "X de cada 10 docentes" */}
        <div className="space-y-2">
          {segments.map((seg, idx) => {
            const pct = n > 0 ? Math.round((seg.count / n) * 100) : 0;
            const ratioLabel = formatEverydayRatio(seg.count, n);
            const isActive = focusedSegment === idx;

            return (
              <button
                key={seg.label}
                type="button"
                onClick={() =>
                  setFocusedSegment((prev) => (prev === idx ? null : idx))
                }
                className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                  isActive
                    ? `${seg.bgSoft} border-[#CBD5E1]`
                    : 'bg-[#F7F8F7] border-transparent hover:border-[#D4DDD8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#18221F] truncate">
                      {seg.label}
                    </div>
                    <div className="text-[11px] text-[#5B6863]">
                      {ratioLabel}
                    </div>
                  </div>
                </div>
                <div
                  className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${seg.textClass}`}
                >
                  {pct}% ({seg.count})
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-3 mt-4 border-t border-[#E2E7E4] text-xs text-[#2D3A36] leading-relaxed">
        {activeItem ? (
          <>
            <span className={`font-semibold ${activeItem.textClass}`}>
              {activeItem.label}:{' '}
            </span>
            {activeItem.everyday}
          </>
        ) : (
          <span className="text-[#5B6863]">
            {n === 0
              ? 'Esperando respuestas para mostrar proporciones.'
              : `Cada bloque traduce los puntos a proporción real sobre ${n} docentes participantes.`}
          </span>
        )}
      </div>
    </div>
  );
}

// Balanza visual: Desgaste acumulado vs. Recursos protectores
function EnergyBalanceVisual({ stats }: { stats: GroupStatsPayload }) {
  const prefersReduced = useReducedMotion();
  const exhPct = Math.round((stats.averages.exhaustion / 24) * 100);
  const depPct = Math.round((stats.averages.depersonalization / 18) * 100);
  const wearPct = Math.round((exhPct * 0.6 + depPct * 0.4));
  const accPct = Math.round((stats.averages.accomplishment / 18) * 100);

  const healthyGap = accPct - wearPct;

  return (
    <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 break-inside-avoid">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="text-xs font-semibold text-[#0F766E] mb-1">
              Balanza del colectivo docente
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#18221F] text-balance">
              Desgaste diario frente a sentido de realización
            </h3>
            <p className="text-xs sm:text-sm text-[#4A5753] mt-1">
              Compara en una sola vista cuánta carga está soportando el equipo
              contra la motivación y vocación que lo sostiene.
            </p>
          </div>

          <div className="space-y-4">
            {/* Barra de carga / desgaste */}
            <div>
              <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                <span className="font-semibold text-[#18221F]">
                  Carga y desgaste acumulado (Agotamiento + Distanciamiento)
                </span>
                <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                  {wearPct}% intensidad
                </span>
              </div>
              <div className="h-4 w-full bg-[#F1F5F3] rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    backgroundColor:
                      wearPct >= 60
                        ? '#DC2626'
                        : wearPct >= 35
                          ? '#D97706'
                          : '#0F766E',
                  }}
                  initial={prefersReduced ? false : { width: 0 }}
                  animate={{ width: `${Math.max(wearPct, 4)}%` }}
                  transition={{ duration: prefersReduced ? 0 : 0.7 }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-[#5B6863] mt-1 font-mono tabular-nums">
                <span>Agotamiento: {exhPct}%</span>
                <span>Distanciamiento: {depPct}%</span>
              </div>
            </div>

            {/* Barra de realización protectora */}
            <div>
              <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                <span className="font-semibold text-[#18221F]">
                  Energía protectora y realización con los alumnos
                </span>
                <span className="font-mono font-semibold text-[#15803D] tabular-nums">
                  {accPct}% fortaleza
                </span>
              </div>
              <div className="h-4 w-full bg-[#F1F5F3] rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#15803D]"
                  initial={prefersReduced ? false : { width: 0 }}
                  animate={{ width: `${Math.max(accPct, 4)}%` }}
                  transition={{ duration: prefersReduced ? 0 : 0.7 }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#F7F8F7] border border-[#E2E7E4] rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
            <HeartHandshake className="w-4 h-4 shrink-0" />
            <span>Lectura en palabras sencillas</span>
          </div>
          <p className="text-sm font-medium text-[#18221F] leading-snug">
            {healthyGap >= 15
              ? 'La vocación y el sentido de logro siguen por encima del cansancio.'
              : healthyGap >= -5
                ? 'La balanza está empatada: el cansancio ya compite con la motivación diaria.'
                : 'El desgaste está inclinando la balanza: el equipo necesita descarga antes de sumar nuevas exigencias.'}
          </p>
          <p className="text-xs text-[#4A5753] leading-relaxed">
            {healthyGap >= 15
              ? 'Esto significa que el grupo conserva herramientas para cuidar el aula, aunque conviene atender los focos rojos específicos.'
              : 'Para el diálogo con el grupo: reconocer este esfuerzo evita que los docentes sientan culpa y abre acuerdos prácticos de cuidado mutuo.'}
          </p>
        </div>
      </div>
    </div>
  );
}

// Fila interactiva de afirmación (muestra al hacer clic el desglose 0/1/2/3 en lenguaje cotidiano)
function InteractiveSignalRow({
  entry,
  rank,
  n,
  tone,
}: {
  entry: GroupStatsPayload['itemStats'][number];
  rank: number;
  n: number;
  tone: 'amber' | 'green';
}) {
  const [expanded, setExpanded] = useState<boolean>(false);
  const pct = Math.round((entry.avg / 3) * 100);
  const frequentCount = entry.counts[2] + entry.counts[3];
  const frequentRatio = formatEverydayRatio(frequentCount, n);
  const barColors = ['#94A3B8', '#FBBF24', '#F97316', '#DC2626'];
  const greenBarColors = ['#CBD5E1', '#86EFAC', '#22C55E', '#15803D'];

  return (
    <div className="border-b border-[#E2E7E4] last:border-b-0 pb-3.5 last:pb-0">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full text-left group focus-visible:outline-none"
      >
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <p className="text-sm text-[#18221F] font-medium leading-snug group-hover:text-[#0F766E] transition-colors">
            <span
              className={`font-mono text-xs mr-2 tabular-nums ${
                tone === 'amber' ? 'text-[#B45309]' : 'text-[#15803D]'
              }`}
            >
              0{rank}.
            </span>
            {entry.item.text}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono text-sm font-semibold text-[#18221F] tabular-nums">
              {entry.avg.toFixed(2)} / 3
            </span>
            <span className="text-[#5B6863] no-print">
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-2.5 bg-[#F1F5F3] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                tone === 'amber' ? 'bg-[#D97706]' : 'bg-[#15803D]'
              }`}
              style={{ width: `${Math.max(pct, 4)}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-[#4A5753] tabular-nums shrink-0">
            {frequentRatio} (cada semana/diario)
          </span>
        </div>
      </button>

      {expanded && (
        <div className="mt-3 p-3 rounded-lg bg-[#F7F8F7] border border-[#E2E7E4] space-y-2.5">
          <div className="text-[11px] font-semibold text-[#4A5753]">
            Así respondió el grupo a esta afirmación:
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FREQUENCY_OPTIONS.map((opt, idx) => {
              const count = entry.counts[idx];
              const optPct = n > 0 ? Math.round((count / n) * 100) : 0;
              const chipColor =
                tone === 'amber' ? barColors[idx] : greenBarColors[idx];
              return (
                <div
                  key={opt.value}
                  className="bg-white border border-[#E2E7E4] rounded-lg px-2.5 py-2"
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-[#5B6863] mb-0.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: chipColor }}
                    />
                    <span className="truncate">{opt.shortLabel}</span>
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#18221F] tabular-nums">
                    {optPct}%{' '}
                    <span className="text-xs font-normal text-[#5B6863]">
                      ({count})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResultsCharts({
  stats,
  isProjectionMode,
  selectedDimension,
  onSelectDimension,
}: ResultsChartsProps) {
  const [internalDim, setInternalDim] = useState<SubscaleKey | 'ALL'>('ALL');
  const activeDim = selectedDimension ?? internalDim;

  const setActiveDim = (next: SubscaleKey | 'ALL') => {
    if (onSelectDimension) {
      onSelectDimension(next);
    } else {
      setInternalDim(next);
    }
  };

  // Top 5 burnout stressors & Top 3 strengths
  const topStressors = [...stats.itemStats]
    .filter(
      (entry) =>
        entry.item.subscale === 'exhaustion' ||
        entry.item.subscale === 'depersonalization'
    )
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 5);

  const topStrengths = [...stats.itemStats]
    .filter((entry) => entry.item.subscale === 'accomplishment')
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 3);

  const visibleKeys =
    activeDim === 'ALL' ? SUBSCALE_KEYS : [activeDim];

  const highExhaustionCount = stats.distributions.exhaustion.high;
  const modOrHighExhaustionCount =
    stats.distributions.exhaustion.mod + stats.distributions.exhaustion.high;
  const highAccomplishmentCount = stats.distributions.accomplishment.high;

  return (
    <div className="space-y-6">
      {/* 1. Resumen ejecutivo en lenguaje cotidiano + barra de filtro interactiva */}
      <div className="bg-white border border-[#E2E7E4] rounded-xl p-5 sm:p-6 break-inside-avoid">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E2E7E4]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
              <Users className="w-4 h-4 shrink-0" />
              <span>
                Lectura rápida para proyectar · {stats.n} docentes participantes
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#18221F] text-balance">
              {stats.n === 0
                ? 'Esperando las primeras respuestas del taller'
                : `${formatEverydayRatio(modOrHighExhaustionCount, stats.n)} reportan cansancio moderado o alto; ${formatEverydayRatio(highAccomplishmentCount, stats.n)} conservan realización alta`}
            </h2>
            {stats.n > 0 && highExhaustionCount > 0 && (
              <p className="text-xs sm:text-sm text-[#4A5753]">
                {highExhaustionCount}{' '}
                {highExhaustionCount === 1
                  ? 'docente se encuentra'
                  : 'docentes se encuentran'}{' '}
                actualmente en semáforo rojo de agotamiento físico y emocional.
              </p>
            )}
          </div>

          {/* Filtro interactivo en una sola pantalla */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F7F8F7] border border-[#E2E7E4] rounded-lg no-print shrink-0">
            <span className="inline-flex items-center gap-1 px-2 text-xs text-[#5B6863]">
              <Filter className="w-3.5 h-3.5" />
              Enfocar:
            </span>
            <button
              type="button"
              onClick={() => setActiveDim('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeDim === 'ALL'
                  ? 'bg-white text-[#18221F] shadow-sm'
                  : 'text-[#5B6863] hover:text-[#18221F]'
              }`}
            >
              Las 3 dimensiones
            </button>
            {SUBSCALE_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveDim(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeDim === key
                    ? 'bg-white text-[#0F766E] font-semibold shadow-sm'
                    : 'text-[#5B6863] hover:text-[#18221F]'
                }`}
              >
                {SUBSCALE_META[key].shortTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Vista rápida de semáforo de las 3 dimensiones */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
          {SUBSCALE_KEYS.map((key) => {
            const meta = SUBSCALE_META[key];
            const avg = stats.averages[key];
            const insight = getEverydayDimensionInsight(key, avg, stats.n);
            const selected = activeDim === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveDim(selected ? 'ALL' : key)}
                className={`text-left px-3.5 py-3 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                  selected
                    ? 'bg-[#0F766E]/5 border-[#0F766E]'
                    : 'bg-[#F7F8F7] border-[#E2E7E4] hover:border-[#B6C7BF]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#18221F] truncate">
                    {meta.shortTitle}
                  </div>
                  <div className="text-[11px] text-[#5B6863] truncate">
                    {insight.trafficTitle}
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[#18221F] tabular-nums shrink-0">
                  {stats.n === 0 ? '—' : avg.toFixed(1)}/{meta.maxScore}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Termómetros animados por dimensión */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-[#0F766E]" />
            <h2 className="font-display text-xl font-semibold text-[#18221F]">
              Termómetros animados por dimensión
            </h2>
          </div>
          <span className="text-xs text-[#5B6863]">
            Haz clic en cualquier termómetro para enfocar sus reactivos
          </span>
        </div>

        <div
          className={`grid grid-cols-1 gap-5 ${
            visibleKeys.length === 1 ? 'md:grid-cols-1 max-w-2xl' : 'md:grid-cols-3'
          }`}
        >
          {visibleKeys.map((key) => (
            <AnimatedThermometerCard
              key={key}
              subscaleKey={key}
              avg={stats.averages[key]}
              n={stats.n}
              isSelected={activeDim === key}
              onToggleSelect={() =>
                setActiveDim(activeDim === key ? 'ALL' : key)
              }
            />
          ))}
        </div>
      </div>

      {/* 3. Distribución viva del grupo ("X de cada 10 docentes") */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#18221F]">
            ¿Cuántos docentes están en cada nivel del semáforo?
          </h2>
          <span className="text-xs text-[#5B6863]">
            Proporción comprensible por cada 10 participantes
          </span>
        </div>

        <div
          className={`grid grid-cols-1 gap-5 ${
            visibleKeys.length === 1 ? 'md:grid-cols-1 max-w-2xl' : 'md:grid-cols-3'
          }`}
        >
          {visibleKeys.map((key) => (
            <HumanDistributionCard
              key={key}
              subscaleKey={key}
              counts={stats.distributions[key]}
              n={stats.n}
            />
          ))}
        </div>
      </div>

      {/* 4. Balanza visual de energía vs desgaste */}
      <EnergyBalanceVisual stats={stats} />

      {/* 5. 5 focos prioritarios y 3 fortalezas interactivas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E2E7E4] rounded-xl p-6 break-inside-avoid">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B45309] mb-1">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Focos prioritarios para conversar en colectivo</span>
          </div>
          <h3 className="font-display text-xl font-semibold text-[#18221F] mb-1">
            5 señales de mayor desgaste en el plantel
          </h3>
          <p className="text-xs text-[#5B6863] mb-5">
            {isProjectionMode
              ? 'Toca cualquier afirmación para proyectar cuántas personas eligieron cada frecuencia.'
              : 'Toca cualquier afirmación para ver exactamente cómo respondió el grupo (Nunca a Casi diario).'}
          </p>

          <div className="space-y-4">
            {topStressors.map((entry, idx) => (
              <InteractiveSignalRow
                key={entry.item.id}
                entry={entry}
                rank={idx + 1}
                n={stats.n}
                tone="amber"
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E7E4] rounded-xl p-6 flex flex-col justify-between break-inside-avoid">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D] mb-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Recursos protectores del plantel</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-[#18221F] mb-1">
              3 principales fortalezas del equipo
            </h3>
            <p className="text-xs text-[#5B6863] mb-5">
              Aspectos positivos que sostienen la labor cotidiana en el salón.
              Toca cada una para inspeccionarla.
            </p>

            <div className="space-y-4">
              {topStrengths.map((entry, idx) => (
                <InteractiveSignalRow
                  key={entry.item.id}
                  entry={entry}
                  rank={idx + 1}
                  n={stats.n}
                  tone="green"
                />
              ))}
            </div>
          </div>

          <p className="text-xs text-[#4A5753] leading-relaxed pt-4 mt-4 border-t border-[#E2E7E4]">
            Consejo para la devolución: comenzar reconociendo estas fortalezas
            facilita que los docentes hablen del cansancio sin sentirse juzgados.
          </p>
        </div>
      </div>
    </div>
  );
}
