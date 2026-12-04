import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  classifySubscale,
  getTeacherRecommendations,
  SUBSCALE_META,
  SubscaleKey,
  SubscaleScores,
} from '../data/surveyItems';

interface PersonalReflectionProps {
  scores: SubscaleScores;
  sessionCode: string;
  sessionLabel: string;
  responseId?: string;
  onResetSurvey: () => void;
}

const SUBSCALE_ORDER: SubscaleKey[] = [
  'exhaustion',
  'depersonalization',
  'accomplishment',
];

export function PersonalReflection({
  scores,
  sessionCode,
  sessionLabel,
  responseId,
  onResetSurvey,
}: PersonalReflectionProps) {
  const recommendations = getTeacherRecommendations(scores);
  const [copiedFolio, setCopiedFolio] = useState<boolean>(false);

  const handleCopyFolio = async () => {
    if (!responseId) return;
    try {
      await navigator.clipboard.writeText(responseId);
      setCopiedFolio(true);
      setTimeout(() => setCopiedFolio(false), 2000);
    } catch {
      setCopiedFolio(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 sm:p-10 mb-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6863] mb-4">
          <span>Autorreflexión personal</span>
          <span aria-hidden="true">·</span>
          <span>{sessionLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{sessionCode}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 pb-8 border-b border-[#E2E7E4]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#15803D] mb-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Respuesta anónima confirmada en base de datos</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18221F] tracking-tight text-balance mb-3">
              Lectura personal de tu momento docente
            </h1>
            <p className="text-sm sm:text-base text-[#4A5753] leading-relaxed">
              Esta lectura es privada y visible únicamente en tu pantalla. No se
              guardó tu nombre ni ningún dato de contacto; al panel de la USAER
              50 únicamente llegan puntajes grupales anónimos.
            </p>
            {responseId && (
              <div className="mt-4 inline-flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#F7F8F7] border border-[#E2E7E4] text-xs text-[#2D3A36]">
                <span>Folio de confirmación anónimo:</span>
                <span className="font-mono font-semibold text-[#18221F]">
                  {responseId.slice(0, 18)}
                </span>
                <button
                  type="button"
                  onClick={handleCopyFolio}
                  className="inline-flex items-center gap-1 text-[#0F766E] hover:underline font-medium no-print"
                >
                  {copiedFolio ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-[#18221F] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              Imprimir o guardar PDF
            </button>
            <button
              type="button"
              onClick={onResetSurvey}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Responder de nuevo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-8 border-b border-[#E2E7E4]">
          {SUBSCALE_ORDER.map((key) => {
            const meta = SUBSCALE_META[key];
            const score = scores[key];
            const classification = classifySubscale(key, score);
            const percentage = Math.round((score / meta.maxScore) * 100);

            return (
              <div
                key={key}
                className="flex flex-col justify-between p-5 rounded-lg bg-[#F7F8F7] border border-[#E2E7E4]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5B6863] mb-2">
                    <span>{meta.itemRangeLabel}</span>
                    <span className="font-mono tabular-nums">
                      {score} / {meta.maxScore}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#18221F] mb-3">
                    {meta.shortTitle}
                  </h2>

                  <div className="w-full h-2 bg-[#E2E7E4] rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full transition-all duration-300 ${classification.barClass}`}
                      style={{ width: `${Math.max(percentage, 4)}%` }}
                    />
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${classification.bgClass} ${classification.textClass} ${classification.borderClass} mb-3`}
                  >
                    {classification.isProtective ? (
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{classification.label}</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#4A5753] leading-relaxed">
                  {classification.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="pt-8">
          <h2 className="font-display text-xl font-semibold text-[#18221F] mb-2">
            Sugerencias prácticas de cuidado docente
          </h2>
          <p className="text-sm text-[#5B6863] mb-6">
            Estrategias breves pensadas para la realidad de la escuela primaria y
            el trabajo conjunto con la USAER 50.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommendations.map((rec, idx) => (
              <div
                key={rec.title}
                className="pt-4 border-t border-[#E2E7E4] space-y-2"
              >
                <div className="text-xs font-mono text-[#0F766E] font-semibold tabular-nums">
                  0{idx + 1}
                </div>
                <h3 className="text-sm font-semibold text-[#18221F]">
                  {rec.title}
                </h3>
                <p className="text-sm text-[#4A5753] leading-relaxed">
                  {rec.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-[#5B6863] text-center max-w-2xl mx-auto leading-relaxed">
        Nota ética: Este termómetro es una herramienta educativa de
        autorreflexión y acompañamiento del taller de la USAER 50; sus puntajes
        no constituyen un diagnóstico clínico ni psicológico individual.
      </p>
    </section>
  );
}
