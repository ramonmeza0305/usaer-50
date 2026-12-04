export type SubscaleKey = 'exhaustion' | 'depersonalization' | 'accomplishment';

export interface SurveyItem {
  id: number;
  index: number;
  subscale: SubscaleKey;
  text: string;
}

export interface FrequencyOption {
  value: 0 | 1 | 2 | 3;
  label: string;
  fullLabel: string;
  shortLabel: string;
}

export interface SubscaleScores {
  exhaustion: number;
  depersonalization: number;
  accomplishment: number;
}

export type RiskLevel = 'bajo' | 'moderado' | 'alto';

export interface SubscaleClassification {
  level: RiskLevel;
  label: string;
  description: string;
  bgClass: string;
  textClass: string;
  barClass: string;
  borderClass: string;
  hexColor: string;
  isProtective: boolean;
}

// Strict constants synchronized with firebase-blueprint.json and firestore.rules
export const RESPONSE_ITEM_COUNT = 20;
export const SESSION_CODE_MIN_LENGTH = 1;
export const SESSION_CODE_MAX_LENGTH = 40;
export const SESSION_LABEL_MIN_LENGTH = 1;
export const SESSION_LABEL_MAX_LENGTH = 80;
export const SESSION_CODE_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const DEFAULT_SESSION_CODE = 'USAER50-TALLER';
export const DEFAULT_SESSION_LABEL = 'Taller de Bienestar Docente · USAER 50';

export const WELCOME_GREETING_PARAGRAPHS = [
  '¡Hola! mi nombre es Ramón Meza, psicólogo de la USAER 50, y me da mucho gusto acompañarlos en esta sesión.',
  'Antes de comenzar con nuestras dinámicas, te invito a responder este breve cuestionario. Lee cada afirmación y selecciona con qué frecuencia te has sentido así durante el último mes de clases.',
  'Tus respuestas son completamente confidenciales y anónimas; este ejercicio es una herramienta personal de autorreflexión para reconocer cómo llega nuestra energía hoy al taller. ¡Gracias por tu apertura!',
];

export const PODCAST_AUDIO_URL =
  '/assets/aistudio/96436b80321a87357b67e77b701d3509af564a4627127fac9dd4bcc9c40cc3eb_96436b80.mp3';

export const FREQUENCY_OPTIONS: FrequencyOption[] = [
  {
    value: 0,
    label: 'Nunca',
    fullLabel: '0 - Nunca',
    shortLabel: 'Nunca',
  },
  {
    value: 1,
    label: 'Pocas veces al mes',
    fullLabel: '1 - Pocas veces al mes',
    shortLabel: 'Pocas veces/mes',
  },
  {
    value: 2,
    label: '1 o 2 veces por semana',
    fullLabel: '2 - 1 o 2 veces por semana',
    shortLabel: '1-2 veces/sem',
  },
  {
    value: 3,
    label: 'Casi todos / Todos los días',
    fullLabel: '3 - Casi todos / Todos los días',
    shortLabel: 'Casi diario',
  },
];

export const SUBSCALE_META: Record<
  SubscaleKey,
  {
    title: string;
    shortTitle: string;
    maxScore: number;
    itemRangeLabel: string;
    description: string;
    invertedRisk: boolean;
  }
> = {
  exhaustion: {
    title: 'Agotamiento Emocional',
    shortTitle: 'Agotamiento',
    maxScore: 24,
    itemRangeLabel: 'Ítems 1–8',
    description:
      'Evalúa la sensación de desgaste físico y mental acumulada frente a las demandas del aula y la carga administrativa.',
    invertedRisk: false,
  },
  depersonalization: {
    title: 'Distanciamiento y Despersonalización',
    shortTitle: 'Distanciamiento',
    maxScore: 18,
    itemRangeLabel: 'Ítems 9–14',
    description:
      'Refleja respuestas de frialdad, irritabilidad o piloto automático como mecanismo de defensa ante la sobrecarga.',
    invertedRisk: false,
  },
  accomplishment: {
    title: 'Realización Personal y Sentido Docente',
    shortTitle: 'Realización',
    maxScore: 18,
    itemRangeLabel: 'Ítems 15–20',
    description:
      'Mide la empatía con el grupo, la calma ante retos del aula y la satisfacción con el impacto de la labor docente.',
    invertedRisk: true,
  },
};

export const SURVEY_ITEMS: SurveyItem[] = [
  // Dimensión 1: Agotamiento Emocional (0..7 -> max 24)
  {
    id: 1,
    index: 0,
    subscale: 'exhaustion',
    text: 'Me siento emocionalmente agotado(a) al terminar mi jornada escolar.',
  },
  {
    id: 2,
    index: 1,
    subscale: 'exhaustion',
    text: 'Me siento cansado(a) incluso antes de entrar al salón de clases por la mañana.',
  },
  {
    id: 3,
    index: 2,
    subscale: 'exhaustion',
    text: 'Siento que atender las demandas de los alumnos durante todo el día me exige un esfuerzo excesivo.',
  },
  {
    id: 4,
    index: 3,
    subscale: 'exhaustion',
    text: 'Siento que el trabajo docente me está "quemando" o rebasando.',
  },
  {
    id: 5,
    index: 4,
    subscale: 'exhaustion',
    text: 'Me siento frustrado(a) por las cargas administrativas o burocráticas de mi trabajo.',
  },
  {
    id: 6,
    index: 5,
    subscale: 'exhaustion',
    text: 'Siento que estoy trabajando demasiado y que me falta tiempo real para recuperarme.',
  },
  {
    id: 7,
    index: 6,
    subscale: 'exhaustion',
    text: 'Me cuesta desconectarme mentalmente de los problemas de la escuela cuando llego a casa.',
  },
  {
    id: 8,
    index: 7,
    subscale: 'exhaustion',
    text: 'Siento que estoy al límite de mis fuerzas físicas y mentales.',
  },

  // Dimensión 2: Distanciamiento y Despersonalización (8..13 -> max 18)
  {
    id: 9,
    index: 8,
    subscale: 'depersonalization',
    text: 'Noto que trato a algunos alumnos o familias de manera fría o distante, como si fueran solo un trámite.',
  },
  {
    id: 10,
    index: 9,
    subscale: 'depersonalization',
    text: 'Me he vuelto más impaciente o irritable con los estudiantes desde que inició el ciclo escolar.',
  },
  {
    id: 11,
    index: 10,
    subscale: 'depersonalization',
    text: 'Me preocupa que este trabajo me esté endureciendo emocionalmente.',
  },
  {
    id: 12,
    index: 11,
    subscale: 'depersonalization',
    text: 'A veces siento que respondo en "piloto automático" ante los conflictos o emociones del grupo.',
  },
  {
    id: 13,
    index: 12,
    subscale: 'depersonalization',
    text: 'Siento que los padres de familia o directivos me culpan de problemas que están fuera de mi control.',
  },
  {
    id: 14,
    index: 13,
    subscale: 'depersonalization',
    text: 'Evito involucrarme emocionalmente en las situaciones difíciles de mis alumnos para no desgastarme más.',
  },

  // Dimensión 3: Realización Personal (14..19 -> max 18)
  {
    id: 15,
    index: 14,
    subscale: 'accomplishment',
    text: 'Comprendo con facilidad cómo se sienten mis alumnos frente a lo que ocurre en el aula.',
  },
  {
    id: 16,
    index: 15,
    subscale: 'accomplishment',
    text: 'Manejo con eficacia y calma los problemas de conducta o aprendizaje que surgen en mi salón.',
  },
  {
    id: 17,
    index: 16,
    subscale: 'accomplishment',
    text: 'Siento que mi labor docente influye de manera positiva en la vida de mis estudiantes.',
  },
  {
    id: 18,
    index: 17,
    subscale: 'accomplishment',
    text: 'Me siento con energía y vitalidad para acompañar a mi grupo.',
  },
  {
    id: 19,
    index: 18,
    subscale: 'accomplishment',
    text: 'Logro crear con facilidad un ambiente tranquilo y seguro dentro de mi salón de clases.',
  },
  {
    id: 20,
    index: 19,
    subscale: 'accomplishment',
    text: 'Me siento satisfecho(a) y motivado(a) después de trabajar de cerca con mis alumnos.',
  },
];

export function computeSubscales(answers: number[]): SubscaleScores {
  let exhaustion = 0;
  let depersonalization = 0;
  let accomplishment = 0;

  for (let i = 0; i < 8; i++) exhaustion += answers[i] ?? 0;
  for (let i = 8; i < 14; i++) depersonalization += answers[i] ?? 0;
  for (let i = 14; i < 20; i++) accomplishment += answers[i] ?? 0;

  return { exhaustion, depersonalization, accomplishment };
}

export function classifySubscale(
  key: SubscaleKey,
  score: number
): SubscaleClassification {
  if (key === 'exhaustion') {
    if (score <= 8) {
      return {
        level: 'bajo',
        label: 'Carga baja',
        description:
          'Tu energía y recuperación cotidiana se mantienen en un rango manejable frente a las demandas del aula.',
        bgClass: 'bg-[#ECFDF5]',
        textClass: 'text-[#15803D]',
        barClass: 'bg-[#15803D]',
        borderClass: 'border-[#BBF7D0]',
        hexColor: '#15803D',
        isProtective: true,
      };
    }
    if (score <= 15) {
      return {
        level: 'moderado',
        label: 'Desgaste moderado',
        description:
          'Existen señales de cansancio acumulado. Es un buen momento para reforzar límites de horario y rituales de cierre de jornada.',
        bgClass: 'bg-[#FFFBEB]',
        textClass: 'text-[#B45309]',
        barClass: 'bg-[#D97706]',
        borderClass: 'border-[#FDE68A]',
        hexColor: '#D97706',
        isProtective: false,
      };
    }
    return {
      level: 'alto',
      label: 'Desgaste alto',
      description:
        'Tu nivel de agotamiento físico y emocional es elevado. Prioriza estrategias de descarga, descanso real y acompañamiento colegiado.',
      bgClass: 'bg-[#FEF2F2]',
      textClass: 'text-[#B91C1C]',
      barClass: 'bg-[#DC2626]',
      borderClass: 'border-[#FECACA]',
      hexColor: '#DC2626',
      isProtective: false,
    };
  }

  if (key === 'depersonalization') {
    if (score <= 5) {
      return {
        level: 'bajo',
        label: 'Vínculo cercano',
        description:
          'Conservas disponibilidad afectiva y cercanía pedagógica en el trato cotidiano con estudiantes y familias.',
        bgClass: 'bg-[#ECFDF5]',
        textClass: 'text-[#15803D]',
        barClass: 'bg-[#15803D]',
        borderClass: 'border-[#BBF7D0]',
        hexColor: '#15803D',
        isProtective: true,
      };
    }
    if (score <= 10) {
      return {
        level: 'moderado',
        label: 'Distanciamiento moderado',
        description:
          'Aparecen respuestas automáticas o cierta coraza emocional para sobrellevar días intensos. Cuida tus pausas de regulación.',
        bgClass: 'bg-[#FFFBEB]',
        textClass: 'text-[#B45309]',
        barClass: 'bg-[#D97706]',
        borderClass: 'border-[#FDE68A]',
        hexColor: '#D97706',
        isProtective: false,
      };
    }
    return {
      level: 'alto',
      label: 'Distanciamiento alto',
      description:
        'El desgaste está generando endurecimiento o piloto automático como defensa. Conviene abrir espacios seguros de escucha profesional.',
      bgClass: 'bg-[#FEF2F2]',
      textClass: 'text-[#B91C1C]',
      barClass: 'bg-[#DC2626]',
      borderClass: 'border-[#FECACA]',
      hexColor: '#DC2626',
      isProtective: false,
    };
  }

  // Realización personal (puntuación alta = protectora; baja = señal de alerta)
  if (score >= 13) {
    return {
      level: 'alto',
      label: 'Realización alta (factor protector)',
      description:
        'Mantienes un sólido sentido de propósito, calma en el aula y reconocimiento del impacto de tu trabajo.',
      bgClass: 'bg-[#ECFDF5]',
      textClass: 'text-[#15803D]',
      barClass: 'bg-[#15803D]',
      borderClass: 'border-[#BBF7D0]',
      hexColor: '#15803D',
      isProtective: true,
    };
  }
  if (score >= 7) {
    return {
      level: 'moderado',
      label: 'Realización moderada',
      description:
        'Tu percepción de logro fluctúa según la carga semanal. Reconocer avances pequeños y apoyarte en pares fortalece este recurso.',
      bgClass: 'bg-[#FFFBEB]',
      textClass: 'text-[#B45309]',
      barClass: 'bg-[#D97706]',
      borderClass: 'border-[#FDE68A]',
      hexColor: '#D97706',
      isProtective: false,
    };
  }
  return {
    level: 'bajo',
    label: 'Realización baja (atención)',
    description:
      'Predomina la sensación de estancamiento o poca eficacia. El acompañamiento entre pares y metas realistas a corto plazo pueden ayudar.',
    bgClass: 'bg-[#FEF2F2]',
    textClass: 'text-[#B91C1C]',
    barClass: 'bg-[#DC2626]',
    borderClass: 'border-[#FECACA]',
    hexColor: '#DC2626',
    isProtective: false,
  };
}

export function getTeacherRecommendations(scores: SubscaleScores): {
  title: string;
  body: string;
}[] {
  const recs: { title: string; body: string }[] = [];

  if (scores.exhaustion >= 16) {
    recs.push({
      title: 'Ritual de cierre y fronteras de jornada',
      body: 'Define un gesto concreto al salir de la escuela para indicarle a tu mente que la jornada terminó y protege tus horas de descanso sin revisar pendientes.',
    });
  } else if (scores.exhaustion >= 9) {
    recs.push({
      title: 'Anclajes somáticos y micro-pausas',
      body: 'Antes de atender al grupo o tras una situación tensa, dedica 60 segundos a soltar hombros y respirar profundo para regular tu sistema nervioso.',
    });
  } else {
    recs.push({
      title: 'Sostener tus hábitos de recuperación',
      body: 'Tus niveles de energía muestran buen equilibrio. Mantén los espacios personales que hoy te permiten desconectar mentalmente de la escuela.',
    });
  }

  if (scores.depersonalization >= 11) {
    recs.push({
      title: 'Pausa antes del piloto automático',
      body: 'Cuando sientas irritabilidad o distancia ante un alumno o madre de familia, usa una pausa breve y apóyate en la red de escucha con compañeros y USAER.',
    });
  } else if (scores.depersonalization >= 6) {
    recs.push({
      title: 'Cuidar el desgaste por compasión',
      body: 'Acompañar problemáticas familiares complejas cansa. Comparte casos difíciles en colegiado para no cargar en solitario situaciones fuera de tu control.',
    });
  } else {
    recs.push({
      title: 'Vínculo pedagógico preservado',
      body: 'Conservas empatía y cercanía con tu grupo; es uno de los factores que más protegen la convivencia dentro del salón de clases.',
    });
  }

  if (scores.accomplishment <= 6) {
    recs.push({
      title: 'Romper el mito del sacrificio',
      body: 'Cuidarte no es falta de vocación: registra un avance pequeño por semana en tu grupo y acércate al equipo USAER para construir apoyos alcanzables.',
    });
  } else if (scores.accomplishment <= 12) {
    recs.push({
      title: 'Visibilizar prácticas que sí funcionan',
      body: 'Comparte con un colega una estrategia que dio resultado reciente; transformar la sala de maestros en red de apoyo fortalece la eficacia percibida.',
    });
  } else {
    recs.push({
      title: 'Tu sentido de propósito es un ancla',
      body: 'La claridad sobre el impacto positivo de tu labor actúa como amortiguador frente a las cargas administrativas.',
    });
  }

  return recs;
}

export function getWorkshopFocusRecommendation(
  avgExhaustion: number,
  avgDepersonalization: number,
  avgAccomplishment: number
): {
  headline: string;
  summary: string;
  suggestedActions: string[];
} {
  const highExh = avgExhaustion >= 15;
  const modExh = avgExhaustion >= 9 && avgExhaustion < 15;
  const highDep = avgDepersonalization >= 10;
  const lowAcc = avgAccomplishment <= 7;

  if (highExh && (highDep || lowAcc)) {
    return {
      headline: 'Prioridad alta: contención emocional y alivio de carga operativa',
      summary:
        'El colectivo muestra señales simultáneas de agotamiento elevado y deterioro en el vínculo o sentido de eficacia. Conviene abrir un espacio de escucha antes de abordar contenidos técnicos.',
      suggestedActions: [
        'Iniciar el taller validando el cansancio docente sin juicios y rompiendo el mito del sacrificio.',
        'Acordar con dirección una revisión práctica de formatos o cargas administrativas duplicadas.',
        'Establecer canales ágiles de acompañamiento USAER para casos de aula de alta demanda.',
      ],
    };
  }

  if (highExh || modExh) {
    return {
      headline: 'Prioridad principal: gestión de energía, límites y micro-recuperación',
      summary:
        'El desgaste se concentra en el agotamiento físico y mental por sobrecarga diaria, mientras se conserva en buena medida el sentido de propósito docente.',
      suggestedActions: [
        'Practicar anclajes somáticos breves para co-regular la calma en el aula.',
        'Promover rituales de cierre de jornada para facilitar el desapego mental al llegar a casa.',
        'Revisar en colegiado los 5 focos de mayor desgaste para acordar soluciones de escuela.',
      ],
    };
  }

  if (highDep || lowAcc) {
    return {
      headline: 'Prioridad principal: clima colegiado y fortalecimiento de eficacia compartida',
      summary:
        'Aunque la fatiga física promedio es contenida, se observa distanciamiento o menor percepción de logro. El foco del taller debe fortalecer el sentido de equipo.',
      suggestedActions: [
        'Transformar los espacios colegiados en redes de escucha activa y apoyo mutuo.',
        'Revisar estrategias de comunicación asertiva con madres y padres de familia.',
        'Visibilizar logros cotidianos de los estudiantes acompañados junto con USAER.',
      ],
    };
  }

  return {
    headline: 'Panorama grupal saludable con oportunidades de prevención',
    summary:
      'El promedio del colectivo se ubica en rangos manejables y mantiene un buen nivel de realización personal. Es buen momento para consolidar hábitos protectores.',
    suggestedActions: [
      'Visibilizar y celebrar los recursos protectores que ya existen en el plantel.',
      'Atender de manera preventiva los focos individuales con mayor puntaje.',
      'Sostener espacios periódicos de cuidado docente dentro de las sesiones de CTE.',
    ],
  };
}

export function sanitizeSessionCode(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, SESSION_CODE_MAX_LENGTH);
}

export interface EverydayDimensionInsight {
  trafficColor: 'green' | 'amber' | 'red';
  trafficTitle: string;
  classroomMeaning: string;
  groupActionCue: string;
}

export function getEverydayDimensionInsight(
  key: SubscaleKey,
  avg: number,
  n: number
): EverydayDimensionInsight {
  if (n === 0) {
    return {
      trafficColor: 'green',
      trafficTitle: 'En espera de respuestas',
      classroomMeaning:
        'Aún no hay cuestionarios capturados para esta sesión.',
      groupActionCue:
        'Proyecta el código QR para que el colectivo comience a responder.',
    };
  }

  if (key === 'exhaustion') {
    if (avg <= 8) {
      return {
        trafficColor: 'green',
        trafficTitle: 'Semáforo verde · Energía estable',
        classroomMeaning:
          'La mayoría logra cerrar el día escolar sin sentir que el cansancio físico o mental los rebasa.',
        groupActionCue:
          'Conservar los descansos reales y proteger tiempos libres fuera del horario escolar.',
      };
    }
    if (avg <= 15) {
      return {
        trafficColor: 'amber',
        trafficTitle: 'Semáforo ámbar · Cansancio acumulado',
        classroomMeaning:
          'Varios docentes llegan cansados desde la mañana o sienten dificultad para desconectar de la escuela en casa.',
        groupActionCue:
          'Acordar pausas activas cortas y revisar qué tareas administrativas se pueden simplificar.',
      };
    }
    return {
      trafficColor: 'red',
      trafficTitle: 'Semáforo rojo · Sobrecarga alta',
      classroomMeaning:
        'El colectivo reporta agotamiento frecuente al atender demandas del grupo y trámites escolares sin tiempo suficiente para recuperarse.',
      groupActionCue:
        'Priorizar contención emocional, alivio de carga burocrática y apoyo directo en el aula.',
    };
  }

  if (key === 'depersonalization') {
    if (avg <= 5) {
      return {
        trafficColor: 'green',
        trafficTitle: 'Semáforo verde · Trato cercano',
        classroomMeaning:
          'El equipo mantiene paciencia, escucha empática y calidez en la relación diaria con alumnos y familias.',
        groupActionCue:
          'Seguir cuidando el diálogo respetuoso entre colegas y con padres de familia.',
      };
    }
    if (avg <= 10) {
      return {
        trafficColor: 'amber',
        trafficTitle: 'Semáforo ámbar · Señales de alerta',
        classroomMeaning:
          'En momentos de alta presión aparecen respuestas en piloto automático o impaciencia para protegerse del desgaste.',
        groupActionCue:
          'Abrir espacios breves de desahogo en colegiado antes de que aumente la irritabilidad.',
      };
    }
    return {
      trafficColor: 'red',
      trafficTitle: 'Semáforo rojo · Coraza defensiva',
      classroomMeaning:
        'El estrés sostenido está generando distancia emocional o sensación de ser culpado por situaciones fuera de control.',
      groupActionCue:
        'Acompañamiento cercano de USAER y estrategias colectivas para manejar situaciones complejas con familias.',
    };
  }

  // Realización personal (puntuación alta = verde)
  if (avg >= 13) {
    return {
      trafficColor: 'green',
      trafficTitle: 'Semáforo verde · Fortaleza activa',
      classroomMeaning:
        'Los docentes sienten claridad en su impacto positivo, calma para resolver retos del salón y motivación con sus alumnos.',
      groupActionCue:
        'Reconocer públicamente estas fortalezas como base del trabajo en equipo.',
    };
  }
  if (avg >= 7) {
    return {
      trafficColor: 'amber',
      trafficTitle: 'Semáforo ámbar · Motivación variable',
      classroomMeaning:
        'El sentido de logro sube y baja según la carga de la semana; a veces cuesta notar los avances del grupo.',
      groupActionCue:
        'Compartir experiencias exitosas entre pares para reforzar la confianza pedagógica.',
    };
  }
  return {
    trafficColor: 'red',
    trafficTitle: 'Semáforo rojo · Desgaste de propósito',
    classroomMeaning:
      'La sobrecarga dificulta disfrutar el trabajo cercano con los alumnos o sentir eficacia en el aula.',
    groupActionCue:
      'Trabajar metas pequeñas alcanzables y acompañamiento colegiado sin juicios.',
  };
}

export function formatEverydayRatio(count: number, total: number): string {
  if (total <= 0) return '0 de cada 10 docentes';
  const outOfTen = Math.round((count / total) * 10);
  if (count > 0 && outOfTen === 0) {
    return `${count} de ${total} docentes`;
  }
  return `${outOfTen} de cada 10 docentes`;
}

