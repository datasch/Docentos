import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, Star, HelpCircle, BookOpen, Bookmark, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import type { TutorChatTurn, TutorFeedbackRecord, TutorMode } from '../../lib/tutorExperiment';

interface TutorPanelProps {
  videoId?: string;
  videoTitle?: string;
  notesCount: number;
  hasAccess: boolean;
}

export const TutorPanel: React.FC<TutorPanelProps> = ({ videoId, videoTitle, notesCount, hasAccess }) => {
  const [turns, setTurns] = useState<TutorChatTurn[]>([]);
  const [serverNotesCount, setServerNotesCount] = useState(notesCount);
  const [latestFeedback, setLatestFeedback] = useState<TutorFeedbackRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Feedback 1..5
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [ratingReason, setRatingReason] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setServerNotesCount(notesCount);
  }, [notesCount]);

  useEffect(() => {
    if (!videoId || !hasAccess) {
      setTurns([]);
      setLatestFeedback(null);
      return;
    }
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    setSelectedRating(null);
    setRatingReason('');
    setFeedbackNotice(null);
    api
      .getVideoTutorSession(videoId)
      .then((res) => {
        if (!active) return;
        setTurns(Array.isArray(res.turns) ? res.turns : []);
        setServerNotesCount(typeof res.notesCount === 'number' ? res.notesCount : notesCount);
        setLatestFeedback(res.latestFeedback ?? null);
      })
      .catch((err: any) => {
        if (!active) return;
        setErrorMsg(err?.message || 'No se pudo cargar tu tutor en este momento.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [videoId, hasAccess]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length, sending]);

  if (!hasAccess || !videoId) {
    return (
      <p className="px-4 py-6 text-meta leading-relaxed text-ink-muted">
        Tu tutor IA se activa al abrir una lección de tu curso.
      </p>
    );
  }

  const sendMessage = async (text: string, mode: TutorMode = 'chat') => {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    setErrorMsg(null);
    setFeedbackNotice(null);
    const optimisticStudent: TutorChatTurn = {
      id: `tmp-${Date.now()}`,
      role: 'student',
      mode,
      text: clean,
      createdAt: new Date().toISOString(),
    };
    setTurns((prev) => [...prev, optimisticStudent]);
    setDraft('');
    try {
      const res = await api.sendVideoTutorMessage(videoId, { message: clean, mode });
      setTurns((prev) => [
        ...prev.filter((item) => item.id !== optimisticStudent.id),
        res.studentTurn || optimisticStudent,
        res.turn,
      ]);
      if (typeof res.notesCount === 'number') setServerNotesCount(res.notesCount);
    } catch (err: any) {
      setTurns((prev) => prev.filter((item) => item.id !== optimisticStudent.id));
      setDraft(clean);
      setErrorMsg(err?.message || 'No pude responder ahora. Inténtalo de nuevo.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(draft, 'chat');
  };

  const submitFeedback = async (rating: number, reasonText: string) => {
    if (sendingFeedback) return;
    if (rating < 5 && reasonText.trim().length < 3) {
      setErrorMsg('Cuéntanos brevemente el motivo para poder mejorar la explicación.');
      return;
    }
    setSendingFeedback(true);
    setErrorMsg(null);
    try {
      const res = await api.submitVideoTutorFeedback(videoId, {
        rating,
        reason: rating < 5 ? reasonText.trim() : undefined,
      });
      setLatestFeedback(res.feedback);
      setSelectedRating(null);
      setRatingReason('');
      if (res.recoveryTurn) {
        setTurns((prev) => [...prev, res.recoveryTurn!]);
        setFeedbackNotice('Entendido. Tu tutor ya preparó una nueva explicación más simple para ayudarte.');
      } else {
        setFeedbackNotice(
          rating === 5
            ? '¡Excelente! Gracias por puntuar 5/5.'
            : 'Gracias por tu comentario. Lo usaremos para mejorar tu experiencia.',
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo guardar tu calificación.');
    } finally {
      setSendingFeedback(false);
    }
  };

  const hasTutorReply = turns.some((item) => item.role === 'tutor');

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 space-y-2 border-b border-line px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0 text-brand-cyan" />
            <span className="truncate text-xs font-semibold text-ink">
              Tutor IA · Profesor de esta clase
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-cyan/30 bg-brand-cyan/10 px-2 py-0.5 text-[10px] font-semibold text-brand-cyan tabular-nums">
            <Bookmark className="h-3 w-3" />
            {serverNotesCount} {serverNotesCount === 1 ? 'nota' : 'notas'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={sending}
            onClick={() => void sendMessage('Hazme preguntas sobre este video para comprobar si lo entendí.', 'quiz_me')}
            className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-line bg-raised px-2 py-1 text-[11px] font-medium text-ink-soft hover:border-brand-cyan/50 hover:text-ink disabled:opacity-50"
          >
            <HelpCircle className="h-3 w-3 text-brand-cyan" />
            Pregúntame del video
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => void sendMessage('Dame ejemplos prácticos paso a paso del tema de este video.', 'examples')}
            className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-line bg-raised px-2 py-1 text-[11px] font-medium text-ink-soft hover:border-brand-cyan/50 hover:text-ink disabled:opacity-50"
          >
            <BookOpen className="h-3 w-3 text-emerald-400" />
            Dame ejemplos
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => void sendMessage('Revisa las notas que dejé en este video y dime qué reforzar.', 'review_notes')}
            className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-line bg-raised px-2 py-1 text-[11px] font-medium text-ink-soft hover:border-brand-cyan/50 hover:text-ink disabled:opacity-50"
          >
            <Bookmark className="h-3 w-3 text-amber-400" />
            Revisa mis notas
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {loading && (
          <p className="py-6 text-center text-xs text-ink-muted">Cargando tu sesión con el Tutor IA…</p>
        )}

        {!loading && turns.length === 0 && (
          <div className="rounded-xl border border-line bg-raised p-3.5 text-xs leading-relaxed text-ink-soft space-y-2">
            <p className="font-semibold text-ink">
              Hola, soy tu profesor IA para {videoTitle ? `«${videoTitle}»` : 'esta clase'}.
            </p>
            <p>
              Leo tus <strong>{serverNotesCount}</strong> nota(s) guardadas en este video para preguntarte,
              mostrarte ejemplos prácticos y asegurarnos de que domines el tema antes del examen.
            </p>
          </div>
        )}

        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`rounded-xl border p-3 text-xs leading-relaxed space-y-2.5 ${
              turn.role === 'student'
                ? 'ml-4 border-brand-cyan/30 bg-brand-cyan/10 text-ink'
                : turn.isRecovery
                  ? 'border-amber-500/40 bg-amber-500/10 text-ink-soft'
                  : 'border-line bg-raised text-ink-soft'
            }`}
          >
            {turn.isRecovery && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                Plan de mejora y recuperación
              </div>
            )}

            <p className="whitespace-pre-line text-ink">{turn.text}</p>

            {turn.notesInsights && (
              <p className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[11px] text-ink-muted">
                <strong className="text-ink-soft">Notas consideradas:</strong> {turn.notesInsights}
              </p>
            )}

            {turn.examples && turn.examples.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Ejemplos prácticos
                </p>
                {turn.examples.map((ex, idx) => (
                  <div key={idx} className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2.5 space-y-0.5">
                    <p className="font-semibold text-ink">{ex.title}</p>
                    <p className="whitespace-pre-line text-[11px] text-ink-soft">{ex.body}</p>
                  </div>
                ))}
              </div>
            )}

            {turn.practiceQuestions && turn.practiceQuestions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-cyan">
                  Preguntas sobre el video (toca para responder)
                </p>
                <div className="space-y-1.5">
                  {turn.practiceQuestions.map((q, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setDraft(`Mi respuesta a "${q}": `)}
                      className="cursor-pointer block w-full rounded-lg border border-brand-cyan/25 bg-brand-cyan/5 px-2.5 py-2 text-left text-[11px] text-ink hover:border-brand-cyan/60"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turn.followUpTip && (
              <p className="text-[11px] italic text-ink-muted">{turn.followUpTip}</p>
            )}
          </div>
        ))}

        {sending && (
          <div className="rounded-xl border border-line bg-raised p-3 text-xs text-ink-muted">
            Tu tutor está analizando el video y tus notas…
          </div>
        )}

        {hasTutorReply && (
          <div className="rounded-xl border border-line bg-canvas p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-ink">
                ¿Cuánto te sirvió chatear con tu tutor? (1 a 5)
              </p>
              {latestFeedback && (
                <span className="text-[10px] font-semibold text-amber-300 tabular-nums">
                  Última: {latestFeedback.rating}/5
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = selectedRating === star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={sendingFeedback}
                    onClick={() => {
                      setSelectedRating(star);
                      setErrorMsg(null);
                      if (star === 5) {
                        void submitFeedback(5, '');
                      }
                    }}
                    aria-label={`Puntuar con ${star} de 5`}
                    className={`cursor-pointer inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-line bg-raised text-ink-soft hover:border-amber-400/50'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${active ? 'fill-amber-300 text-amber-300' : ''}`} />
                  </button>
                );
              })}
              <span className="ml-1 text-[10px] text-ink-muted">
                {selectedRating ? `${selectedRating}/5` : 'Elige una nota'}
              </span>
            </div>

            {selectedRating !== null && selectedRating < 5 && (
              <div className="space-y-2 pt-1">
                {selectedRating < 2 && (
                  <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                    Lamentamos no haber ayudado lo suficiente. Cuéntanos qué ocurrió y el tutor reformulará la clase ahora mismo para ayudarte a mejorar.
                  </p>
                )}
                <textarea
                  rows={2}
                  value={ratingReason}
                  onChange={(e) => setRatingReason(e.target.value)}
                  placeholder="¿Cuál es el motivo de tu puntuación? (Obligatorio si es menos de 5)"
                  className="w-full resize-none rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder-ink-faint focus:border-line-strong focus:outline-none"
                />
                <button
                  type="button"
                  disabled={sendingFeedback || ratingReason.trim().length < 3}
                  onClick={() => void submitFeedback(selectedRating, ratingReason)}
                  className="cursor-pointer w-full rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {selectedRating < 2 ? 'Enviar y mejorar explicación ahora' : 'Enviar puntuación y motivo'}
                </button>
              </div>
            )}

            {feedbackNotice && (
              <p className="text-[11px] font-medium text-emerald-400">{feedbackNotice}</p>
            )}
          </div>
        )}

        {errorMsg && <p className="text-[11px] text-danger-light">{errorMsg}</p>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 flex items-end gap-2 border-t border-line p-3">
        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Pregúntale al profesor sobre el video o responde una pregunta…"
          className="min-w-0 flex-1 resize-none rounded-lg border border-line bg-canvas px-3 py-2 text-xs leading-relaxed text-ink placeholder-ink-faint focus:border-line-strong focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          aria-label="Enviar mensaje al tutor"
          className="cursor-pointer flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-cyan text-on-brand hover:brightness-110 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
