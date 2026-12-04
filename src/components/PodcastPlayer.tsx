import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  X,
} from 'lucide-react';
import { PODCAST_AUDIO_URL } from '../data/surveyItems';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function PodcastPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isCardVisible, setIsCardVisible] = useState<boolean>(true);
  const [miniDismissed, setMiniDismissed] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<boolean>(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsCardVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(false);

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
        setHasStarted(true);
        setMiniDismissed(false);
      } catch {
        setAudioError(true);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const skipBy = (delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxTime = Number.isFinite(audio.duration) ? audio.duration : duration;
    const nextTime = Math.max(0, Math.min(maxTime || 0, audio.currentTime + delta));
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const val = Number(e.target.value);
    audio.currentTime = val;
    setCurrentTime(val);
  };

  const cycleRate = () => {
    const rates = [1, 1.25, 1.5];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const nextRate = rates[nextIdx];
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  const showFloatingMini = !isCardVisible && (isPlaying || hasStarted) && !miniDismissed;

  return (
    <>
      <audio
        ref={audioRef}
        src={PODCAST_AUDIO_URL}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const target = e.currentTarget;
          if (Number.isFinite(target.duration)) {
            setDuration(target.duration);
          }
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={() => {
          setIsPlaying(false);
        }}
        onError={() => {
          setAudioError(true);
          setIsPlaying(false);
        }}
      />

      <div
        ref={containerRef}
        className="bg-white border border-[#E2E7E4] rounded-2xl p-6 sm:p-7 mb-8 no-print"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-[#0F766E]/10 text-[#0F766E] shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-[#5B6863] mb-1">
                <span>Podcast del Docente</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>Bienvenida al taller USAER 50</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#18221F] leading-snug">
                La anatomía del desgaste profesional
              </h2>
              <p className="text-sm text-[#4A5753] leading-relaxed mt-1">
                Escúchalo como introducción o déjalo reproducir mientras
                respondes las 20 afirmaciones.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cycleRate}
              className="px-3 py-2 text-xs font-mono font-semibold border border-[#D4DDD8] bg-[#F7F8F7] hover:bg-white text-[#18221F] rounded-lg transition-colors whitespace-nowrap"
              title="Cambiar velocidad de reproducción"
            >
              {playbackRate}x
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-3 border-t border-[#E2E7E4]">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => skipBy(-15)}
              aria-label="Retroceder 15 segundos"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-[#4A5753] hover:text-[#18221F] transition-colors"
              title="-15s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pausar podcast' : 'Reproducir podcast'}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Escuchar audio</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => skipBy(15)}
              aria-label="Adelantar 15 segundos"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D4DDD8] bg-white hover:bg-[#F7F8F7] text-[#4A5753] hover:text-[#18221F] transition-colors"
              title="+15s"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center gap-3">
            <span className="text-xs font-mono text-[#5B6863] tabular-nums w-10 text-right shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Progreso del podcast"
              className="w-full accent-[#0F766E] h-1.5 bg-[#E2E7E4] rounded-lg cursor-pointer"
            />
            <span className="text-xs font-mono text-[#5B6863] tabular-nums w-10 shrink-0">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {audioError && (
          <p className="mt-3 text-xs text-[#B91C1C]">
            No se pudo reproducir el audio automáticamente. Presiona "Escuchar
            audio" nuevamente para reintentar.
          </p>
        )}
      </div>

      {/* Mini reproductor flotante discreto al desplazarse por las 20 preguntas */}
      {showFloatingMini && (
        <div
          role="region"
          aria-label="Control flotante del Podcast del Docente"
          className="fixed bottom-4 right-4 z-40 max-w-xs w-[calc(100vw-2rem)] bg-white/95 backdrop-blur-sm border border-[#D4DDD8] rounded-xl shadow-lg p-3 no-print"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <Volume2 className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span className="text-xs font-semibold text-[#18221F] truncate">
                Podcast del Docente
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMiniDismissed(true)}
              aria-label="Ocultar reproductor flotante"
              className="p-1 text-[#5B6863] hover:text-[#18221F] rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="w-full h-1 bg-[#E2E7E4] rounded-full overflow-hidden mb-2.5">
            <div
              className="h-full bg-[#0F766E] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => skipBy(-15)}
                aria-label="Retroceder 15 segundos"
                className="p-1.5 rounded-md border border-[#E2E7E4] text-[#4A5753] hover:text-[#18221F]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pausar podcast' : 'Reproducir podcast'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Seguir</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => skipBy(15)}
                aria-label="Adelantar 15 segundos"
                className="p-1.5 rounded-md border border-[#E2E7E4] text-[#4A5753] hover:text-[#18221F]"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleRate}
                className="px-2 py-1 text-[11px] font-mono font-semibold border border-[#E2E7E4] rounded text-[#4A5753]"
              >
                {playbackRate}x
              </button>
              <span className="text-[11px] font-mono text-[#5B6863] tabular-nums">
                {formatTime(currentTime)}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
