import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  GraduationCap,
  Loader2,
  Rocket,
  Sparkles,
  Star,
  Target,
  User,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  COURSE_NPS_LIMITS,
  isCourseNpsStageRequired,
  starsToNpsScore,
  type CourseNpsStage,
} from '../lib/courseNps';
import { api } from '../lib/api';

interface CourseNpsSurveyCardProps {
  courseId: string;
  stage: CourseNpsStage | null;
  onCompleted: (resolvedStages: CourseNpsStage[]) => void;
  onDismissed: (resolvedStages: CourseNpsStage[]) => void;
}

const DISPLAY_FONT = { fontFamily: 'var(--academy-font-display, inherit)' } as const;

export const CourseNpsSurveyCard: React.FC<CourseNpsSurveyCardProps> = ({
  courseId,
  stage,
  onCompleted,
  onDismissed,
}) => {
  const { t } = useTranslation();
  const [stars, setStars] = useState<number | null>(null);
  const [hoverStars, setHoverStars] = useState<number | null>(null);
  const [profileRole, setProfileRole] = useState<string>('');
  const [learningGoal, setLearningGoal] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thankYou, setThankYou] = useState(false);

  const isRequired = stage ? isCourseNpsStageRequired(stage) : false;
  const isStartSurvey = stage === 'START';
  const busy = submitting || dismissing;

  useEffect(() => {
    setStars(null);
    setHoverStars(null);
    setProfileRole('');
    setLearningGoal('');
    setSelectedTags([]);
    setComment('');
    setSubmitting(false);
    setDismissing(false);
    setError(null);
    setThankYou(false);
  }, [stage, courseId]);

  // Atajos 1-5 para elegir estrellas o nivel rapidamente mientras no se escribe texto
  useEffect(() => {
    if (!stage || thankYou || busy) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      if (/^[1-5]$/.test(event.key)) {
        event.preventDefault();
        setStars(Number(event.key));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, thankYou, busy]);

  if (!stage) return null;

  const startLevels = [
    { label: t('courseNps.starStart1', 'Principiante'), hint: t('courseNps.levelHint1', 'Primeros pasos') },
    { label: t('courseNps.starStart2', 'Básico'), hint: t('courseNps.levelHint2', 'Nociones previas') },
    { label: t('courseNps.starStart3', 'Intermedio'), hint: t('courseNps.levelHint3', 'Ya practico') },
    { label: t('courseNps.starStart4', 'Avanzado'), hint: t('courseNps.levelHint4', 'Experiencia sólida') },
    { label: t('courseNps.starStart5', 'Experto'), hint: t('courseNps.levelHint5', 'Nivel profesional') },
  ];

  const startProfiles = [
    { label: t('courseNps.profileStudent', 'Estudiante'), Icon: GraduationCap },
    { label: t('courseNps.profilePro', 'Profesional'), Icon: Briefcase },
    { label: t('courseNps.profileFounder', 'Emprendedor'), Icon: Rocket },
    { label: t('courseNps.profileOther', 'Otro'), Icon: User },
  ];

  const startGoals = [
    { label: t('courseNps.goalLearn', 'Aprender desde cero'), Icon: Compass },
    { label: t('courseNps.goalWork', 'Aplicar en mi trabajo'), Icon: Briefcase },
    { label: t('courseNps.goalProject', 'Crear un proyecto'), Icon: Target },
    { label: t('courseNps.goalCert', 'Certificarme'), Icon: Award },
  ];

  const qualityLabels = [
    { label: t('courseNps.starQuality1', 'Muy bajo'), tone: 'text-rose-300 border-rose-400/35 bg-rose-500/15' },
    { label: t('courseNps.starQuality2', 'Mejorable'), tone: 'text-orange-300 border-orange-400/35 bg-orange-500/15' },
    { label: t('courseNps.starQuality3', 'Bueno'), tone: 'text-amber-200 border-amber-400/35 bg-amber-500/15' },
    { label: t('courseNps.starQuality4', 'Muy bueno'), tone: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15' },
    { label: t('courseNps.starQuality5', 'Excelente'), tone: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/15' },
  ];

  const positiveTags = [
    t('courseNps.tagClear', 'Explicación clara'),
    t('courseNps.tagExamples', 'Buenos ejemplos'),
    t('courseNps.tagPace', 'Ritmo ideal'),
    t('courseNps.tagPractical', 'Muy práctico'),
  ];

  const improvementTags = [
    t('courseNps.tagTooFast', 'Muy rápido'),
    t('courseNps.tagMoreExamples', 'Faltan ejemplos'),
    t('courseNps.tagAudioVideo', 'Audio / video'),
    t('courseNps.tagDepth', 'Falta profundidad'),
  ];

  const stageCopy: Record<
    CourseNpsStage,
    {
      badge: string;
      title: string;
      question: string;
      scaleAria: string;
      placeholder: string;
      submitLabel: string;
      thankYouTitle: string;
      thankYouDesc: string;
    }
  > = {
    START: {
      badge: t('courseNps.stageStartBadge', 'Encuesta inicial'),
      title: t('courseNps.stageStartSurveyTitle', 'Cuéntanos sobre ti'),
      question: t(
        'courseNps.stageStartSurveySubtitle',
        'Personaliza tu experiencia compartiendo tu nivel, perfil y objetivo en este curso.',
      ),
      scaleAria: t('courseNps.stageStartLevelAria', 'Nivel actual'),
      placeholder: t(
        'courseNps.stageStartNotePlaceholder',
        '¿Algo más que debamos saber sobre tu experiencia o expectativas? (opcional)',
      ),
      submitLabel: t('courseNps.stageStartSubmit', 'Enviar encuesta'),
      thankYouTitle: t('courseNps.stageStartThankYouTitle', '¡Gracias por compartir tus datos!'),
      thankYouDesc: t(
        'courseNps.stageStartThankYouDesc',
        'Tu respuesta nos ayuda a conocer mejor tu punto de partida.',
      ),
    },
    MID: {
      badge: t('courseNps.stageMidBadge', 'Mitad del curso · 50%'),
      title: t('courseNps.stageMidTitle', '¿Cómo va tu experiencia hasta aquí?'),
      question: t(
        'courseNps.stageMidStarsQuestion',
        'Califica con estrellas la calidad de este curso hasta ahora.',
      ),
      scaleAria: t('courseNps.scaleStarsAria', 'Calificación del curso de 1 a 5 estrellas'),
      placeholder: t(
        'courseNps.stageMidPlaceholder',
        '¿Qué es lo más valioso hasta ahora o qué mejorarías de las clases? (opcional)',
      ),
      submitLabel: t('courseNps.submit', 'Enviar calificación'),
      thankYouTitle: t('courseNps.thankYouTitle', '¡Gracias por ayudarnos a mejorar este curso!'),
      thankYouDesc: t('courseNps.thankYouDesc', 'Tu calificación se registró para medir la calidad del contenido.'),
    },
    END: {
      badge: t('courseNps.stageEndBadge', 'Curso completado · 100%'),
      title: t('courseNps.stageEndTitle', '¡Felicitaciones por completar el curso!'),
      question: t(
        'courseNps.stageEndStarsQuestion',
        'Califica con estrellas qué tanto recomendarías este curso.',
      ),
      scaleAria: t('courseNps.scaleStarsAria', 'Calificación del curso de 1 a 5 estrellas'),
      placeholder: t(
        'courseNps.stageEndPlaceholder',
        'Cuéntanos qué te dejó el curso o qué ajustarías para futuros estudiantes (opcional)',
      ),
      submitLabel: t('courseNps.submit', 'Enviar calificación'),
      thankYouTitle: t('courseNps.thankYouTitle', '¡Gracias por ayudarnos a mejorar este curso!'),
      thankYouDesc: t('courseNps.thankYouDesc', 'Tu calificación se registró para medir la calidad del contenido.'),
    },
  };

  const copy = stageCopy[stage];
  const activeStars = hoverStars ?? stars ?? 0;
  const activeQuality = activeStars > 0 ? qualityLabels[activeStars - 1] : null;
  const quickTags = stars !== null ? (stars >= 4 ? positiveTags : improvementTags) : [];
  const startCompletedFields = [stars !== null, Boolean(profileRole), Boolean(learningGoal)].filter(Boolean).length;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  };

  const buildStartComment = (): string | undefined => {
    const parts: string[] = [];
    if (stars !== null) parts.push(`Nivel: ${startLevels[stars - 1].label}`);
    if (profileRole) parts.push(`Perfil: ${profileRole}`);
    if (learningGoal) parts.push(`Objetivo: ${learningGoal}`);
    const note = comment.trim();
    const header = parts.join(' · ');
    const combined = header && note ? `${header} — ${note}` : header || note;
    return combined ? combined.slice(0, COURSE_NPS_LIMITS.commentMax) : undefined;
  };

  const buildQualityComment = (): string | undefined => {
    const tagsPart = selectedTags.length > 0 ? `[${selectedTags.join(', ')}]` : '';
    const note = comment.trim();
    const combined = tagsPart && note ? `${tagsPart} ${note}` : tagsPart || note;
    return combined ? combined.slice(0, COURSE_NPS_LIMITS.commentMax) : undefined;
  };

  const handleDismiss = async () => {
    if (isRequired || busy || thankYou) return;
    setDismissing(true);
    setError(null);
    try {
      const res = await api.submitCourseNps(courseId, {
        stage,
        dismissed: true,
      });
      onDismissed(res.resolvedStages);
    } catch (dismissError) {
      setError(
        dismissError instanceof Error
          ? dismissError.message
          : t('courseNps.submitError', 'No pudimos guardar tu respuesta. Inténtalo de nuevo.'),
      );
    } finally {
      setDismissing(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (stars === null || busy) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitCourseNps(courseId, {
        stage,
        npsScore: starsToNpsScore(stars),
        comment: isStartSurvey ? buildStartComment() : buildQualityComment(),
        dismissed: false,
      });
      setThankYou(true);
      setTimeout(() => {
        onCompleted(res.resolvedStages);
      }, 900);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : t('courseNps.submitError', 'No pudimos guardar tu respuesta. Inténtalo de nuevo.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="region"
      aria-labelledby="course-nps-player-title"
      onClick={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/84 px-4 py-5 backdrop-blur-md sm:px-8 animate-fade-in"
    >
      {!isRequired && !thankYou && (
        <button
          type="button"
          onClick={() => void handleDismiss()}
          disabled={busy}
          aria-label={t('courseNps.dismissAria', 'Omitir encuesta')}
          className="absolute top-3.5 right-3.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/10 text-white/75 transition-all hover:scale-105 hover:bg-white/20 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {thankYou ? (
        <div className="flex max-w-sm flex-col items-center gap-2.5 text-center text-white animate-modal-card">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/40">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="text-lg font-bold">{copy.thankYouTitle}</p>
          <p className="text-sm text-white/70">{copy.thankYouDesc}</p>
        </div>
      ) : isStartSurvey ? (
        <form onSubmit={handleSubmit} className="w-full max-w-2xl space-y-5 text-left text-white">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-cyan">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.badge} · {t('courseNps.optionalBadge', 'Opcional')}
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white/80">
                {startCompletedFields}/3
              </span>
            </div>
            <h3
              id="course-nps-player-title"
              style={DISPLAY_FONT}
              className="text-xl font-bold leading-snug text-white sm:text-2xl"
            >
              {copy.title}
            </h3>
            <p className="text-sm text-white/75">{copy.question}</p>

            {/* Barra de progreso interactiva de la encuesta */}
            <div className="mx-auto mt-2 h-1 w-48 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-brand-cyan transition-all duration-300"
                style={{ width: `${Math.round((startCompletedFields / 3) * 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-white/75">
                {t('courseNps.startLevelLabel', '1. Tu nivel actual *')}
              </span>
              {stars !== null && (
                <span className="text-xs font-medium text-brand-cyan animate-fade-in">
                  {startLevels[stars - 1].hint}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={copy.scaleAria}>
              {startLevels.map((item, idx) => {
                const value = idx + 1;
                const selected = stars === value;
                return (
                  <button
                    key={item.label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setStars(value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all active:scale-95 ${
                      selected
                        ? 'border-brand-cyan bg-brand-cyan/25 text-white shadow-[0_0_16px_rgba(6,182,212,0.25)]'
                        : 'border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-white/75">
                {t('courseNps.startProfileLabel', '2. Tu perfil')}
              </span>
              <div className="flex flex-wrap gap-2">
                {startProfiles.map(({ label, Icon }) => {
                  const selected = profileRole === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setProfileRole(selected ? '' : label)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all active:scale-95 ${
                        selected
                          ? 'border-brand-cyan bg-brand-cyan/25 text-white shadow-[0_0_14px_rgba(6,182,212,0.2)]'
                          : 'border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${selected ? 'text-brand-cyan' : 'text-white/55'}`} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-white/75">
                {t('courseNps.startGoalLabel', '3. Tu objetivo')}
              </span>
              <div className="flex flex-wrap gap-2">
                {startGoals.map(({ label, Icon }) => {
                  const selected = learningGoal === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setLearningGoal(selected ? '' : label)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all active:scale-95 ${
                        selected
                          ? 'border-brand-cyan bg-brand-cyan/25 text-white shadow-[0_0_14px_rgba(6,182,212,0.2)]'
                          : 'border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${selected ? 'text-brand-cyan' : 'text-white/55'}`} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <input
            type="text"
            maxLength={300}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={copy.placeholder}
            aria-label={copy.placeholder}
            className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/45 focus:border-brand-cyan focus:bg-white/12"
          />

          {error && (
            <div role="alert" className="flex items-center justify-center gap-2 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void handleDismiss()}
              disabled={busy}
              className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-5 py-2 text-sm font-semibold text-white/75 transition-all hover:bg-white/10 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dismissing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {t('courseNps.skip', 'Omitir')}
            </button>
            <button
              type="submit"
              disabled={stars === null || busy}
              className="btn-brand-primary flex min-h-10 cursor-pointer items-center justify-center gap-1.5 px-6 py-2 text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {copy.submitLabel}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-5 text-center text-white">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-cyan">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.badge}
              {!isRequired ? ` · ${t('courseNps.optionalBadge', 'Opcional')}` : ''}
            </p>
            <h3
              id="course-nps-player-title"
              style={DISPLAY_FONT}
              className="text-xl font-bold leading-snug text-white sm:text-2xl"
            >
              {copy.title}
            </h3>
            <p className="text-sm text-white/75">{copy.question}</p>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <div
              className="inline-flex items-center gap-2"
              role="radiogroup"
              aria-label={copy.scaleAria}
              onMouseLeave={() => setHoverStars(null)}
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const filled = value <= activeStars;
                const selected = stars === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={t('courseNps.starOptionAria', '{{count}} de 5 estrellas: {{label}}', {
                      count: value,
                      label: qualityLabels[value - 1].label,
                    })}
                    onMouseEnter={() => setHoverStars(value)}
                    onClick={() => {
                      setStars(value);
                      setSelectedTags([]);
                    }}
                    className={`grid h-13 w-13 cursor-pointer place-items-center rounded-full transition-all duration-150 hover:scale-115 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      selected ? 'bg-amber-400/15 ring-1 ring-amber-400/40' : ''
                    }`}
                  >
                    <Star
                      className={`h-8 w-8 transition-all duration-150 ${
                        filled
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                          : 'text-white/35 hover:text-white/65'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="min-h-7 flex items-center justify-center">
              {activeQuality ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold transition-all animate-fade-in ${activeQuality.tone}`}
                >
                  {activeStars}/5 · {activeQuality.label}
                </span>
              ) : (
                <span className="text-xs text-white/45">
                  {t('courseNps.tapStarHint', 'Toca una estrella o presiona 1–5')}
                </span>
              )}
            </div>
          </div>

          {quickTags.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 animate-fade-in">
              {quickTags.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                      active
                        ? 'border-brand-cyan bg-brand-cyan/25 text-white'
                        : 'border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:bg-white/10'
                    }`}
                  >
                    {active && <Check className="h-3 w-3 text-brand-cyan" aria-hidden="true" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <textarea
              rows={2}
              maxLength={COURSE_NPS_LIMITS.commentMax}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={copy.placeholder}
              aria-label={copy.placeholder}
              className="w-full resize-none rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/45 focus:border-brand-cyan focus:bg-white/12"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-center justify-center gap-2 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-1">
            {!isRequired && (
              <button
                type="button"
                onClick={() => void handleDismiss()}
                disabled={busy}
                className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-5 py-2 text-sm font-semibold text-white/75 transition-all hover:bg-white/10 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dismissing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {t('courseNps.skip', 'Omitir')}
              </button>
            )}
            <button
              type="submit"
              disabled={stars === null || busy}
              className="btn-brand-primary flex min-h-10 cursor-pointer items-center justify-center gap-1.5 px-6 py-2 text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {copy.submitLabel}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
