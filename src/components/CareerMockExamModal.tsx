import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, RefreshCw, Target, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface MockQuestion {
  id: string;
  moduleId: string;
  moduleTitle: string;
  topic?: string;
  text: string;
  options: string[];
}

interface MockHistoryItem {
  id: string;
  createdAt: string;
  scorePercentage: number;
  projectedScore2000: number;
  readinessLevel: string;
  totalQuestions: number;
  correctCount: number;
  elapsedSeconds: number;
}

interface MockResult {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scorePercentage: number;
  projectedScore2000: number;
  readinessLevel: string;
  elapsedSeconds: number;
  moduleBreakdown: Array<{ moduleId: string; moduleTitle: string; totalQuestions: number; correctCount: number; scorePercentage: number }>;
  weakModules: Array<{ moduleId: string; moduleTitle: string; totalQuestions: number; correctCount: number; scorePercentage: number }>;
}

interface CareerMockExamModalProps {
  open: boolean;
  careerId: string;
  careerTitle: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

function readinessLabel(level: string): { text: string; tone: string } {
  switch (level) {
    case 'LISTO_PARA_INGRESO':
      return { text: 'Listo para ingreso', tone: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15' };
    case 'EN_ZONA_COMPETITIVA':
      return { text: 'En zona competitiva', tone: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/15' };
    case 'REQUIERE_REFUERZO':
      return { text: 'Requiere refuerzo', tone: 'text-amber-300 border-amber-500/40 bg-amber-500/15' };
    default:
      return { text: 'Base inicial', tone: 'text-rose-300 border-rose-500/40 bg-rose-500/15' };
  }
}

export const CareerMockExamModal: React.FC<CareerMockExamModalProps> = ({
  open,
  careerId,
  careerTitle,
  onClose,
  onSubmitted,
}) => {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<'loading' | 'intro' | 'running' | 'submitting' | 'result' | 'error'>('loading');
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [totalPoolSize, setTotalPoolSize] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [history, setHistory] = useState<MockHistoryItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answersRef = useRef<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState<MockResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const submittedRef = useRef(false);
  const startedAtRef = useRef<number>(0);

  const loadMock = async () => {
    setPhase('loading');
    setErrorMsg(null);
    setResult(null);
    setAnswers({});
    answersRef.current = {};
    setCurrentIndex(0);
    submittedRef.current = false;
    try {
      const data = await api.getCareerMockExam(careerId, 30);
      setQuestions(data.questions || []);
      setDurationMinutes(data.durationMinutes || 30);
      setTotalPoolSize(data.totalPoolSize || 0);
      setHistory(data.history || []);
      setTimeLeft((data.durationMinutes || 30) * 60);
      setPhase('intro');
    } catch (err: any) {
      setErrorMsg(err?.message || t('careers.mockLoadError', 'No se pudo cargar el simulacro integral.'));
      setPhase('error');
    }
  };

  useEffect(() => {
    if (open && careerId) {
      void loadMock();
    }
  }, [open, careerId]);

  const handleSubmit = async () => {
    if (submittedRef.current || questions.length === 0) return;
    submittedRef.current = true;
    setPhase('submitting');
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    try {
      const data = await api.submitCareerMockExam(careerId, {
        questionIds: questions.map((q) => q.id),
        answers: answersRef.current,
        elapsedSeconds,
      });
      setResult(data.result);
      setHistory(data.history || []);
      setPhase('result');
      onSubmitted?.();
    } catch (err: any) {
      submittedRef.current = false;
      setErrorMsg(err?.message || t('careers.mockSubmitError', 'No se pudo calificar el simulacro.'));
      setPhase('error');
    }
  };

  useEffect(() => {
    if (!open || phase !== 'running') return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [open, phase, questions.length]);

  if (!open) return null;

  const startMock = () => {
    setAnswers({});
    answersRef.current = {};
    setCurrentIndex(0);
    setTimeLeft(durationMinutes * 60);
    startedAtRef.current = Date.now();
    submittedRef.current = false;
    setPhase('running');
  };

  const selectOption = (qId: string, optIdx: number) => {
    const next = { ...answersRef.current, [qId]: optIdx };
    answersRef.current = next;
    setAnswers(next);
  };

  const activeQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('careers.mockDialogTitle', 'Simulacro Integral Cronometrado')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-900/90 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-white">
              {t('careers.mockTitle', 'Simulacro Integral Cronometrado')}
            </h2>
            <p className="truncate text-xs text-slate-400">{careerTitle}</p>
          </div>
          <div className="flex items-center gap-2.5">
            {phase === 'running' && (
              <span
                role="timer"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 font-mono text-xs font-semibold tabular-nums ${
                  timeLeft < 180
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formattedClock}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('cerrar', 'Cerrar')}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {phase === 'loading' && (
            <p className="py-12 text-center text-sm text-slate-400">
              {t('careers.mockLoading', 'Preparando tu simulacro rotativo con preguntas de todas las fases…')}
            </p>
          )}

          {phase === 'error' && (
            <div className="space-y-4 py-8 text-center">
              <p className="text-sm text-rose-300">{errorMsg}</p>
              <button
                type="button"
                onClick={loadMock}
                className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t('reintentar', 'Reintentar')}
              </button>
            </div>
          )}

          {phase === 'intro' && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-center">
                  <p className="text-xl font-bold text-cyan-300 tabular-nums">{questions.length}</p>
                  <p className="text-[11px] text-slate-400">{t('careers.mockQuestions', 'Preguntas')}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-center">
                  <p className="text-xl font-bold text-white tabular-nums">{durationMinutes} min</p>
                  <p className="text-[11px] text-slate-400">{t('careers.mockTime', 'Tiempo límite')}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-center">
                  <p className="text-xl font-bold text-emerald-300 tabular-nums">{totalPoolSize}</p>
                  <p className="text-[11px] text-slate-400">{t('careers.mockPool', 'Banco total')}</p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-300">
                {t(
                  'careers.mockIntroDesc',
                  'Este simulacro mezcla preguntas de todas las fases de tu ruta bajo cronómetro real y calcula tu puntaje proyectado sobre 2000 puntos para medir qué tan cerca estás de asegurar tu ingreso.',
                )}
              </p>

              {history.length > 0 && (
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t('careers.mockHistory', 'Historial de simulacros')}
                  </h3>
                  <div className="space-y-1.5">
                    {history.slice(0, 5).map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString()} · {item.correctCount}/{item.totalQuestions}
                        </span>
                        <span className="font-semibold text-cyan-300 tabular-nums">
                          {item.projectedScore2000} / 2000 ({item.scorePercentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  {t('cancelar', 'Cancelar')}
                </button>
                <button
                  type="button"
                  disabled={questions.length === 0}
                  onClick={startMock}
                  className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
                >
                  <Target className="h-4 w-4" />
                  {t('careers.mockStart', 'Iniciar simulacro')}
                </button>
              </div>
            </div>
          )}

          {phase === 'running' && activeQuestion && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {t('careers.mockQuestionOf', 'Pregunta {{cur}} de {{tot}}', {
                    cur: currentIndex + 1,
                    tot: questions.length,
                  })}
                </span>
                <span>
                  {t('careers.mockAnswered', 'Respondidas: {{done}}/{{tot}}', {
                    done: answeredCount,
                    tot: questions.length,
                  })}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>

              <div className="space-y-1">
                <span className="inline-flex rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
                  {activeQuestion.moduleTitle}
                </span>
                {activeQuestion.topic && (
                  <p className="text-[11px] text-slate-400">{activeQuestion.topic}</p>
                )}
                <h3 className="pt-1 text-base font-semibold leading-snug text-white">{activeQuestion.text}</h3>
              </div>

              <div className="space-y-2">
                {activeQuestion.options.map((opt, idx) => {
                  const selected = answers[activeQuestion.id] === idx;
                  return (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => selectOption(activeQuestion.id, idx)}
                      className={`cursor-pointer flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        selected
                          ? 'border-cyan-400 bg-cyan-500/20 font-semibold text-cyan-100'
                          : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-cyan-400/50'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-300" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q.id] !== undefined;
                  return (
                    <button
                      type="button"
                      key={q.id}
                      onClick={() => setCurrentIndex(idx)}
                      className={`cursor-pointer h-7 w-7 rounded-md border text-[11px] font-semibold tabular-nums ${
                        idx === currentIndex
                          ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                          : isAnswered
                            ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-200'
                            : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {t('anterior', 'Anterior')}
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex >= questions.length - 1}
                    onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {t('siguiente', 'Siguiente')}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Award className="h-4 w-4" />
                  {t('careers.mockFinish', 'Entregar simulacro')}
                </button>
              </div>
            </div>
          )}

          {phase === 'submitting' && (
            <p className="py-12 text-center text-sm text-cyan-200">
              {t('careers.mockGrading', 'Calificando tu simulacro y calculando puntaje proyectado…')}
            </p>
          )}

          {phase === 'result' && result && (
            <div className="space-y-5">
              {(() => {
                const badge = readinessLabel(result.readinessLevel);
                return (
                  <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-5 text-center space-y-2">
                    <span className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${badge.tone}`}>
                      {badge.text}
                    </span>
                    <p className="text-4xl font-bold text-white tabular-nums">
                      {result.projectedScore2000} <span className="text-lg font-medium text-cyan-200">/ 2000</span>
                    </p>
                    <p className="text-xs text-slate-300">
                      {result.scorePercentage}% de aciertos ({result.correctCount} correctas · {result.incorrectCount} erradas · {result.unansweredCount} sin responder)
                    </p>
                  </div>
                );
              })()}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {t('careers.mockBreakdown', 'Rendimiento por fase / módulo')}
                </h3>
                <div className="space-y-2">
                  {result.moduleBreakdown.map((m) => (
                    <div key={m.moduleId} className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-white">{m.moduleTitle}</span>
                        <span className="shrink-0 font-semibold text-cyan-300 tabular-nums">
                          {m.correctCount}/{m.totalQuestions} ({m.scorePercentage}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${
                            m.scorePercentage >= 80
                              ? 'bg-emerald-400'
                              : m.scorePercentage >= 60
                                ? 'bg-amber-400'
                                : 'bg-rose-400'
                          }`}
                          style={{ width: `${Math.max(4, m.scorePercentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={loadMock}
                  className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t('careers.mockNewAttempt', 'Nuevo simulacro rotado')}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {t('cerrar', 'Cerrar')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
