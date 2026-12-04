import { BookOpen, Lock, ShieldCheck, Users } from 'lucide-react';
import { FREQUENCY_OPTIONS, SUBSCALE_META, SubscaleKey } from '../data/surveyItems';

interface MethodologyViewProps {
  onGoToSurvey: () => void;
}

const KEYS: SubscaleKey[] = ['exhaustion', 'depersonalization', 'accomplishment'];

export function MethodologyView({ onGoToSurvey }: MethodologyViewProps) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 sm:p-10">
        <div className="text-xs text-[#5B6863] mb-3">
          <span>Marco pedagógico y ético</span>
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <span>USAER 50</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18221F] tracking-tight text-balance mb-4">
          ¿Qué evalúa este termómetro y cómo protege tu privacidad?
        </h1>
        <p className="text-base text-[#4A5753] leading-relaxed max-w-2xl mb-6">
          Esta herramienta adapta las tres dimensiones clásicas del desgaste
          profesional docente al contexto cotidiano de las escuelas primarias y
          del acompañamiento de la USAER 50. Su propósito es orientar talleres de
          autocuidado y acuerdos colegiados, nunca evaluar ni etiquetar a
          personas.
        </p>

        <button
          type="button"
          onClick={onGoToSurvey}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4" />
          Ir al cuestionario
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {KEYS.map((key, idx) => {
          const meta = SUBSCALE_META[key];
          return (
            <div
              key={key}
              className="bg-white border border-[#E2E7E4] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#5B6863] mb-2">
                  <span className="font-mono text-[#0F766E] font-semibold">
                    0{idx + 1} · {meta.itemRangeLabel}
                  </span>
                  <span className="font-mono tabular-nums">
                    0–{meta.maxScore} pts
                  </span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[#18221F] mb-2.5">
                  {meta.title}
                </h2>
                <p className="text-sm text-[#4A5753] leading-relaxed mb-4">
                  {meta.description}
                </p>
              </div>
              <p className="text-xs text-[#5B6863] pt-3 border-t border-[#E2E7E4]">
                {meta.invertedRisk
                  ? 'Interpretación: a mayor puntaje, mayor recurso protector.'
                  : 'Interpretación: a mayor puntaje, mayor señal de desgaste.'}
              </p>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-[#18221F] mb-4">
          Escala de frecuencia (0 a 3)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {FREQUENCY_OPTIONS.map((opt) => (
            <div
              key={opt.value}
              className="p-4 rounded-lg bg-[#F7F8F7] border border-[#E2E7E4]"
            >
              <div className="font-mono text-lg font-semibold text-[#0F766E] tabular-nums mb-1">
                {opt.value} puntos
              </div>
              <div className="text-sm font-medium text-[#18221F]">
                {opt.label}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#E2E7E4]">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#18221F]">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <span>Cero datos personales</span>
            </div>
            <p className="text-sm text-[#4A5753] leading-relaxed">
              Las reglas de seguridad de la base de datos rechazan cualquier envío
              que intente incluir nombre, correo o campos adicionales.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#18221F]">
              <Lock className="w-4 h-4 text-[#0F766E]" />
              <span>Acceso restringido</span>
            </div>
            <p className="text-sm text-[#4A5753] leading-relaxed">
              Únicamente el psicólogo autorizado de la USAER 50 puede consultar
              las estadísticas agregadas por sesión o plantel.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#18221F]">
              <Users className="w-4 h-4 text-[#0F766E]" />
              <span>Uso en taller y CTE</span>
            </div>
            <p className="text-sm text-[#4A5753] leading-relaxed">
              Los promedios por ítem ayudan a priorizar temas reales de apoyo
              emocional, gestión del tiempo y clima escolar.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
