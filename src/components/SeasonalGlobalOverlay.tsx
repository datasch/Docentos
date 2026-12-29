/**
 * Capa Global de Ambientación Festiva de DocentOS (Halloween, Navidad y Verano)
 * Transforma DocentOS en su totalidad durante fechas festivas:
 * - Efectos de partículas (Nieve cósmica para Navidad / Murciélagos y brumas astrales para Halloween / Pétalos y motas doradas para el atardecer de Verano)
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
        <ellipse key={angle} cx="0" cy="-11" rx="5.2" ry="9" fill={angle % 144 === 0 ? '#fbbf24' : '#f97316'} transform={`rotate(${angle})`} />
      ))}
      <circle cx="0" cy="0" r="4.4" fill="#ea580c" />
      <circle cx="0" cy="0" r="1.9" fill="#7c2d12" />
    </g>
  </svg>
);

/** Hoja tropical que cae suavemente en verano. */
const TropicalLeafShape: React.FC = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path
      d="M16 30C16 21 16 11 16 2c4.4 4 8.4 7.2 13 8.2-4 2.2-7.6 5-10.5 8.8 4-.8 8-.6 11.5 0.4-3.8 2-7.4 4.2-10.4 7-0.8 0.9-1.7 2.2-3.6 3.6Z"
      fill="currentColor"
    />
    <path d="M16 30C16 21 16 11 16 2" stroke="rgba(60,12,8,0.3)" strokeWidth="1.1" fill="none" />
  </svg>
);

/** Palmera en silueta para el atardecer limeño. El color lo define el CSS del tema. */
const PalmTreeSilhouette: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 240 340" fill="none" aria-hidden="true">
    <path
      d="M130 340C132 286 122 232 108 180C99 148 92 126 88 106L100 103C106 124 114 146 124 176C142 228 156 284 162 340Z"
      fill="currentColor"
    />
    <g fill="currentColor">
      <path d="M92 110C62 78 30 68 0 80C32 76 64 86 88 116Z" />
      <path d="M92 112C58 104 26 118 0 146C32 128 64 122 90 122Z" />
      <path d="M92 112C56 132 34 160 24 198C46 168 70 148 94 130Z" />
      <path d="M94 108C72 70 76 34 104 4C92 36 94 72 102 104Z" />
      <path d="M96 108C116 68 150 42 192 34C158 52 132 82 106 112Z" />
      <path d="M98 110C134 88 174 86 214 102C176 96 138 102 106 120Z" />
      <path d="M98 114C136 108 174 122 202 150C172 132 136 126 102 128Z" />
      <path d="M96 120C128 134 150 158 162 194C142 162 118 144 92 134Z" />
    </g>
    <circle cx="93" cy="118" r="6" fill="currentColor" />
    <circle cx="104" cy="121" r="5" fill="currentColor" />
    <circle cx="96" cy="128" r="4.5" fill="currentColor" />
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

const WATER_BALLOON_PALETTES = [
  { light: '#cffafe', mid: '#38bdf8', deep: '#0369a1' },
  { light: '#ccfbf1', mid: '#2dd4bf', deep: '#0f766e' },
  { light: '#ffe4e6', mid: '#fb7185', deep: '#9f1239' },
];

/** Globo de agua translúcido y pequeño para la capa ambiental de verano. */
const WaterBalloonShape: React.FC<{ index: number }> = ({ index }) => {
  const palette = WATER_BALLOON_PALETTES[index % WATER_BALLOON_PALETTES.length];
  const gradientId = `veranoBalloonWater${index}`;
  return (
    <svg viewBox="0 0 44 60" aria-hidden="true">
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="28%" r="78%">
          <stop offset="0%" stopColor={palette.light} stopOpacity="0.95" />
          <stop offset="46%" stopColor={palette.mid} stopOpacity="0.82" />
          <stop offset="100%" stopColor={palette.deep} stopOpacity="0.78" />
        </radialGradient>
      </defs>
      <path
        d="M22 4C34 4 42 16 42 30C42 43 33 51 22 51C11 51 2 43 2 30C2 16 10 4 22 4Z"
        fill={`url(#${gradientId})`}
      />
      <path d="M19 50L16 58L22 55L28 58L25 50Z" fill={palette.deep} />
      <ellipse cx="14" cy="20" rx="4.4" ry="8" transform="rotate(24 14 20)" fill="#ffffff" fillOpacity="0.55" />
      <circle cx="30" cy="16" r="2.2" fill="#ffffff" fillOpacity="0.38" />
      <path d="M10 40C13 45 18 48 24 48" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
};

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
  const leafCount = narrowScreen ? 3 : 5;
  const moteCount = narrowScreen ? 4 : 7;
  const balloonCount = narrowScreen ? 2 : 5;
  const confettiCount = narrowScreen ? 4 : 8;
  const LEAF_COLORS = ['#f59e0b', '#fb923c', '#dc2626', '#fbbf24', '#ea580c'];
  const CONFETTI_COLORS = ['#fbbf24', '#fb7185', '#38bdf8', '#f97316', '#2dd4bf'];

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

      {/* Escenografía de verano: atardecer limeño, sombras de palmeras y arena fija al pie */}
      {theme === 'verano' && (
        <>
          <div className="verano-scenery" aria-hidden="true">
            <div className="verano-sun" />
            <PalmTreeSilhouette className="verano-palm verano-palm--left" />
            <PalmTreeSilhouette className="verano-palm verano-palm--right" />
            <span className="verano-frond verano-frond--right">
              <PalmFrondShadow />
            </span>
            <span className="verano-frond verano-frond--left">
              <PalmFrondShadow />
            </span>
          </div>

          {/* Bancos de arena fijos, como la nieve navideña: solo borde inferior, sin tapar contenido */}
          <div className="verano-sandbanks" aria-hidden="true">
            <svg viewBox="0 0 1440 110" preserveAspectRatio="none">
              <defs>
                <path
                  id="veranoSandBankBack"
                  d="M0,110 L0,48 C100,36 210,58 360,70 C540,84 700,78 860,80 C1030,82 1190,74 1320,58 C1380,51 1420,44 1440,40 L1440,110 Z"
                />
                <path
                  id="veranoSandBankMid"
                  d="M0,110 L0,76 C130,68 260,82 430,90 C610,98 760,94 930,94 C1100,94 1250,86 1370,74 C1400,71 1424,68 1440,66 L1440,110 Z"
                />
                <path
                  id="veranoSandBankFront"
                  d="M0,110 L0,96 C180,90 340,100 540,102 C740,104 900,102 1080,100 C1250,98 1360,94 1440,92 L1440,110 Z"
                />
                <pattern id="veranoSandBankGrain" width="18" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="3" r="0.8" fill="var(--verano-sand-grain)" />
                  <circle cx="11" cy="9" r="0.65" fill="var(--verano-sand-grain)" />
                  <circle cx="15" cy="2" r="0.55" fill="var(--verano-sand-grain)" />
                </pattern>
              </defs>
              <use href="#veranoSandBankBack" fill="var(--verano-sand-back)" />
              <use href="#veranoSandBankMid" fill="var(--verano-sand-mid)" />
              <use href="#veranoSandBankFront" fill="var(--verano-sand-front)" />
              <use href="#veranoSandBankBack" fill="url(#veranoSandBankGrain)" opacity="0.5" />
              <use href="#veranoSandBankMid" fill="url(#veranoSandBankGrain)" opacity="0.5" />
              <use href="#veranoSandBankFront" fill="url(#veranoSandBankGrain)" opacity="0.55" />
              <use href="#veranoSandBankFront" fill="none" stroke="var(--verano-sand-light)" strokeOpacity="0.38" strokeWidth="1" />
            </svg>
          </div>
        </>
      )}

      {showParticles && theme === 'verano' && !reduceMotion && (
        <div
          className="verano-ambient-container pointer-events-none fixed inset-0 z-30 overflow-hidden [will-change:transform]"
          aria-hidden="true"
        >
          {/* Confeti sobrio de carnaval: cintas finas en tonos de marca, baja opacidad */}
          {Array.from({ length: confettiCount }).map((_, i) => {
            const baseLeft = ((i + 0.5) / confettiCount) * 92 + 4;
            const jitter = ((i * 11) % 5) - 2;
            const left = Math.min(96, Math.max(2, baseLeft + jitter));
            const width = 4 + (i % 3) * 1.4;
            const height = width * (2.2 + (i % 2) * 0.8);
            return (
              <span
                key={`confetti-${i}`}
                className="verano-confetti"
                style={
                  {
                    left: `${left.toFixed(2)}%`,
                    '--verano-confetti-color': CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                    '--verano-confetti-w': `${width}px`,
                    '--verano-confetti-h': `${height.toFixed(1)}px`,
                    '--verano-confetti-duration': `${(15 + ((i * 2.3) % 7)).toFixed(2)}s`,
                    '--verano-confetti-delay': `${((i * 1.9) % 14).toFixed(2)}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}

          {/* Hojas de palmera cayendo suavemente */}
          {Array.from({ length: leafCount }).map((_, i) => {
            const baseLeft = ((i + 0.5) / leafCount) * 92 + 4;
            const jitter = ((i * 13) % 7) - 3;
            const left = Math.min(96, Math.max(2, baseLeft + jitter));
            const size = 16 + (i % 4) * 7;
            return (
              <span
                key={`leaf-${i}`}
                className="verano-leaf"
                style={
                  {
                    left: `${left.toFixed(2)}%`,
                    '--verano-leaf-size': `${size}px`,
                    '--verano-leaf-color': LEAF_COLORS[i % LEAF_COLORS.length],
                    '--verano-leaf-duration': `${(13 + ((i * 1.9) % 8)).toFixed(2)}s`,
                    '--verano-leaf-delay': `${((i * 1.47) % 10).toFixed(2)}s`,
                  } as React.CSSProperties
                }
              >
                <TropicalLeafShape />
              </span>
            );
          })}

          {/* Motas de luz doradas flotando */}
          {Array.from({ length: moteCount }).map((_, i) => {
            const size = 4 + (i % 4) * 2.5;
            return (
              <span
                key={`mote-${i}`}
                className="verano-mote"
                style={
                  {
                    top: `${(i * 17 + 7) % 88}%`,
                    left: `${(((i + 0.5) / moteCount) * 90 + 4).toFixed(2)}%`,
                    width: `${size}px`,
                    height: `${size}px`,
                    '--verano-mote-duration': `${(5 + (i % 4) * 1.4).toFixed(2)}s`,
                    '--verano-mote-delay': `${((i * 0.63) % 5).toFixed(2)}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}

          {/* Globos de agua: detalles de carnaval limeño, translúcidos y en los laterales */}
          {Array.from({ length: balloonCount }).map((_, i) => {
            const left = i % 2 === 0 ? 3 + ((i * 5) % 9) : 88 - ((i * 4) % 9);
            const top = 16 + ((i * 23) % 58);
            const size = [22, 27, 24, 31, 25][i % 5];
            return (
              <span
                key={`balloon-${i}`}
                className="verano-balloon"
                style={
                  {
                    left: `${left.toFixed(2)}%`,
                    top: `${top}%`,
                    '--verano-balloon-size': `${size}px`,
                    '--verano-balloon-duration': `${(8.5 + (i % 3) * 1.7).toFixed(2)}s`,
                    '--verano-balloon-delay': `${((i * 0.85) % 6).toFixed(2)}s`,
                  } as React.CSSProperties
                }
              >
                <WaterBalloonShape index={i} />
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
                    ? 'repeating-linear-gradient(90deg, #7f1d1d 0 14px, #c2410c 14px 26px, #f59e0b 26px 38px, #fbbf24 38px 52px)'
                    : 'repeating-linear-gradient(45deg, #dc2626 0 8px, #fef3c7 8px 16px)',
            }}
          />
        </aside>
      )}
    </>
  );
};
