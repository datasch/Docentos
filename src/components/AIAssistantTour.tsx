import React, { useState, useEffect } from 'react';
import { Sparkles, X, ChevronRight, Star, Send, Volume2, Square, CheckCircle2, Bot, Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ttsService } from '../lib/ttsService';
import { useTtsPlaying } from '../lib/useTtsPlaying';
import { api } from '../lib/api';
import { siteConfig } from '../config/theme';

interface AIAssistantTourProps {
  onHighlightTab?: (tab: 'courses' | 'admin' | 'vip') => void;
  onClose?: () => void;
}

export const AIAssistantTour: React.FC<AIAssistantTourProps> = ({ onHighlightTab, onClose }) => {
  const { t } = useTranslation();
  const assistantName = siteConfig.assistantName;

  const [currentStep, setCurrentStep] = useState(0); // 0: Bienvenida, 1: Cursos, 2: Mentoría/VIP, 3: Opinión
  const isPlayingAudio = useTtsPlaying('tour');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const steps = [
    {
      id: 'welcome',
      tab: 'courses' as const,
      title: t('tour.welcomeTitle', { name: assistantName }),
      subtitle: t('tour.welcomeSubtitle'),
      audioText: t('holaSoyAssistantNameTuAsistenteVirtualDe', '¡Hola! Soy {{assistantName}}, tu asistente virtual de la Academia. Te acompañaré en este recorrido de 30 segundos para que conozcas los módulos clave.', { assistantName }),
    },
    {
      id: 'courses',
      tab: 'courses' as const,
      title: t('tour.step1Title'),
      subtitle: t('tour.step1Desc'),
      audioText: t('enLaPestanaDeCursosEncontrarasTodoEl', 'En la pestaña de Cursos encontrarás todo el material de estudio organizado por módulos. Podrás ver videos, escuchar guías de voz y descargar recursos.'),
    },
    {
      id: 'vip',
      tab: 'vip' as const,
      title: t('tour.step3Title'),
      subtitle: t('tour.step3Desc'),
      audioText: t('enLaZonaVipYMuroDeMentoriaPodrasHacer', 'En la Zona VIP y Muro de Mentoría podrás hacer preguntas técnicas directamente a los profesores e interactuar con la comunidad.'),
    },
    {
      id: 'feedback',
      tab: 'courses' as const,
      title: t('tour.step4Title'),
      subtitle: t('tour.step4Desc'),
      audioText: t('excelenteHasCompletadoElRecorridoInicial', '¡Excelente! Has completado el recorrido inicial. Por favor regálanos tu opinión para seguir mejorando la plataforma.'),
    },
  ];

  // Se marca como visto en cuanto se muestra: si el usuario cierra la pestaña a
  // medias, el tour no debe volver a lanzarse ni mover su ruta en el proximo acceso.
  useEffect(() => {
    localStorage.setItem('giantucchi_tour_completed', 'true');
  }, []);

  useEffect(() => {
    // Play voice greeting for step
    playStepVoice(currentStep);
    if (onHighlightTab && steps[currentStep]) {
      onHighlightTab(steps[currentStep].tab);
    }
  }, [currentStep]);

  const playStepVoice = (stepIndex: number) => {
    const stepData = steps[stepIndex];
    if (!stepData) return;

    ttsService.speak({
      key: 'tour',
      text: stepData.audioText,
      voiceId: 'es-ES-Carlos',
      speed: 1.05,
    });
  };

  const handleNextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleCloseTour = () => {
    ttsService.stop();
    localStorage.setItem('giantucchi_tour_completed', 'true');
    if (onClose) onClose();
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.submitFeedback({
        rating: feedbackRating,
        comment: feedbackComment,
      });
      setFeedbackSubmitted(true);
      setTimeout(() => {
        handleCloseTour();
      }, 2000);
    } catch (err) {
      console.error('Error submitting tour feedback:', err);
      handleCloseTour();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    /* En movil la tarjeta se ancla a los dos lados: con `right-6` y un ancho
       fijo de 24rem se salia 18px por la izquierda de una pantalla de 390px y
       los puntos de progreso quedaban fuera. A partir de `sm` vuelve a ser la
       ficha flotante de la esquina. */
    <div className="pointer-events-auto fixed inset-x-3 bottom-3 z-50 flex flex-col items-stretch animate-fade-in sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-md sm:items-end">
      
      {/* JARVIS STYLE FLOATING DIALOG CARD */}
      <div className="bg-surface/95 backdrop-blur-xl border border-brand-cyan/40 rounded-2xl p-4 sm:p-5 shadow-2xl text-white space-y-4 w-full relative max-h-[80dvh] overflow-y-auto overscroll-contain">
        
        {/* Glow Ring & Close Button */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-brand-cyan/20 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Glowing Assistant Avatar */}
            <div className="relative">
              <div className={`w-9 h-9 rounded-full bg-brand-gradient p-0.5 shadow-lg ${isPlayingAudio ? 'ring-2 ring-brand-cyan animate-pulse' : ''}`}>
                <div className="w-full h-full bg-canvas rounded-full flex items-center justify-center">
                  <Bot className="w-5 h-5 text-brand-cyan" />
                </div>
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-brand-cyan rounded-full border-2 border-[#141420]" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="font-semibold text-xs text-white">{t('assistantNameAi', '{{assistantName}} AI', { assistantName })}</h4>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30">
                  {t('onboarding', 'ONBOARDING')}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">{t('asistenteVirtualInteractivo', 'Asistente Virtual Interactivo')}</p>
            </div>
          </div>

          <button
            onClick={handleCloseTour}
            className="shrink-0 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-raised transition-colors"
            title={t('tour.skipTour')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP CONTENT OR FEEDBACK MODAL */}
        {/* El ultimo paso del recorrido es siempre el de opinion: se deriva de
            `steps` y no de un 4 escrito a mano, que al quitar un paso dejaba el
            formulario inalcanzable y el boton «Siguiente» sin efecto. */}
        {currentStep < steps.length - 1 ? (
          <div className="space-y-3">
            <div>
              <h5 className="font-bold text-sm text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--color-brand-cyan)]" />
                {steps[currentStep].title}
              </h5>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {steps[currentStep].subtitle}
              </p>
            </div>

            {/* Audio Waveform Equalizer */}
            <div className="bg-canvas p-2.5 rounded-xl border border-line flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex min-w-0 items-center gap-2 text-slate-400">
                <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'text-brand-cyan animate-bounce' : ''}`} />
                <span className="text-[11px] font-mono">{isPlayingAudio ? t('hablando', 'Hablando...') : t('audioPausado', 'Audio Pausado')}</span>
              </div>
              {/* El mismo botón repite y detiene la voz del paso. */}
              <button
                type="button"
                onClick={() => (isPlayingAudio ? ttsService.stop() : playStepVoice(currentStep))}
                className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-brand-cyan hover:underline"
              >
                {isPlayingAudio ? (
                  <><Square className="w-3 h-3 fill-current" aria-hidden="true" />{t('detener', 'Detener')}</>
                ) : (
                  <><Volume2 className="w-3 h-3" aria-hidden="true" />{t('repetirAudio', 'Repetir audio')}</>
                )}
              </button>
            </div>

            {/* Tour Navigation Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex shrink-0 gap-1">
                {steps.slice(0, -1).map((paso, idx) => (
                  <div
                    key={paso.id}
                    className={`h-1.5 rounded-full transition-colors ${
                      idx === currentStep ? 'w-6 bg-brand-cyan' : 'w-2 bg-line'
                    }`}
                  />
                ))}
              </div>

              <div className="ml-auto flex gap-2">
                <button
                  onClick={handleCloseTour}
                  className="px-3 py-2 text-[11px] font-bold text-slate-400 hover:text-white"
                >
                  {t('tour.skipTour')}
                </button>
                <button
                  onClick={handleNextStep}
                  className="btn-brand-primary px-4 py-2 text-xs font-bold flex items-center gap-1 shadow-md"
                >
                  {t('tour.next')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* STEP 4: FEEDBACK MODAL */
          <div className="space-y-3">
            {feedbackSubmitted ? (
              <div className="p-4 bg-brand-cyan/10 border border-brand-cyan/30 text-brand-cyan text-xs rounded-xl flex items-center gap-2 font-bold animate-fade-in">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{t('muchasGraciasTuOpinionHaSidoGuardadaCon', '¡Muchas gracias! Tu opinión ha sido guardada con éxito.')}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                <div>
                  <h5 className="font-bold text-sm text-white flex items-center gap-2">
                    <Compass className="w-4 h-4 text-brand-cyan" />
                    {t('tour.feedbackTitle')}
                  </h5>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {t('calificaTuExperienciaInicialEnLaAcademia', 'Califica tu experiencia inicial en la Academia Giantucchi.')}
                  </p>
                </div>

                {/* Star Rating Selection */}
                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedbackRating(star)}
                      className="p-1 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= feedbackRating ? 'text-[var(--color-brand-cyan)] fill-[var(--color-brand-cyan)]' : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                {/* Optional Comment Textarea */}
                <textarea
                  rows={2}
                  placeholder={t('tour.feedbackPlaceholder')}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  className="w-full bg-canvas border border-line rounded-xl p-2.5 text-base sm:text-xs text-white focus:outline-none focus:border-brand-cyan"
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full btn-brand-primary py-2 text-xs font-semibold flex items-center justify-center gap-2 shadow-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmitting ? t('common.loading') : t('tour.feedbackSubmit')}
                </button>
              </form>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
