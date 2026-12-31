/**
 * Capa Global de Ambientación Festiva de DocentOS (Halloween, Navidad y Verano)
 * Transforma DocentOS en su totalidad durante fechas festivas:
 * - Efectos de partículas (Nieve cósmica para Navidad / Murciélagos y brumas astrales para Halloween / Pétalos y motas cálidas con acentos pastel para Verano)
 * - Tira conmemorativa de temporada
 */

import React, { useState, useEffect } from 'react';
import { useSeasonalDisplay, SEASONAL_INFO } from '../lib/seasonalTheme';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './seasonal-christmas.css';
import './seasonal-summer.css';

/** Flor tropical de cinco pétalos para la franja de verano. */
const TropicalFlower: React.FC<{ mirror?: boolean }> = ({ mirror = false }) => (
  <svg
    aria-hidden
    width="34"
    height="34"
    viewBox="0 0 40 40"
    className="shrink-0"
    style={mirror ? { transform: 'scaleX(-1)' } : undefined}
  >
    <g transform="translate(20 20)">
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="0" cy="-11" rx="5.2" ry="9" fill={angle % 144 === 0 ? '#f9a8d4' : '#fb923c'} transform={`rotate(${angle})`} />
      ))}
      <circle cx="0" cy="0" r="4.4" fill="#fbbf24" />
      <circle cx="0" cy="0" r="1.9" fill="#b45309" />
    </g>
  </svg>
);

/** Serpentina ondulada de carnaval que cae girando suavemente en verano. */
const StreamerShape: React.FC = () => (
  <svg viewBox="0 0 44 132" aria-hidden="true">
    <path
      d="M22 2C6 18 38 34 20 52C4 68 38 84 20 102C10 112 14 122 22 130"
      fill="none"
      stroke="currentColor"
      strokeWidth="6.5"
      strokeLinecap="round"
    />
    <path
      d="M22 2C6 18 38 34 20 52C4 68 38 84 20 102C10 112 14 122 22 130"
      fill="none"
      stroke="rgba(255, 255, 255, 0.34)"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

/** Paleta de globos de agua del carnaval peruano: aqua, celeste, coral, rosa y amarillo. */
const WATER_BALLOON_PALETTES = [
  { light: '#ccfbf1', mid: '#5eead4', deep: '#0f766e' },
  { light: '#e0f2fe', mid: '#7dd3fc', deep: '#0369a1' },
  { light: '#ffedd5', mid: '#fdba74', deep: '#c2410c' },
  { light: '#fce7f3', mid: '#f9a8d4', deep: '#be185d' },
  { light: '#fef9c3', mid: '#fde047', deep: '#a16207' },
];

/** Globo de agua translúcido con brillo y nudo, protagonista del carnaval. */
const WaterBalloonShape: React.FC<{ index: number }> = ({ index }) => {
  const palette = WATER_BALLOON_PALETTES[index % WATER_BALLOON_PALETTES.length];
  const gradientId = `veranoWaterBalloon${index}`;
  return (
    <svg viewBox="0 0 48 64" aria-hidden="true">
      <defs>
        <radialGradient id={gradientId} cx="34%" cy="26%" r="80%">
          <stop offset="0%" stopColor={palette.light} stopOpacity="0.96" />
          <stop offset="48%" stopColor={palette.mid} stopOpacity="0.86" />
          <stop offset="100%" stopColor={palette.deep} stopOpacity="0.86" />
        </radialGradient>
      </defs>
      <path
        d="M24 4C37 4 45 16 45 30C45 43 36 51 24 51C12 51 3 43 3 30C3 16 11 4 24 4Z"
        fill={`url(#${gradientId})`}
        stroke="rgba(255, 255, 255, 0.38)"
        strokeWidth="1.2"
      />
      <path d="M20 50L16 60L24 56L32 60L28 50Z" fill={palette.deep} />
      <ellipse cx="15" cy="19" rx="5" ry="8.5" transform="rotate(26 15 19)" fill="#ffffff" fillOpacity="0.58" />
      <circle cx="33" cy="15" r="2.4" fill="#ffffff" fillOpacity="0.42" />
      <path
        d="M11 40C14 45 19 48 26 48"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

/** Gota de agua que salpica entre los globos. */
const WaterDropShape: React.FC = () => (
  <svg viewBox="0 0 18 26" aria-hidden="true">
    <path
      d="M9 1C13 8 16 12 16 17C16 21.4 12.9 24.5 9 24.5C5.1 24.5 2 21.4 2 17C2 12 5 8 9 1Z"
      fill="currentColor"
    />
    <ellipse cx="6.6" cy="15.5" rx="1.8" ry="3.2" transform="rotate(18 6.6 15.5)" fill="rgba(255, 255, 255, 0.6)" />
  </svg>
);

/** Sombra de hojas de palmera proyectada en las esquinas superiores del fondo. */
const PalmFrondShadow: React.FC = () => (
  <svg viewBox="0 0 640 360" fill="none" aria-hidden="true">
    <g fill="currentColor">
      <path d="M640-20C500 26 392 92 310 192C416 128 520 92 650 74Z" />
      <path d="M668 28C530 66 432 138 368 240C468 174 572 144 688 134Z" />
      <path d="M648 96C524 120 434 180 382 270C472 216 570 194 668 190Z" />
      <path d="M626 170C530 188 454 236 410 308C482 266 564 250 642 252Z" />
      <path d="M636-40C500-12 392 38 304 122C416 68 528 46 658 44Z" />
      <path d="M552-72C432-36 338 14 270 88C370 44 480 32 596 42Z" />
    </g>
  </svg>
);

/** Ramita de acebo: dos hojas y tres bayas. `mirror` la gira para que el par quede simétrico. */
const HollySprig: React.FC<{ mirror?: boolean }> = ({ mirror = false }) => (
  <svg aria-hidden width="44" height="22" viewBox="0 0 44 22" className="shrink-0" style={mirror ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M22 11c-4-7-12-9-20-6 3 6 11 9 20 6z" fill="#2f9e6b" />
    <path d="M22 11c4 7 12 9 20 6-3-6-11-9-20-6z" fill="#237a53" />
    <circle cx="22" cy="9" r="3.2" fill="#dc2626" />
    <circle cx="18.5" cy="12.5" r="3" fill="#ef4444" />
    <circle cx="25.5" cy="12.5" r="3" fill="#b91c1c" />
  </svg>
);

export const SeasonalGlobalOverlay: React.FC = () => {
  const { t } = useTranslation();
  const { theme, showBanner, showParticles } = useSeasonalDisplay();
  const [dismissBanner, setDismissBanner] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [narrowScreen, setNarrowScreen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const widthQuery = window.matchMedia('(max-width: 767px)');
    const updateMotion = () => setReduceMotion(motionQuery.matches);
    const updateWidth = () => setNarrowScreen(widthQuery.matches);
    updateMotion();
    updateWidth();
    motionQuery.addEventListener('change', updateMotion);
    widthQuery.addEventListener('change', updateWidth);
    return () => {
      motionQuery.removeEventListener('change', updateMotion);
      widthQuery.removeEventListener('change', updateWidth);
    };
  }, []);

  if (theme === 'none') return null;

  const info = SEASONAL_INFO[theme];
  const snowCount = narrowScreen ? 18 : 36;
  const batCount = narrowScreen ? 2 : 6;
  const emberCount = narrowScreen ? 4 : 10;
  const balloonCount = narrowScreen ? 8 : 18;
  const streamerCount = narrowScreen ? 4 : 9;
  const dropCount = narrowScreen ? 6 : 14;
  const CONFETTI_COLORS = ['#fb7185', '#fbbf24', '#5eead4', '#38bdf8', '#fb923c', '#f9a8d4', '#fde68a', '#c4b5fd'];
  const DROP_COLORS = ['#7dd3fc', '#5eead4', '#bae6fd', '#99f6e4', '#fde68a'];

  return (
    <>
      {/* 1. Efecto Ambiental de Fondo en TODO DocentOS (Adaptativo y optimizado para móviles) */}
      {showParticles && theme === 'christmas' && !reduceMotion && (
        <>
          <div className="nevada-container pointer-events-none fixed inset-0 z-30 overflow-hidden [will-change:transform]" aria-hidden="true">
            {Array.from({ length: snowCount }).map((_, i) => {
              const baseLeft = ((i + 0.5) / snowCount) * 94 + 3;
              const jitter = ((i * 17) % 5) - 2;
              const left = Math.min(97, Math.max(2, baseLeft + jitter));
              const size = 3.5 + (i % 3) * 1.9;
              return (
                <div
                  key={i}
                  className="copo-nieve"
                  style={{
                    left: `${left.toFixed(2)}%`,
                    animationDelay: `${((i * 1.73) % 5.6).toFixed(2)}s`,
                    animationDuration: `${(5.0 + ((i * 1.37) % 4.5)).toFixed(2)}s`,
                    width: `${size}px`,
                    height: `${size}px`,
                    opacity: 0.52 + (i % 4) * 0.12,
                  }}
                />
              );
            })}
          </div>

          {/* Bancos de nieve suaves en los laterales inferiores */}
          <div className="christmas-side-snowbanks" aria-hidden="true">
            <svg className="christmas-side-snowbank" viewBox="0 0 260 90" fill="none">
              <defs>
                <linearGradient id="sideSnowLeftBack" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--christmas-snow-back-start, rgba(224,242,254,0.65))' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--christmas-snow-back-end, rgba(191,219,254,0.4))' }} />
                </linearGradient>
                <linearGradient id="sideSnowLeftFront" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--christmas-snow-front-start, rgba(255,255,255,0.95))' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--christmas-snow-front-end, rgba(219,234,254,0.82))' }} />
                </linearGradient>
              </defs>
              <path
                d="M0 90V28C32 24 54 44 86 48C122 52 142 36 178 52C210 66 232 76 260 90H0Z"
                fill="url(#sideSnowLeftBack)"
                stroke="var(--christmas-snow-stroke, transparent)"
                strokeWidth="1"
              />
              <path
                d="M0 90V52C28 48 58 64 94 68C136 72 162 60 202 74C224 82 242 86 260 90H0Z"
                fill="url(#sideSnowLeftFront)"
                stroke="var(--christmas-snow-stroke, transparent)"
                strokeWidth="1"
              />
            </svg>
            <svg className="christmas-side-snowbank" viewBox="0 0 260 90" fill="none">
              <defs>
                <linearGradient id="sideSnowRightBack" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--christmas-snow-back-start, rgba(224,242,254,0.65))' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--christmas-snow-back-end, rgba(191,219,254,0.4))' }} />
                </linearGradient>
                <linearGradient id="sideSnowRightFront" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--christmas-snow-front-start, rgba(255,255,255,0.95))' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--christmas-snow-front-end, rgba(219,234,254,0.82))' }} />
                </linearGradient>
              </defs>
              <path
                d="M260 90V26C228 22 206 44 172 48C136 52 114 38 78 54C46 68 24 78 0 90H260Z"
                fill="url(#sideSnowRightBack)"
                stroke="var(--christmas-snow-stroke, transparent)"
                strokeWidth="1"
              />
              <path
                d="M260 90V50C232 46 202 64 166 68C124 72 98 60 58 74C36 82 18 86 0 90H260Z"
                fill="url(#sideSnowRightFront)"
                stroke="var(--christmas-snow-stroke, transparent)"
                strokeWidth="1"
              />
            </svg>
          </div>
        </>
      )}

      {/* Escenografía de verano: sol animado con rayos giratorios y sombras de palmeras */}
      {theme === 'verano' && (
        <>
          <div className="verano-scenery" aria-hidden="true">
            <div className="verano-sun">
              <span className="verano-sun__glow" />
              <span className="verano-sun__rays verano-sun__rays--long" />
              <span className="verano-sun__rays verano-sun__rays--short" />
              <span className="verano-sun__core" />
            </div>
            <span className="verano-frond verano-frond--right">
              <PalmFrondShadow />
            </span>
            <span className="verano-frond verano-frond--left">
              <PalmFrondShadow />
            </span>
          </div>
        </>
      )}

      {showParticles && theme === 'verano' && !reduceMotion && (
        <div
          className="verano-ambient-container pointer-events-none fixed inset-0 z-30 overflow-hidden [will-change:transform]"
          aria-hidden="true"
        >
          {/* Globos de agua de carnaval cayendo como la nieve navideña */}
          {Array.from({ length: balloonCount }).map((_, i) => {
            const baseLeft = ((i + 0.5) / balloonCount) * 92 + 4;
            const jitter = ((i * 17) % 9) - 4;
            const left = Math.min(96, Math.max(2, baseLeft + jitter));
            const width = 20 + (i % 5) * 3.8;
            const drift = (i % 2 === 0 ? 1 : -1) * (22 + (i % 5) * 9);
            return (
              <span
                key={`water-balloon-${i}`}
                className="verano-water-balloon"
                style={
                  {
                    left: `${left.toFixed(2)}%`,
                    '--verano-balloon-w': `${width.toFixed(1)}px`,
                    '--verano-balloon-duration': `${(12.5 + ((i * 1.73) % 6)).toFixed(2)}s`,
                    '--verano-balloon-delay': `${((i * 1.31) % 12).toFixed(2)}s`,
                    '--verano-drift': `${drift}px`,
                    '--verano-particle-opacity': `${(0.78 + (i % 3) * 0.07).toFixed(2)}`,
                  } as React.CSSProperties
                }
              >
                <WaterBalloonShape index={i} />
              </span>
            );
          })}

          {/* Serpentinas onduladas que descienden girando */}
          {Array.from({ length: streamerCount }).map((_, i) => {
            const left = 7 + ((i * 37 + 9) % 84);
            const width = 22 + (i % 4) * 5;
            const drift = (i % 2 === 0 ? 1 : -1) * (30 + (i % 4) * 12);
            const spin = (i % 2 === 0 ? 1 : -1) * (200 + (i % 3) * 60);
            return (
              <span
                key={`streamer-${i}`}
                className="verano-streamer"
                style={
                  {
                    left: `${left}%`,
                    width: `${width}px`,
                    color: CONFETTI_COLORS[(i + 2) % CONFETTI_COLORS.length],
                    '--verano-streamer-duration': `${(11 + ((i * 2.1) % 6)).toFixed(2)}s`,
                    '--verano-streamer-delay': `${((i * 2.37) % 12).toFixed(2)}s`,
                    '--verano-drift': `${drift}px`,
                    '--verano-spin': `${spin}deg`,
                    '--verano-particle-opacity': `${(0.62 + (i % 3) * 0.1).toFixed(2)}`,
                  } as React.CSSProperties
                }
              >
                <StreamerShape />
              </span>
            );
          })}

          {/* Gotas de agua salpicando entre los globos */}
          {Array.from({ length: dropCount }).map((_, i) => {
            const baseLeft = ((i + 0.5) / dropCount) * 94 + 3;
            const jitter = ((i * 13) % 11) - 5;
            const left = Math.min(97, Math.max(2, baseLeft + jitter));
            const width = 6 + (i % 4) * 1.6;
            const drift = (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 10);
            return (
              <span
                key={`drop-${i}`}
                className="verano-drop"
                style={
                  {
                    left: `${left.toFixed(2)}%`,
                    '--verano-drop-w': `${width.toFixed(1)}px`,
                    '--verano-drop-color': DROP_COLORS[i % DROP_COLORS.length],
                    '--verano-drop-duration': `${(5.2 + ((i * 1.27) % 3.6)).toFixed(2)}s`,
                    '--verano-drop-delay': `${((i * 0.97) % 7).toFixed(2)}s`,
                    '--verano-drift': `${drift}px`,
                    '--verano-particle-opacity': `${(0.6 + (i % 3) * 0.1).toFixed(2)}`,
                  } as React.CSSProperties
                }
              >
                <WaterDropShape />
              </span>
            );
          })}
        </div>
      )}

      {showParticles && theme === 'halloween' && (
        <div className="halloween-ambient-container pointer-events-none fixed inset-0 z-30 overflow-hidden [will-change:transform]" aria-hidden="true">
          {/* Murciélagos flotantes (solo 2 en móviles) */}
          {Array.from({ length: batCount }).map((_, i) => (
            <div
              key={`bat-${i}`}
              className="absolute pointer-events-none opacity-20 dark:opacity-30 [will-change:transform]"
              style={{
                top: `${14 + (i * 14) % 70}%`,
                left: `${(((i + 0.5) / batCount) * 82 + 6).toFixed(2)}%`,
                transform: `scale(${0.6 + (i % 3) * 0.2}) rotate(${(i % 2 === 0 ? 1 : -1) * 6}deg) translate3d(0, 0, 0)`,
                animationDuration: `${4 + i}s`,
              }}
            >
              <svg width="32" height="18" viewBox="0 0 48 24" fill="#a855f7">
                <path d="M 0 12 C 8 4, 14 6, 20 14 C 22 8, 26 8, 28 14 C 34 6, 40 4, 48 12 C 40 18, 36 24, 24 20 C 12 24, 8 18, 0 12 Z" />
              </svg>
            </div>
          ))}

          {/* Destellos de fuego fatuo optimizados con radial-gradient (cero repaints en GPU) */}
          {Array.from({ length: emberCount }).map((_, i) => (
            <div
              key={`ember-${i}`}
              className="absolute w-3 h-3 rounded-full pointer-events-none [will-change:transform]"
              style={{
                top: `${(i * 19 + 8) % 88}%`,
                left: `${(((i + 0.5) / emberCount) * 90 + 4).toFixed(2)}%`,
                background:
                  i % 2 === 0
                    ? 'radial-gradient(circle, rgba(249,115,22,0.9) 0%, rgba(249,115,22,0.25) 45%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(168,85,247,0.9) 0%, rgba(168,85,247,0.25) 45%, transparent 72%)',
                opacity: 0.35 + (i % 3) * 0.15,
                transform: 'translate3d(0, 0, 0)',
                animation: `float ${4.5 + (i % 3)}s ease-in-out infinite`,
                animationDelay: `${i * 0.5}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* 2. Franja festiva: bastón de caramelo abajo, acebo a los lados, el mensaje al centro */}
      {showBanner && !dismissBanner && (
        <aside
          role="region"
          aria-label={t('avisoDeFestividadActiva', 'Aviso de festividad activa')}
          className="seasonal-banner relative z-40 w-full select-none"
          style={{
            backgroundColor: theme === 'halloween' ? '#2a1608' : theme === 'verano' ? '#3a0d12' : '#12382a',
            color: theme === 'halloween' ? '#fed7aa' : theme === 'verano' ? '#ffe7c2' : '#fef3c7',
          }}
        >
          <div className="mx-auto flex min-h-11 max-w-[1280px] items-center justify-center gap-3 px-12 py-2 text-center text-sm font-medium leading-snug">
            {theme === 'christmas' ? (
              <HollySprig />
            ) : theme === 'verano' ? (
              <TropicalFlower />
            ) : (
              <span aria-hidden className="text-lg">{info.emoji}</span>
            )}
            <span>{info.mensaje}</span>
            {theme === 'christmas' ? (
              <HollySprig mirror />
            ) : theme === 'verano' ? (
              <TropicalFlower mirror />
            ) : (
              <span aria-hidden className="text-lg">{info.emoji}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDismissBanner(true)}
            className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-current opacity-80 transition-opacity hover:opacity-100"
            aria-label={t('ocultarAvisoDeFestividad', 'Ocultar aviso de festividad')}
            title={t('ocultarAvisoDeFestividad', 'Ocultar aviso de festividad')}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
          <div
            aria-hidden
            className="seasonal-banner__stripe h-[3px] w-full"
            style={{
              backgroundImage:
                theme === 'halloween'
                  ? 'repeating-linear-gradient(45deg, #f97316 0 8px, #2a1608 8px 16px)'
                  : theme === 'verano'
                    ? 'repeating-linear-gradient(90deg, #3a0d12 0 14px, #ea580c 14px 26px, #fbbf24 26px 38px, #5eead4 38px 52px)'
                    : 'repeating-linear-gradient(45deg, #dc2626 0 8px, #fef3c7 8px 16px)',
            }}
          />
        </aside>
      )}
    </>
  );
};
