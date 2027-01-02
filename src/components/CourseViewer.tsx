/**
 * Reproductor de curso.
 *
 * Reparte la vista en dos: el video y su identidad a la izquierda, y a la
 * derecha un solo panel con pestanas donde conviven temario, notas y mentoria.
 * Antes esos tres bloques se apilaban en vertical, lo que dejaba una columna
 * vacia en escritorio y enterraba el video bajo el temario en movil.
 */

import { dateLocale } from '../i18n/format';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import {
  Award,
  Bookmark,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  Home,
  ListTree,
  Lock,
  MessageSquare,
  Minimize2,
  ShieldCheck,
  Radio,
  Video,
  ExternalLink,
  Calendar,
  Play,
  PlaySquare,
  AlertCircle,
  Compass,
  X,
  Loader2,
  RefreshCw,
  GraduationCap,
  Mail,
  Copy,
  Check,
  UserCheck,
  Clock,
  Send,
  Sparkles,
} from 'lucide-react';
import { api, type AppNotification } from '../lib/api';
import { LESSON_FOCUS_EVENT, LESSON_PANEL_STORAGE_KEY, NOTIFICATION_EVENT, type LessonFocus } from '../lib/useNotifications';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import {
  countCompleted,
  findResumePosition,
  flattenLessons,
  indexOfLesson,
  isLessonReachable,
  isModuleOpen,
  moduleLockStates,
  stepLesson,
  LessonPosition,
} from '../lib/courseNavigation';
import { Course, VideoDriveLink, MentorshipComment, User, TTSGuide, VideoNote, CertificateRecord, Meeting } from '../types';
import { MentorTTSGuideWidget } from './MentorTTSGuideWidget';
import { parseVideoSource, VideoProvider, isDriveVideo, supportsPlaybackTracking } from '../lib/videoParser';
import {
  WATCH_THRESHOLD,
  addWatchedSegment,
  parseWatchRanges,
  registerPlaybackTick,
  watchedFraction,
  watchedSeconds,
  type WatchRanges,
} from '../lib/watchProgress';
import { pluginManager } from '../plugins/PluginManager';
import { syncModuleQuizCounts, getModuleQuestionCount, quizzesPluginEngine } from '../plugins/QuizzesPlugin';
import { downloadCertificate } from '../plugins/CertificateGenerator';
import { getCustomBrandName } from '../lib/logoConfig';
import { ModuleQuizCard } from './ModuleQuizCard';
import { CertificateVerifyModal } from './CertificateVerifyModal';
import { CoursePanel, PanelTabId } from './course/CoursePanel';
import { DocentOSPlayer } from './course/DocentOSPlayer';
import { SyllabusTree } from './course/SyllabusTree';
import { NotesPanel } from './course/NotesPanel';
import { TutorPanel } from './course/TutorPanel';
import { isTutorExperimentEnabledForUser } from '../lib/tutorExperiment';
import { ResourcesPanel, groupResources } from './course/ResourcesPanel';
import { SessionsPanel } from './course/SessionsPanel';
import { MentorshipPanel } from './course/MentorshipPanel';
import { LessonMetaBar, MobileLessonBar } from './course/LessonMetaBar';
import { CourseNpsSurveyCard } from './CourseNpsSurveyCard';
import { resolveCourseNpsStage, type CourseNpsStage } from '../lib/courseNps';

const LOCKED_NEXT_MESSAGE =
  'Para pasar a la siguiente lección, termina de ver este video: se marcará como completado solo.';

/** Segundos finales del video en los que se muestra la cuenta regresiva de completado. */
const AUTO_COMPLETE_SECONDS = 10;

interface CourseViewerProps {

  course: Course;
  currentUser: User;
  hasAccess: boolean;
  onOpenPaywall: () => void;
  /** Catálogo al que puede cambiar el alumno sin salir del reproductor. */
  courses?: Course[];
  onSelectCourse?: (course: Course) => void;
  onGoHome?: () => void;
  initialModuleIndex?: number;
  initialVideoIndex?: number;
  /** Abre el visor directamente en el examen de ese módulo (la lección «Examen» de la ruta). */
  initialExamModuleIndex?: number | null;
  onBackToPath?: () => void;
  isModal?: boolean;
  onCloseModal?: () => void;
  /** Ocultar pestaña de Temario cuando ya existe la ruta de aprendizaje */
  hideSyllabus?: boolean;
  /** Ocultar bloque de certificado inferior para mostrarlo al final de la ruta */
  hideCertificate?: boolean;
  /** Callback cuando cambia la lección activa en reproducción */
  onActiveLessonChange?: (moduleIndex: number, videoIndex: number) => void;
  /** Callback para sincronizar cambios de progreso en tiempo real con vistas contenedoras (como la ruta de Constellation) */
  onProgressChange?: (completedMap: Record<string, boolean>) => void;
  /** Callback cuando se completa una lección y se avanza hacia la siguiente (para animar en ruta cósmica) */
  onLessonCompletedAndAdvance?: (nextTarget: LessonPosition | null) => void;
  /** Callback cuando un examen de módulo es aprobado con éxito */
  onQuizPassed?: (moduleId: string, score: number) => void;
  /** Estado opcional de encuesta NPS controlada por el contenedor */
  npsEligible?: boolean;
  resolvedNpsStages?: CourseNpsStage[];
  onNpsResolved?: (resolvedStages: CourseNpsStage[]) => void;
}

/**
 * De donde sale el video, dicho para el alumno.
 *
 * La lista de cursos no envia embedUrl ni driveFileId —y hace bien, porque eso
 * expondria la URL cruda del archivo—, envia `source`. Deducir el proveedor de
 * playbackUrl, que siempre apunta a nuestra propia ruta de acceso, hacia que
 * todo dijera «Reproductor embebido».
 */
const SOURCE_LABELS: Record<string, string> = {
  GOOGLE_DRIVE: 'Google Drive',
  EXTERNAL_URL: 'Video externo',
  DEMO: 'Contenido de demostración',
};

const PROVIDER_LABELS: Record<string, string> = {
  youtube: 'YouTube',
  drive: 'Google Drive',
  embed: 'Reproductor embebido',
};

/**
 * El diploma que corresponde al curso abierto, y solo ese.
 *
 * El progreso del alumno llega con todos sus certificados; quedarse con uno de
 * otro curso no era un adorno mal puesto: la tarjeta anunciaba «Curso
 * completado» bajo el título del curso que se estaba viendo y el botón de
 * descarga componía el PDF con ese título y el código de verificación ajeno, un
 * diploma que no corresponde a nada.
 */
/**
 * Los cursos entre los que se puede saltar desde el selector de la cabecera.
 *
 * Solo los que esa persona puede abrir. Ofrecer el catalogo entero hacia que
 * elegir un curso ajeno llevara a una pantalla bloqueada: el desplegable
 * prometia una navegacion que no existia.
 *
 * El curso abierto se mantiene siempre, aunque no se tenga acceso: se llega a
 * el desde la portada para verlo por fuera, y quitarlo de su propio selector
 * dejaria la cabecera sin nombre.
 */
export function switchableCourses<T extends { id: string; hasAccess?: boolean }>(
  courses: T[],
  currentCourseId: string,
): T[] {
  return courses.filter((course) => course.hasAccess === true || course.id === currentCourseId);
}

export function certificateForCourse(
  certificate: CertificateRecord | null | undefined,
  courseId: string,
): CertificateRecord | null {
  return certificate && certificate.courseId === courseId ? certificate : null;
}

/**
 * Decide si un clic en el fondo del modal debe cerrarlo.
 *
 * Durante una evaluación (examenActivo = true), el cierre por clic externo
 * queda estrictamente deshabilitado para evitar que el alumno pierda sus
 * respuestas por un clic accidental fuera del modal. El único modo de salir
 * es mediante la tecla Escape o el botón de cierre (X).
 */
export function canCloseOnBackdropClick(
  examenActivo: boolean,
  isTargetCurrentTarget: boolean,
): boolean {
  if (examenActivo) return false;
  return isTargetCurrentTarget;
}

export const CourseViewer: React.FC<CourseViewerProps> = ({
  course,
  currentUser,
  hasAccess,
  onOpenPaywall,
  courses = [],
  onSelectCourse,
  onGoHome,
  initialModuleIndex,
  initialVideoIndex,
  initialExamModuleIndex = null,
  onBackToPath,
  isModal = false,
  onCloseModal,
  hideSyllabus = false,
  hideCertificate = false,
  onActiveLessonChange,
  onProgressChange,
  onLessonCompletedAndAdvance,
  onQuizPassed,
  npsEligible,
  resolvedNpsStages,
  onNpsResolved,
}) => {
  const { t } = useTranslation();
  const [activeModuleIndex, setActiveModuleIndex] = useState(initialModuleIndex ?? 0);
  const [activeVideoIndex, setActiveVideoIndex] = useState(initialVideoIndex ?? 0);
  // Mientras nadie elija lección a mano, el curso se abre por donde se dejó.
  const [pickedByUser, setPickedByUser] = useState(
    initialModuleIndex !== undefined || initialVideoIndex !== undefined,
  );
  const isTutorEnabled = isTutorExperimentEnabledForUser(currentUser, course.id);
  const [activePanel, setActivePanel] = useState<PanelTabId>(() => {
    // Tras recargar: la misma pestaña que se estaba usando.
    const fromUrl = new URLSearchParams(window.location.search).get('panel');
    if (isModal && (fromUrl === 'resources' || fromUrl === 'sessions' || fromUrl === 'notes' || (fromUrl === 'tutor' && isTutorEnabled) || fromUrl === 'mentorship' || (fromUrl === 'syllabus' && !hideSyllabus))) {
      return fromUrl;
    }
    // Desde un aviso de respuesta: se abre directamente la conversación.
    try {
      if (sessionStorage.getItem(LESSON_PANEL_STORAGE_KEY) === 'mentorship') {
        sessionStorage.removeItem(LESSON_PANEL_STORAGE_KEY);
        return 'mentorship';
      }
    } catch {
      // Sin almacenamiento, pestaña por defecto.
    }
    return hideSyllabus ? 'sessions' : 'syllabus';
  });
  useEffect(() => {
    if (!isModal) return;
    const url = new URL(window.location.href);
    url.searchParams.set('panel', activePanel);
    window.history.replaceState(window.history.state, '', url);
  }, [isModal, activePanel]);
  useEffect(() => () => {
    if (!isModal) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('panel');
    window.history.replaceState(window.history.state, '', url);
  }, [isModal]);
  const [theaterMode, setTheaterMode] = useState(false);

  useEffect(() => {
    if (hideSyllabus && activePanel === 'syllabus') {
      setActivePanel('sessions');
    } else if (!isTutorEnabled && activePanel === 'tutor') {
      setActivePanel(hideSyllabus ? 'sessions' : 'syllabus');
    }
  }, [hideSyllabus, isTutorEnabled, activePanel]);

  const [effectiveMentor, setEffectiveMentor] = useState<{ id: string; name: string; email: string; avatarUrl?: string | null } | null>(
    course.assignedMentor || (course.mentors && course.mentors.length > 0 ? course.mentors[0] : null) || null,
  );
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [hasPendingRequest, setHasPendingRequest] = useState<boolean>(Boolean(course.hasPendingRequest));
  const [isRequestingAccess, setIsRequestingAccess] = useState<boolean>(false);
  const [requestNotice, setRequestNotice] = useState<string>('');

  useEffect(() => {
    const directMentor = course.assignedMentor || (course.mentors && course.mentors.length > 0 ? course.mentors[0] : null);
    if (directMentor) {
      setEffectiveMentor(directMentor);
    }
    if (currentUser?.role === 'MENTEE' && !hasAccess) {
      api
        .getMyMentor(course.id)
        .then((res) => {
          if (res?.mentor) {
            setEffectiveMentor(res.mentor);
          }
          if (typeof res?.hasPendingRequest === 'boolean') {
            setHasPendingRequest(res.hasPendingRequest);
          }
        })
        .catch(() => {});
    }
  }, [course.id, course.assignedMentor, course.mentors, currentUser?.role, hasAccess]);

  const handleRequestAccess = async () => {
    if (!course.id || isRequestingAccess) return;
    setIsRequestingAccess(true);
    try {
      const res = await api.requestCourseAccess(course.id);
      setHasPendingRequest(true);
      setRequestNotice(res.message || t('solicitudDeAccesoEnviadaCorrectamenteATu', 'Solicitud de acceso enviada correctamente a tu mentor.'));
    } catch (err: any) {
      alert(err?.message || t('noSePudoEnviarLaSolicitudDeAcceso', 'No se pudo enviar la solicitud de acceso.'));
    } finally {
      setIsRequestingAccess(false);
    }
  };

  const handleCopyEmail = () => {
    if (!effectiveMentor?.email) return;
    navigator.clipboard
      .writeText(effectiveMentor.email)
      .then(() => {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      })
      .catch(() => {});
  };

  useBodyScrollLock(Boolean(isModal));

  useEffect(() => {
    if (!isModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCloseModal) {
        onCloseModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModal, onCloseModal]);

  useEffect(() => {
    if (initialModuleIndex !== undefined && initialVideoIndex !== undefined) {
      setActiveModuleIndex(initialModuleIndex);
      setActiveVideoIndex(initialVideoIndex);
      setPickedByUser(true);
    }
  }, [initialModuleIndex, initialVideoIndex]);

  // Mentorship Q&A State
  const [comments, setComments] = useState<MentorshipComment[]>([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [filterMentorOnly, setFilterMentorOnly] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  /** Aviso cuando el servidor rechaza guardar el progreso de una clase. */
  const [progressError, setProgressError] = useState<string | null>(null);

  // Gamified TTS Guide State
  const [currentTtsGuide, setCurrentTtsGuide] = useState<TTSGuide | null>(null);

  // Progress state
  const [completedVideos, setCompletedVideos] = useState<Record<string, boolean>>({});
  const [watchedVideos, setWatchedVideos] = useState<Record<string, boolean>>({});
  const [quizPassKey, setQuizPassKey] = useState<number>(0);
  /**
   * Módulo cuyo examen ocupa ahora el escenario, o null mientras se ve clase.
   *
   * El examen dejó de ser una tarjeta permanente bajo el reproductor: se abre
   * desde el temario, como una lección más, y sustituye al video. Montado
   * siempre, su cronómetro corría durante la clase y el examen se entregaba
   * solo, en blanco, antes de que el alumno llegara a él.
   */
  const [examenModuleIndex, setExamenModuleIndex] = useState<number | null>(initialExamModuleIndex);
  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  // Video Notes State
  const [videoNotes, setVideoNotes] = useState<VideoNote[]>([]);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [noteTimestampStr, setNoteTimestampStr] = useState('01:30');

  // Live Meetings State (Plugin LiveMeetings)
  const [courseMeetings, setCourseMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingPlayback, setSelectedMeetingPlayback] = useState<Meeting | null>(null);
  const [resolvedPlaybackUrls, setResolvedPlaybackUrls] = useState<Record<string, string>>({});
  const [isVideoLoading, setIsVideoLoading] = useState(true);
  const [hasLoadTimedOut, setHasLoadTimedOut] = useState(false);
  const initialMountedUrlsRef = useRef<Record<string, string>>({});
  const modalScrollRef = useRef<HTMLDivElement | null>(null);

  const currentModule = course.modules[activeModuleIndex] || course.modules[0];
  const currentVideo: VideoDriveLink | undefined = currentModule?.videos[activeVideoIndex];

  // Load saved user progress on mount
  useEffect(() => {
    if (initialModuleIndex !== undefined || initialVideoIndex !== undefined) {
      setPickedByUser(true);
      setActiveModuleIndex(initialModuleIndex ?? 0);
      setActiveVideoIndex(initialVideoIndex ?? 0);
    } else {
      setPickedByUser(false);
      setActiveModuleIndex(0);
      setActiveVideoIndex(0);
    }
    setSelectedMeetingPlayback(null);
    setExamenModuleIndex(initialExamModuleIndex);
    // El diploma es de un curso concreto. Arrastrar el del curso anterior
    // mientras carga el progreso anuncia «Curso completado» nada más entrar.
    setCertificate(null);
    loadUserProgress();
  }, [course.id, initialModuleIndex, initialVideoIndex]);

  /**
   * Cuántas preguntas tiene el examen de cada módulo del curso.
   *
   * Solo el recuento: el temario necesita saber qué módulos evalúan y el
   * candado necesita lo mismo. Antes esa respuesta salía de haber descargado el
   * examen entero del módulo abierto, así que las respuestas correctas estaban
   * en el navegador del alumno desde que entraba a la clase.
   */
  useEffect(() => {
    let vigente = true;
    Promise.all([api.getCourseQuizSummary(course.id), api.getCourseQuizAttempts(course.id)])
      .then(([res, attemptsRes]) => {
        if (!vigente) return;
        syncModuleQuizCounts(res.counts || {});
        quizzesPluginEngine.restoreAttempts(currentUser.id, attemptsRes.attempts, course.modules.map((module) => module.id));
        // Los candados dependen de qué módulos evalúan: recalcularlos.
        setQuizPassKey((prev) => prev + 1);
      })
      .catch(() => {
        if (vigente) syncModuleQuizCounts({});
      });
    return () => {
      vigente = false;
    };
  }, [course.id, currentUser.id]);

  const loadUserProgress = async () => {
    try {
      const [res, pluginsRes] = await Promise.all([
        api.getProgress(),
        api.getPlugins().catch(() => null),
      ]);
      if (res.completedVideos) {
        // Consistencia secuencial estricta: si existen lecciones avanzadas completadas,
        // todas las lecciones previas deben permanecer completadas (evita huecos huérfanos).
        const flatList = flattenLessons(course);
        let highestCompletedIdx = -1;
        flatList.forEach((l, idx) => {
          if (res.completedVideos[l.videoId]) {
            highestCompletedIdx = Math.max(highestCompletedIdx, idx);
          }
        });

        const healedCompleted: Record<string, boolean> = { ...res.completedVideos };
        const watchedMap: Record<string, boolean> = {};

        if (highestCompletedIdx >= 0) {
          for (let i = 0; i <= highestCompletedIdx; i++) {
            const vid = flatList[i].videoId;
            healedCompleted[vid] = true;
            watchedMap[vid] = true;
            if (currentUser?.id) {
              localStorage.setItem(getVideoWatchedKey(currentUser.id, vid), 'true');
            }
          }
        }
        Object.entries(res.completedVideos).forEach(([vid, done]) => {
          if (done) {
            healedCompleted[vid] = true;
            watchedMap[vid] = true;
            if (currentUser?.id) {
              localStorage.setItem(getVideoWatchedKey(currentUser.id, vid), 'true');
            }
          }
        });

        setCompletedVideos(healedCompleted);
        setWatchedVideos((prev) => ({ ...watchedMap, ...prev }));
      }
      // Siempre se asigna, también cuando no hay: `if (found)` dejaba en pie
      // el diploma del curso anterior, y la tarjeta lo anunciaba bajo el
      // título del curso abierto y con el código del otro.
      const found = res.certificates?.find((c) => c.courseId === course.id);
      setCertificate(found || null);

      if (pluginsRes?.plugins) {
        pluginManager.setPlugins(pluginsRes.plugins);
      }

      // Cargar reuniones sincrónicas y asincrónicas asociadas al curso
      try {
        const meetingsRes = await api.getMeetings({ courseId: course.id });
        if (meetingsRes.meetings) {
          setCourseMeetings(meetingsRes.meetings);
        }
      } catch {
        // En caso de que no haya reuniones o falle la red
      }
    } catch (error) {
      console.error('Error loading saved progress:', error);
    }
  };

  // Retomar donde se quedó: abrir siempre por la primera clase obliga a buscar
  // a mano por dónde iba uno, y en un curso de cincuenta lecciones eso es una
  // tarea. Solo actúa hasta que el alumno elige otra lección.
  useEffect(() => {
    if (pickedByUser || initialModuleIndex !== undefined || initialVideoIndex !== undefined) return;
    const resume = findResumePosition(course, completedVideos);
    if (!resume) return;
    setActiveModuleIndex(resume.moduleIndex);
    setActiveVideoIndex(resume.videoIndex);
  }, [course.id, completedVideos, pickedByUser, initialModuleIndex, initialVideoIndex]);

  /** El filtro del plugin de exámenes, que es independiente del curso. */
  const isQuizGateOpen = (moduleIndex: number) =>
    pluginManager.isModuleUnlocked(course.modules, moduleIndex, currentUser.id);

  // Estado del temario: qué módulos están abiertos y por qué no lo están los
  // demás. Se calcula aquí una sola vez para que el temario, las flechas del
  // reproductor y el salto automático al marcar una clase digan lo mismo.
  // `quizPassKey` entra en las dependencias porque aprobar un examen abre el
  // módulo siguiente sin que cambie ninguna otra pieza del estado.
  const moduleLocks = useMemo(
    () => moduleLockStates(course, completedVideos, isQuizGateOpen),
    [course, completedVideos, currentUser.id, quizPassKey],
  );

  /** Los cursos entre los que ofrece saltar la cabecera: solo los suyos. */
  const switchable = useMemo(() => switchableCourses(courses, course.id), [courses, course.id]);

  const openLesson = (moduleIndex: number, videoIndex: number) => {
    setSelectedMeetingPlayback(null);
    setExamenModuleIndex(null);
    setPickedByUser(true);
    setActiveModuleIndex(moduleIndex);
    setActiveVideoIndex(videoIndex);
    onActiveLessonChange?.(moduleIndex, videoIndex);
  };

  const goToLesson = (moduleIndex: number, videoIndex: number) => {
    // El temario no ofrece las lecciones de un módulo cerrado, pero las flechas
    // y el avance automático sí pueden apuntar a una: aquí se para el salto.
    if (!isModuleOpen(moduleLocks, moduleIndex)) return;
    // Hacia delante solo se avanza con la lección anterior completada.
    const targetIndex = indexOfLesson(lessons, { moduleIndex, videoIndex });
    if (!isLessonReachable(lessons, completedVideos, targetIndex, currentLessonIndex)) {
      setProgressError(LOCKED_NEXT_MESSAGE);
      return;
    }
    openLesson(moduleIndex, videoIndex);
  };

  /** Abre el examen de un módulo en el escenario principal. */
  const abrirExamen = (moduleIndex: number) => {
    // Si se invoca para el módulo activo o si el módulo está abierto, se abre el examen.
    // Nunca bloquear al alumno de rendir el examen del módulo en el que ya se encuentra navegando.
    if (moduleIndex !== activeModuleIndex && !isModuleOpen(moduleLocks, moduleIndex)) return;
    setSelectedMeetingPlayback(null);
    setPickedByUser(true);
    setActiveModuleIndex(moduleIndex);
    setExamenModuleIndex(moduleIndex);

    // Auto-scroll al inicio del contenedor para que la tarjeta del examen sea inmediatamente visible
    setTimeout(() => {
      if (modalScrollRef.current) {
        modalScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById('modulo-examen-container');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 50);
  };

  const cerrarExamen = () => setExamenModuleIndex(null);

  const lessons = flattenLessons(course);
  const currentLessonIndex = indexOfLesson(lessons, {
    moduleIndex: activeModuleIndex,
    videoIndex: activeVideoIndex,
  });
  const previousLesson = stepLesson(course, { moduleIndex: activeModuleIndex, videoIndex: activeVideoIndex }, -1);
  const rawNextLesson = stepLesson(course, { moduleIndex: activeModuleIndex, videoIndex: activeVideoIndex }, 1);
  // Hacia atrás siempre hay paso: lo ya abierto no se vuelve a cerrar. Hacia
  // delante, la siguiente lección puede caer en un módulo aún cerrado, y
  // entonces no hay a dónde ir: el botón se apaga como en el final del curso.
  const nextInOpenModule = rawNextLesson && isModuleOpen(moduleLocks, rawNextLesson.moduleIndex) ? rawNextLesson : null;
  // Y además la lección actual tiene que estar completada (ver el 90% y marcarla).
  const nextLesson =
    nextInOpenModule &&
    isLessonReachable(lessons, completedVideos, indexOfLesson(lessons, nextInOpenModule), currentLessonIndex)
      ? nextInOpenModule
      : null;
  // Hay siguiente lección, pero todavía no se puede pasar.
  const nextLessonLocked = Boolean(nextInOpenModule && !nextLesson);

  // Precalentar el siguiente video de Drive: unos segundos después de abrir la
  // lección se pide un par de bytes, y el servidor guarda en memoria su
  // principio y su índice. Cuando el alumno llegue, arranca al instante.
  const prefetchedStreamsRef = useRef<Set<string>>(new Set());
  const upcomingVideo = rawNextLesson
    ? course.modules[rawNextLesson.moduleIndex]?.videos[rawNextLesson.videoIndex] || null
    : null;
  useEffect(() => {
    if (!hasAccess || !upcomingVideo || !isDriveVideo(upcomingVideo)) return;
    if (prefetchedStreamsRef.current.has(upcomingVideo.id)) return;
    const url = upcomingVideo.streamUrl || `${upcomingVideo.playbackUrl || `/api/content/videos/${upcomingVideo.id}`}/stream`;
    const timer = window.setTimeout(() => {
      prefetchedStreamsRef.current.add(upcomingVideo.id);
      // Baja prioridad: el servidor la encola detrás del video que se está viendo.
      void fetch(url, { headers: { 'X-DocentOS-Prefetch': '1' }, credentials: 'include' }).catch(() => {});
    }, 6000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upcomingVideo?.id, hasAccess]);

  // Calculate overall course progress metrics
  const totalCourseVideos = course.modules.reduce((acc, m) => acc + m.videos.length, 0);
  const completedCourseVideos = countCompleted(course, completedVideos);
  const courseProgressPct = totalCourseVideos > 0 ? Math.round((completedCourseVideos / totalCourseVideos) * 100) : 0;

  // Encuesta NPS inline en el reproductor (Inicio, Mitad 50% y Final 100%)
  const [localNpsEligible, setLocalNpsEligible] = useState(false);
  const [localResolvedNpsStages, setLocalResolvedNpsStages] = useState<CourseNpsStage[]>([]);
  const npsControlled = npsEligible !== undefined && resolvedNpsStages !== undefined;

  useEffect(() => {
    if (npsControlled) return;
    let active = true;
    if (!currentUser?.id || !hasAccess) {
      setLocalNpsEligible(false);
      setLocalResolvedNpsStages([]);
      return;
    }
    api
      .getCourseNpsStatus(course.id)
      .then((res) => {
        if (!active) return;
        setLocalNpsEligible(res.eligible);
        setLocalResolvedNpsStages(res.resolvedStages);
      })
      .catch(() => {
        if (!active) return;
        setLocalNpsEligible(false);
      });
    return () => {
      active = false;
    };
  }, [npsControlled, currentUser?.id, hasAccess, course.id]);

  const effectiveNpsEligible = npsControlled ? Boolean(npsEligible) : localNpsEligible;
  const effectiveResolvedNpsStages = npsControlled ? resolvedNpsStages! : localResolvedNpsStages;
  const dueNpsStage = useMemo(() => {
    if (!hasAccess || !effectiveNpsEligible) return null;
    return resolveCourseNpsStage(
      completedCourseVideos,
      totalCourseVideos,
      new Set(effectiveResolvedNpsStages),
    );
  }, [hasAccess, effectiveNpsEligible, completedCourseVideos, totalCourseVideos, effectiveResolvedNpsStages]);

  const handleNpsStageUpdated = (updatedStages: CourseNpsStage[]) => {
    if (npsControlled) {
      onNpsResolved?.(updatedStages);
    } else {
      setLocalResolvedNpsStages(updatedStages);
      onNpsResolved?.(updatedStages);
    }
  };

  // Fetch comments, TTS guides & Video Notes when video changes
  useEffect(() => {
    if (currentVideo?.id) {
      loadComments(currentVideo.id);
      loadTtsGuide(currentVideo.id);
      loadVideoNotes(currentVideo.id);
    }
  }, [currentVideo?.id]);

  // Restablecer estado de carga visual y timeout de auxilio al cambiar de clase o grabación
  useEffect(() => {
    setIsVideoLoading(true);
    setHasLoadTimedOut(false);

    const timer = setTimeout(() => {
      setHasLoadTimedOut(true);
    }, 8000);

    return () => clearTimeout(timer);
  }, [currentVideo?.id, selectedMeetingPlayback?.id]);

  // Resolver y precargar URLs de reproducción autorizadas (optimiza velocidad y elimina dobles cargas)
  useEffect(() => {
    if (!currentVideo?.id && !currentModule?.videos) return;

    let active = true;

    // 1. Resolver el video actual prioritariamente
    if (currentVideo?.id && (!currentVideo.embedUrl || currentVideo.embedUrl.startsWith('/api/')) && !resolvedPlaybackUrls[currentVideo.id]) {
      fetch(`/api/content/videos/${currentVideo.id}`, { headers: { Accept: 'application/json' } })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active) {
            const url = data?.playbackUrl || currentVideo.playbackUrl;
            if (url) {
              setResolvedPlaybackUrls((prev) => ({ ...prev, [currentVideo.id]: url }));
            }
          }
        })
        .catch(() => {
          if (active && currentVideo.playbackUrl) {
            setResolvedPlaybackUrls((prev) => ({ ...prev, [currentVideo.id]: currentVideo.playbackUrl }));
          }
        });
    }

    // 2. Precachear en segundo plano las lecciones siguientes del módulo actual para que carguen al instante
    const pendingInModule = (currentModule?.videos || []).filter(
      (v) => v.id !== currentVideo?.id && !resolvedPlaybackUrls[v.id] && (!v.embedUrl || v.embedUrl.startsWith('/api/'))
    );
    if (pendingInModule.length > 0) {
      Promise.all(
        pendingInModule.slice(0, 4).map(async (v) => {
          try {
            const res = await fetch(`/api/content/videos/${v.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) return null;
            const data = await res.json();
            return data?.playbackUrl ? { id: v.id, url: data.playbackUrl } : null;
          } catch {
            return null;
          }
        })
      ).then((results) => {
        if (!active) return;
        const batch: Record<string, string> = {};
        for (const item of results) {
          if (item) batch[item.id] = item.url;
        }
        if (Object.keys(batch).length > 0) {
          setResolvedPlaybackUrls((prev) => ({ ...prev, ...batch }));
        }
      });
    }

    return () => {
      active = false;
    };
  }, [currentVideo?.id, currentModule?.id, hasAccess]);

  const loadVideoNotes = async (videoId: string) => {
    try {
      const res = await api.getVideoNotes(videoId);
      if (res.notes) setVideoNotes(res.notes);
    } catch (err) {
      console.error('Error loading video notes:', err);
    }
  };

  const parseTimestampToSeconds = (timeStr: string): number => {
    const parts = timeStr.split(':').map((p) => parseInt(p, 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return parts[0] * 60 + parts[1];
    }
    return 0;
  };

  const handleAddVideoNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim() || !currentVideo?.id) return;

    const seconds = parseTimestampToSeconds(noteTimestampStr);
    try {
      const res = await api.addVideoNote(currentVideo.id, seconds, newNoteContent);
      if (res.note) {
        setVideoNotes([res.note, ...videoNotes]);
        setNewNoteContent('');
      }
    } catch (err) {
      console.error('Error saving video note:', err);
    }
  };

  const loadTtsGuide = async (videoId: string) => {
    try {
      const res = await api.getTTSGuides({ videoId });
      if (res.guides && res.guides.length > 0) {
        setCurrentTtsGuide(res.guides[0]);
      } else {
        setCurrentTtsGuide(null);
      }
    } catch (error) {
      console.error('Error loading video TTS guide:', error);
      setCurrentTtsGuide(null);
    }
  };


  const loadComments = async (videoId: string) => {
    setLoadingComments(true);
    try {
      const res = await api.getVideoComments(videoId);
      setComments(res.comments || []);
    } catch (error) {
      console.error('Error loading mentorship comments:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  // Tiempo real: si llega una respuesta (o una pregunta, para el mentor) de la
  // lección abierta, se recarga su hilo sin salir del video.
  useEffect(() => {
    const onNotification = (event: Event) => {
      const detail = (event as CustomEvent<AppNotification>).detail;
      if (currentVideo?.id && detail?.data?.videoId === currentVideo.id) loadComments(currentVideo.id);
    };
    // Aviso pulsado con esta misma lección abierta: mostrar la conversación.
    const onFocus = (event: Event) => {
      const detail = (event as CustomEvent<LessonFocus>).detail;
      if (!currentVideo?.id || detail?.videoId !== currentVideo.id) return;
      try {
        sessionStorage.removeItem(LESSON_PANEL_STORAGE_KEY);
      } catch {
        // nada que limpiar
      }
      setActivePanel('mentorship');
      loadComments(currentVideo.id);
    };
    window.addEventListener(NOTIFICATION_EVENT, onNotification);
    window.addEventListener(LESSON_FOCUS_EVENT, onFocus);
    return () => {
      window.removeEventListener(NOTIFICATION_EVENT, onNotification);
      window.removeEventListener(LESSON_FOCUS_EVENT, onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVideo?.id]);

  const handlePostQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !currentVideo?.id) return;

    try {
      const res = await api.addComment(currentVideo.id, newQuestion);
      if (res.comment) {
        setComments([res.comment, ...comments]);

        // Execute Plugin Hook
        pluginManager.onCommentSubmit(currentUser, {
          videoTitle: currentVideo.title,
          content: newQuestion,
        });

        setNewQuestion('');
      }
    } catch (error) {
      console.error('Error posting mentorship question:', error);
    }
  };

  const handlePostReply = async (commentId: string) => {
    const text = replyTextMap[commentId];
    if (!text || !text.trim()) return;

    try {
      const res = await api.replyToComment(commentId, text);
      if (res.reply) {
        setComments((prev) =>
          prev.map((c) => {
            if (c.id === commentId) {
              return {
                ...c,
                isResolved: true,
                replies: [...(c.replies || []), res.reply],
              };
            }
            return c;
          })
        );
        setReplyTextMap((prev) => ({ ...prev, [commentId]: '' }));
        setReplyingToId(null);
      }
    } catch (error) {
      console.error('Error submitting reply:', error);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    try {
      const res = await api.likeComment(commentId);
      if (res.success) {
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, likes: res.likes } : c))
        );
      }
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  // Persistencia de progreso de video por usuario y lección
  const getVideoTimeKey = (userId: string, videoId: string) => `docentos_video_time_${userId}_${videoId}`;
  // v2: la marca anterior se ponía con solo abrir el video o arrastrar la barra.
  const getVideoWatchedKey = (userId: string, videoId: string) => `docentos_video_watched_v2_${userId}_${videoId}`;
  const getVideoRangesKey = (userId: string, videoId: string) => `docentos_video_ranges_${userId}_${videoId}`;

  // Tramos reproducidos de verdad en el video actual. Viven en refs porque las
  // lecturas del reproductor llegan varias veces por segundo.
  const watchRangesRef = useRef<{ videoId: string | null; ranges: WatchRanges; lastTime: number | null; duration: number }>({
    videoId: null,
    ranges: [],
    lastTime: null,
    duration: 0,
  });
  const heartbeatRef = useRef({ lastSentAt: 0, inFlight: false, sentSeconds: 0, sentAtThreshold: false });
  // Lección cuyo 90% acaba de confirmar el servidor en esta sesión: su botón
  // «Marcar como completado» aparece con animación.
  const [justUnlockedVideoId, setJustUnlockedVideoId] = useState<string | null>(null);
  // Las respuestas del servidor llegan tarde: se llama siempre a la versión más reciente.
  const unlockRef = useRef<(videoId: string, animate: boolean) => void>(() => {});
  // Cuenta regresiva de los últimos segundos y control de que la lección se
  // complete sola una única vez desde la lectura del reproductor.
  const [autoCountdown, setAutoCountdown] = useState<{ videoId: string; seconds: number } | null>(null);
  const autoFiredRef = useRef<string | null>(null);
  const autoArmedRef = useRef<string | null>(null);
  // Segundos reproducidos de verdad desde que se abrió la lección. Al retomar en el
  // final guardado, YouTube avisa «terminado» sin haber reproducido nada.
  const playedRef = useRef({ seconds: 0, lastTime: -1, duration: 0 });
  const completingRef = useRef<Set<string>>(new Set());
  // Al cambiar de lección se reinicia la cuenta regresiva y el disparo automático.
  useEffect(() => {
    autoFiredRef.current = null;
    autoArmedRef.current = null;
    playedRef.current = { seconds: 0, lastTime: -1, duration: 0 };
    setAutoCountdown(null);
  }, [currentVideo?.id]);

  const persistWatchRanges = (videoId: string, ranges: WatchRanges) => {
    if (!currentUser?.id) return;
    try {
      localStorage.setItem(getVideoRangesKey(currentUser.id, videoId), JSON.stringify(ranges));
    } catch {
      // Sin almacenamiento local el progreso sigue llegando al servidor.
    }
  };

  // Restaurar estado de video visto desde persistencia y del servidor
  useEffect(() => {
    if (!currentVideo?.id || !currentUser?.id) return;
    const videoId = currentVideo.id;
    const userId = currentUser.id;

    if (localStorage.getItem(getVideoWatchedKey(userId, videoId)) === 'true') {
      setWatchedVideos((prev) => (prev[videoId] ? prev : { ...prev, [videoId]: true }));
    }

    let localRanges: WatchRanges = [];
    try {
      localRanges = parseWatchRanges(localStorage.getItem(getVideoRangesKey(userId, videoId)));
    } catch {
      localRanges = [];
    }
    watchRangesRef.current = { videoId, ranges: localRanges, lastTime: null, duration: 0 };
    heartbeatRef.current = { lastSentAt: 0, inFlight: false, sentSeconds: 0, sentAtThreshold: false };

    if (!supportsPlaybackTracking(currentVideo)) return;

    let cancelled = false;
    api
      .getWatchStatus(videoId)
      .then((status) => {
        const state = watchRangesRef.current;
        if (cancelled || state.videoId !== videoId || !status.tracked) return;
        // El progreso sigue al alumno entre dispositivos.
        state.ranges = (status.ranges || []).reduce(
          (acc, [start, end]) => addWatchedSegment(acc, start, end),
          state.ranges,
        );
        heartbeatRef.current.sentSeconds = Math.max(heartbeatRef.current.sentSeconds, status.watchedSeconds || 0);
        persistWatchRanges(videoId, state.ranges);
        // Ya lo había visto antes: el botón queda habilitado, sin animación.
        if (status.unlocked) unlockRef.current(videoId, false);
      })
      .catch(() => {
        // Sin respuesta se sigue midiendo en local y se reintenta con el siguiente envío.
      });

    // Último envío si quedó algo sin mandar (cambio de lección o cierre de pestaña).
    const flush = () => {
      const state = watchRangesRef.current;
      if (state.videoId !== videoId) return;
      const seconds = watchedSeconds(state.ranges);
      if (seconds <= heartbeatRef.current.sentSeconds) return;
      heartbeatRef.current.sentSeconds = seconds;
      api.sendWatchHeartbeat(videoId, state.ranges, Number.isFinite(state.duration) ? state.duration : 0).catch(() => {});
    };
    window.addEventListener('pagehide', flush);

    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [currentVideo?.id, currentUser?.id]);

  // Segundo exacto donde el alumno dejó el video para no perder su progreso
  const savedVideoTime = useMemo(() => {
    if (!currentVideo?.id || !currentUser?.id) return 0;
    const val = Number(localStorage.getItem(getVideoTimeKey(currentUser.id, currentVideo.id)));
    return val > 3 ? Math.floor(val) : 0;
  }, [currentVideo?.id, currentUser?.id]);

  /** La lección abierta es la última de su módulo y el examen sigue sin aprobarse. */
  const examenPendienteTrasLeccion = () => {
    const modulo = course.modules[activeModuleIndex];
    return Boolean(
      modulo &&
        activeVideoIndex >= (modulo.videos?.length || 1) - 1 &&
        pluginManager.isEnabled('interactive-quizzes') &&
        getModuleQuestionCount(modulo.id) > 0 &&
        !quizzesPluginEngine.getUserAttempt(currentUser.id, modulo.id)?.passed,
    );
  };

  // Avanza a la lección siguiente tras completar la actual. En el visor modal
  // (Ruta Cósmica) se notifica el avance o se cierra; fuera de él se abre la siguiente.
  const advanceAfterCompletion = (completedMap: Record<string, boolean>) => {
    // Tras la última lección de un módulo con examen pendiente, la siguiente
    // «lección» es el examen: se abre ahí mismo, sin cerrar el visor.
    if (examenPendienteTrasLeccion()) {
      abrirExamen(activeModuleIndex);
      return;
    }
    const target = stepLesson(course, { moduleIndex: activeModuleIndex, videoIndex: activeVideoIndex }, 1);
    const locksAfterMarking = moduleLockStates(course, completedMap, isQuizGateOpen);
    const nextTarget = target && isModuleOpen(locksAfterMarking, target.moduleIndex) ? target : null;

    // Se notifica el avance a la lección siguiente y se cierra el visor
    // para que el alumno pueda contemplar cómo el orbe celestial viaja
    // y entra con su estela cósmica en la siguiente misión, desplegándose automáticamente al llegar.
    if (isModal && onCloseModal) {
      if (onLessonCompletedAndAdvance) {
        onLessonCompletedAndAdvance(nextTarget);
      } else {
        setTimeout(() => {
          onCloseModal();
        }, 350);
      }
      return;
    }

    if (nextTarget) {
      openLesson(nextTarget.moduleIndex, nextTarget.videoIndex);
    }
  };

  // El progreso solo avanza: aquí se completa una lección y nunca se desmarca.
  // Una ya completada no se toca, y un candado evita que varios clics o el
  // completado automático lancen dos peticiones a la vez.
  const completeLesson = async (
    videoId: string,
    forceWatchBypass = false,
    { advance = true }: { advance?: boolean } = {},
  ): Promise<boolean> => {
    if (completedVideos[videoId] || completingRef.current.has(videoId)) return false;
    completingRef.current.add(videoId);
    try {
      return await runCompleteLesson(videoId, forceWatchBypass, advance);
    } finally {
      completingRef.current.delete(videoId);
    }
  };

  const runCompleteLesson = async (
    videoId: string,
    forceWatchBypass: boolean,
    advance: boolean,
  ): Promise<boolean> => {
    // Al interactuar con el progreso, asegurar que la selección del usuario
    // quede fija y no sea sobrescrita por el useEffect de auto-resumen.
    setPickedByUser(true);

    // Validación estricta: para marcar una misión como completada el usuario DEBE
    // haber visto el video hasta el final y completado el examen si lo exige
    if (!forceWatchBypass) {
      const targetLessonIndex = lessons.findIndex((l) => l.videoId === videoId);
      const hasCompletedAfter =
        targetLessonIndex !== -1 &&
        lessons.slice(targetLessonIndex + 1).some((l) => Boolean(completedVideos[l.videoId]));

      // Determinar si el video destino admite telemetría interactiva de reproducción
      const targetLesson = targetLessonIndex !== -1 ? lessons[targetLessonIndex] : null;
      const targetVideo = targetLesson
        ? course.modules[targetLesson.moduleIndex]?.videos[targetLesson.videoIndex]
        : (currentVideo?.id === videoId ? currentVideo : null);

      const requiresTracking = supportsPlaybackTracking(targetVideo);

      const isWatched =
        !requiresTracking ||
        watchedVideos[videoId] ||
        completedVideos[videoId] ||
        hasCompletedAfter ||
        localStorage.getItem(getVideoWatchedKey(currentUser.id, videoId)) === 'true';

      if (!isWatched) {
        setProgressError(t('paraCompletarEstaMisionDebesVerAlMenosEl', 'Para completar esta misión debes ver al menos el 90% del video, sin adelantarlo.'));
        return false;
      }

    }

    localStorage.setItem(getVideoWatchedKey(currentUser.id, videoId), 'true');
    setWatchedVideos((prev) => ({ ...prev, [videoId]: true }));

    const newCompletedMap = { ...completedVideos, [videoId]: true };
    const previousCompleted = completedVideos;
    setProgressError(null);
    setCompletedVideos(newCompletedMap);

    try {
      const res = await api.toggleProgress(videoId, true);
      if (res.certificate) {
        setCertificate(res.certificate);
      }

      if (onProgressChange) {
        onProgressChange(newCompletedMap);
      }

      if (currentVideo) {
        // Trigger Plugin Hook for Lesson Complete
        pluginManager.onLessonComplete(currentUser, currentVideo);

        // Check if course reached 100% completion
        const completedCount = countCompleted(course, newCompletedMap);
        if (totalCourseVideos > 0 && completedCount === totalCourseVideos) {
          pluginManager.onCourseComplete(currentUser, course);
        }

        // Con `advance: false` el alumno se queda en el video; por defecto pasa a la siguiente lección.
        if (advance && ((isModal && onCloseModal) || videoId === currentVideo.id)) {
          advanceAfterCompletion(newCompletedMap);
        }
      }
      return true;
    } catch (error) {
      console.error('Error al guardar el progreso de la lección:', error);
      setCompletedVideos(previousCompleted);
      const code = (error as { code?: string } | null)?.code;
      setProgressError(
        code === 'WATCH_REQUIRED'
          ? (error as Error).message
          : t('noSePudoGuardarLaClaseComoTerminada', 'No se pudo guardar la clase como terminada. Revisa tu conexión e inténtalo otra vez.'),
      );
      return false;
    }
  };

  // El servidor confirmó el 90% visto de forma limpia: se habilita el botón
  // «Marcar como completado» y es el alumno quien completa la lección. Nunca se
  // habilita con la cuenta local.
  const unlockAfterCleanWatch = (videoId: string, animate: boolean) => {
    const alreadyWatched = Boolean(watchedVideos[videoId]);
    setWatchedVideos((prev) => (prev[videoId] ? prev : { ...prev, [videoId]: true }));
    if (currentUser?.id) localStorage.setItem(getVideoWatchedKey(currentUser.id, videoId), 'true');
    if (animate && !alreadyWatched && !completedVideos[videoId]) setJustUnlockedVideoId(videoId);
    // El video ya terminó y faltaba la confirmación del servidor: se completa ahora.
    if (autoArmedRef.current === videoId) autoCompleteLesson(videoId);
  };

  // Completa la lección sin que el alumno pulse nada. Solo actúa si el servidor
  // ya confirmó el 90% visto (marca local) y, en la última lección del módulo,
  // si el examen está aprobado; nunca muestra errores por no cumplir.
  const autoCompleteLesson = (videoId: string) => {
    if (!currentUser?.id || completedVideos[videoId]) return;
    if (localStorage.getItem(getVideoWatchedKey(currentUser.id, videoId)) !== 'true') return;
    void completeLesson(videoId);
  };
  unlockRef.current = unlockAfterCleanWatch;

  const sendHeartbeat = async (videoId: string) => {
    const state = watchRangesRef.current;
    const hb = heartbeatRef.current;
    if (state.videoId !== videoId || hb.inFlight) return;
    hb.inFlight = true;
    hb.lastSentAt = Date.now();
    const ranges = state.ranges;
    const seconds = watchedSeconds(ranges);
    try {
      // Un stream sin duración llega como Infinity: se manda 0 y el servidor
      // usa la duración que tenga (metadatos de Drive o YouTube).
      const status = await api.sendWatchHeartbeat(videoId, ranges, Number.isFinite(state.duration) ? state.duration : 0);
      if (status.accepted) hb.sentSeconds = Math.max(hb.sentSeconds, seconds);
      if (status.tracked && status.unlocked) unlockRef.current(videoId, true);
    } catch {
      // Se reintenta en el siguiente envío.
    } finally {
      hb.inFlight = false;
    }
  };

  // Lectura del reproductor (varias por segundo mientras reproduce).
  const handlePlayerTick = (time: number, duration: number) => {
    if (selectedMeetingPlayback || !currentVideo || !currentUser?.id) return;
    const videoId = currentVideo.id;
    const played = playedRef.current;
    const advanced = played.lastTime >= 0 ? time - played.lastTime : 0;
    if (advanced > 0 && advanced <= 2) played.seconds += advanced;
    played.lastTime = time;
    if (Number.isFinite(duration) && duration > 0) played.duration = duration;
    if (time > 0) {
      localStorage.setItem(getVideoTimeKey(currentUser.id, videoId), String(Math.floor(time)));
    }
    if (!supportsPlaybackTracking(currentVideo)) return;

    const state = watchRangesRef.current;
    if (state.videoId !== videoId) return;
    if (Number.isFinite(duration) && duration > 0) state.duration = duration;

    const before = watchedSeconds(state.ranges);
    state.ranges = registerPlaybackTick(state.ranges, state.lastTime, time);
    state.lastTime = time;
    const after = watchedSeconds(state.ranges);
    const fraction = watchedFraction(state.ranges, state.duration);
    if (after !== before) persistWatchRanges(videoId, state.ranges);

    // Cuenta regresiva de los últimos segundos: solo si, viendo lo que queda,
    // la lección llegará al 90% (quien adelantó el video no la completa sola).
    const remaining = state.duration - time;
    const willQualify =
      state.duration > 0 && Number.isFinite(remaining) && fraction + Math.max(remaining, 0) / state.duration >= WATCH_THRESHOLD;
    if (!completedVideos[videoId] && willQualify && remaining > 0 && remaining <= AUTO_COMPLETE_SECONDS) {
      const seconds = Math.ceil(remaining);
      setAutoCountdown((prev) => (prev && prev.videoId === videoId && prev.seconds === seconds ? prev : { videoId, seconds }));
    } else {
      setAutoCountdown((prev) => (prev ? null : prev));
    }
    if (willQualify && remaining <= 0.5 && autoFiredRef.current !== videoId) {
      autoFiredRef.current = videoId;
      autoCompleteLesson(videoId);
    }

    const hb = heartbeatRef.current;
    if (hb.inFlight) return;
    const reachedLocally = fraction >= WATCH_THRESHOLD;
    const pending = after > hb.sentSeconds || hb.lastSentAt === 0;
    if (reachedLocally && !hb.sentAtThreshold) {
      // Una vez de inmediato al alcanzar el 90% local.
      hb.sentAtThreshold = true;
      void sendHeartbeat(videoId);
    } else if (pending && Date.now() - hb.lastSentAt >= 15000) {
      void sendHeartbeat(videoId);
    }
  };

  const handlePlayerEnded = async () => {
    if (selectedMeetingPlayback || !currentVideo) return;
    setAutoCountdown(null);
    // Lección ya completada que se vuelve a ver: al terminar también sigue el examen pendiente.
    if (completedVideos[currentVideo.id] && !completingRef.current.has(currentVideo.id)) {
      const { seconds, duration } = playedRef.current;
      const reallyPlayed = seconds >= Math.min(2, duration > 0 ? duration / 2 : 2);
      if (reallyPlayed && examenPendienteTrasLeccion()) abrirExamen(activeModuleIndex);
      return;
    }
    if (!supportsPlaybackTracking(currentVideo)) return;
    // Último envío al terminar: si con él llega al 90%, la lección se completa
    // sola; si la confirmación del servidor llega después, unlockAfterCleanWatch
    // la completa al recibirla.
    autoArmedRef.current = currentVideo.id;
    await sendHeartbeat(currentVideo.id);
    autoCompleteLesson(currentVideo.id);
  };

  // Detección automática al terminar el video (protocolo postMessage del IFrame API de YouTube / Vimeo / <video>)
  useEffect(() => {
    if (!currentVideo?.id) return;

    // YouTube solo envía `duration` en initialDelivery; los infoDelivery posteriores traen
    // únicamente los campos que cambian (p. ej. solo currentTime). Se cachean aquí.
    let knownDuration = 0;
    let knownTime = 0;
    let connected = false;

    const getPlayerWindow = () =>
      (document.getElementById('docentos-video-iframe') as HTMLIFrameElement | null)?.contentWindow || null;

    const markWatched = () => {
      setWatchedVideos((prev) => (prev[currentVideo.id] ? prev : { ...prev, [currentVideo.id]: true }));
      if (currentUser?.id) {
        localStorage.setItem(getVideoWatchedKey(currentUser.id, currentVideo.id), 'true');
      }
    };

    const handleWindowMessage = (event: MessageEvent) => {
      // Aceptar mensajes del reproductor de la lección o dominios de video soportados
      const playerWin = getPlayerWindow();
      const isKnownVideoOrigin =
        event.origin.includes('youtube.com') ||
        event.origin.includes('youtube-nocookie.com') ||
        event.origin.includes('vimeo.com') ||
        event.origin.includes('loom.com');

      if (!isKnownVideoOrigin && (!playerWin || event.source !== playerWin)) return;

      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      connected = true;

      // --- YouTube ---
      // playerState: -1 sin iniciar, 0 terminado, 1 reproduciendo, 2 pausa, 3 buffering, 5 en cola
      let playerState: unknown;
      if (data.event === 'onStateChange') {
        playerState = data.info;
      } else if ((data.event === 'infoDelivery' || data.event === 'initialDelivery') && data.info && typeof data.info === 'object') {
        if (typeof data.info.duration === 'number' && data.info.duration > 0) knownDuration = data.info.duration;
        if (typeof data.info.currentTime === 'number') knownTime = data.info.currentTime;
        if (data.info.playerState !== undefined) {
          playerState = data.info.playerState;
        }
      }

      // --- Vimeo ---
      if (data.event === 'finish' || data.event === 'ended') playerState = 0;
      if (data.event === 'timeupdate' && data.data) {
        if (typeof data.data.duration === 'number') knownDuration = data.data.duration;
        if (typeof data.data.seconds === 'number') knownTime = data.data.seconds;
      }

      // Persistir el segundo donde el alumno va viendo el video
      if (knownTime > 0 && currentUser?.id) {
        localStorage.setItem(getVideoTimeKey(currentUser.id, currentVideo.id), String(Math.floor(knownTime)));
      }

      const reachedEnd =
        knownDuration > 0 &&
        (knownTime >= knownDuration - 3 || (knownDuration > 30 && knownTime >= knownDuration * 0.95));
      // YouTube y Drive se miden por tramos (handlePlayerTick). Este atajo queda
      // solo para Vimeo, que todavía no tiene medición.
      if (event.origin.includes('vimeo.com') && (playerState === 0 || playerState === '0' || reachedEnd)) {
        markWatched();
      }
    };

    window.addEventListener('message', handleWindowMessage);

    // Handshake del IFrame API de YouTube y Vimeo
    // Se repite hasta que el reproductor responde y luego se reafirma la suscripción.
    const sendHandshake = () => {
      const win = getPlayerWindow();
      if (!win) return;
      try {
        win.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*');
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: 1 }),
          '*',
        );
        win.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: 1, channel: 'widget' }),
          '*',
        );
        // Vimeo Player API
        win.postMessage(JSON.stringify({ method: 'addEventListener', value: 'finish' }), '*');
        win.postMessage(JSON.stringify({ method: 'addEventListener', value: 'timeupdate' }), '*');
      } catch {
        // Ignorar restricciones cross-origin
      }
    };

    sendHandshake();
    let tick = 0;
    const handshakeInterval = setInterval(() => {
      tick++;
      // Antes de conectar: cada segundo. Después: cada 5 s por si el iframe se recarga.
      if (!connected || tick % 5 === 0) sendHandshake();
    }, 1000);
    const iframeEl = document.getElementById('docentos-video-iframe');
    const handleIframeLoad = () => {
      connected = false;
      knownDuration = 0;
      knownTime = 0;
      sendHandshake();
    };
    iframeEl?.addEventListener('load', handleIframeLoad);

    // El <video> nativo (Drive) se mide en handlePlayerTick. Aquí solo se guarda la posición.
    const videoEl = document.querySelector('video');
    const handleNativeTimeUpdate = () => {
      if (!videoEl || !currentVideo) return;
      if (videoEl.currentTime > 0) {
        localStorage.setItem(getVideoTimeKey(currentUser.id, currentVideo.id), String(Math.floor(videoEl.currentTime)));
      }
    };

    if (videoEl) {
      if (savedVideoTime > 3 && videoEl.currentTime === 0) {
        videoEl.currentTime = savedVideoTime;
      }
      videoEl.addEventListener('timeupdate', handleNativeTimeUpdate);
    }

    return () => {
      window.removeEventListener('message', handleWindowMessage);
      clearInterval(handshakeInterval);
      iframeEl?.removeEventListener('load', handleIframeLoad);
      if (videoEl) {
        videoEl.removeEventListener('timeupdate', handleNativeTimeUpdate);
      }
    };
  }, [currentVideo?.id, currentUser?.id, savedVideoTime]);

  const filteredComments = filterMentorOnly
    ? comments.filter((c) => c.isMentorResponse || (c.replies && c.replies.some((r) => r.isMentorResponse)))
    : comments;

  // La fuente que se reproduce: priorizar URL directa autorizada y reanudar tiempo donde se quedó
  const videoSource = useMemo(() => {
    if (selectedMeetingPlayback) {
      return parseVideoSource(selectedMeetingPlayback.recordingUrl || selectedMeetingPlayback.meetingUrl);
    }
    if (!currentVideo) return null;

    let directUrl: string;
    const isDrive = isDriveVideo(currentVideo);

    const resolved = resolvedPlaybackUrls[currentVideo.id];
    if (resolved) {
      directUrl = resolved;
      if (isDrive) {
        initialMountedUrlsRef.current[currentVideo.id] = resolved;
      }
    } else if (isDrive && initialMountedUrlsRef.current[currentVideo.id] && !initialMountedUrlsRef.current[currentVideo.id].startsWith('/api/')) {
      directUrl = initialMountedUrlsRef.current[currentVideo.id];
    } else {
      directUrl =
        (currentVideo.embedUrl && !currentVideo.embedUrl.startsWith('/api/') ? currentVideo.embedUrl : undefined) ||
        (currentVideo.driveFileId ? `https://drive.google.com/file/d/${currentVideo.driveFileId}/preview` : undefined) ||
        currentVideo.playbackUrl;
    }

    const preferredProvider: VideoProvider | undefined =
      (currentVideo.provider as VideoProvider) ||
      (currentVideo.source === 'YOUTUBE' ? 'youtube' : undefined);
    const parsed = parseVideoSource(directUrl, preferredProvider);
    if (parsed && parsed.provider === 'youtube' && savedVideoTime > 3) {
      if (!parsed.embedUrl.includes('start=')) {
        parsed.embedUrl += `&start=${savedVideoTime}`;
      }
    }
    return parsed;
  }, [selectedMeetingPlayback, currentVideo, savedVideoTime, resolvedPlaybackUrls]);

  const providerLabel = selectedMeetingPlayback
    ? 'Grabación Asincrónica'
    : currentVideo
      ? SOURCE_LABELS[currentVideo.source || ''] ||
      PROVIDER_LABELS[currentVideo.provider || parseVideoSource(currentVideo.embedUrl || currentVideo.driveFileId || '').provider] ||
      'Video'
      : 'Video';

  // Última barrera: aunque alguna respuesta traiga un certificado de otro
  // curso, de aquí no pasa a la pantalla.
  const courseCertificate = certificateForCourse(certificate, course.id);

  const isCurrentCompleted = Boolean(currentVideo && completedVideos[currentVideo.id]);
  const showsPlayer = hasAccess && (Boolean(currentVideo) || Boolean(selectedMeetingPlayback));

  // Una lección completada nunca se desmarca; `hasSubsequentCompleted` solo sirve
  // para dar por vista una lección que el alumno ya superó (tiene otras después).
  const hasSubsequentCompleted = Boolean(
    currentLessonIndex !== -1 &&
    lessons.slice(currentLessonIndex + 1).some((l) => Boolean(completedVideos[l.videoId]))
  );

  // Validación estricta para desbloquear la misión:
  // 1. Debe haber visto el video completo (detectado automáticamente o persistido, o si ya tiene misiones posteriores completadas).
  //    En lecciones de Google Drive o reproductores sin telemetría interactiva cross-origin, no se bloquea al usuario.
  // 2. Si la lección es la última del módulo y el módulo tiene cuestionario interactivo, debe haberlo aprobado.
  const currentSupportsTracking = supportsPlaybackTracking(currentVideo);
  const isVideoWatched = Boolean(
    !currentSupportsTracking ||
    (currentVideo && (watchedVideos[currentVideo.id] || completedVideos[currentVideo.id])) ||
    (currentVideo && currentUser?.id && localStorage.getItem(getVideoWatchedKey(currentUser.id, currentVideo.id)) === 'true') ||
    hasSubsequentCompleted
  );
  // El examen es su propia lección (después de la última del módulo): completar
  // una lección solo depende de haber visto el video. El examen aprobado es lo
  // que abre el módulo siguiente y el certificado.
  const canCompleteLesson = isVideoWatched;
  const lessonLockedReason: 'video' | 'quiz' = 'video';
  const examenActivo =
    examenModuleIndex !== null &&
    hasAccess &&
    pluginManager.isEnabled('interactive-quizzes') &&
    Boolean(course.modules[examenModuleIndex]);
  const moduloDelExamen = examenModuleIndex !== null ? course.modules[examenModuleIndex] : undefined;
  const showsCertificate =
    hasAccess && pluginManager.isEnabled('pdf-certificates') && (courseProgressPct === 100 || Boolean(courseCertificate));
  // El examen ya no vive aquí abajo: lo único que queda bajo el video es el
  // diploma, y sin él esta fila no se monta para no dejar una banda vacía.
  const showsExtras = !hideCertificate && showsCertificate;

  // Live and synchronous meetings calculation
  const activeLiveMeeting = useMemo(() => {
    // Si el video actual está configurado directamente como clase en vivo sincrónica
    if (currentVideo?.isLive && (currentVideo.meetingType === 'meet' || currentVideo.meetingType === 'jitsi')) {
      return {
        id: currentVideo.id,
        title: currentVideo.title,
        description: currentVideo.description,
        meetingType: currentVideo.meetingType,
        meetingUrl: currentVideo.meetingUrl || currentVideo.embedUrl || '',
        isLive: true,
        scheduledAt: currentVideo.scheduledAt || new Date().toISOString(),
      };
    }
    // Buscar si hay alguna reunión en vivo asociada a este curso
    const liveMeeting = courseMeetings.find((m) => m.isLive && (m.meetingType === 'meet' || m.meetingType === 'jitsi'));
    return liveMeeting || null;
  }, [courseMeetings, currentVideo]);

  const upcomingMeeting = useMemo(() => {
    if (activeLiveMeeting) return null;
    return courseMeetings.find((m) => !m.isLive && m.meetingType !== 'async_record');
  }, [courseMeetings, activeLiveMeeting]);

  const viewerBody = (
    <>
      {progressError && (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-meta text-danger lg:mx-0"
        >
          <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{progressError}</span>
        </div>
      )}

      {/* Ruta y cambio de curso. Sin esta fila, entrar en un curso encerraba
          al alumno dentro de él. Se oculta en modo modal */}
      {!isModal && (
        <div className="flex items-center gap-2 px-4 py-3 lg:px-0 lg:pt-0">
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-meta text-ink-muted transition-colors hover:text-ink"
            >
              <Home aria-hidden className="h-3.5 w-3.5" />
              {t('inicio', 'Inicio')}
            </button>
          )}
          {onGoHome && <span aria-hidden className="text-ink-faint">/</span>}

          {onBackToPath && (
            <>
              <button
                type="button"
                onClick={onBackToPath}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-cyan/10 dark:bg-brand-cyan/20 px-3 py-1.5 text-xs font-bold text-brand-cyan dark:text-brand-cyan border border-brand-cyan/20 hover:bg-brand-cyan/25 active:scale-95 transition-[color,background-color,border-color,opacity,transform] shadow-sm"
              >
                <Compass aria-hidden className="h-3.5 w-3.5" />
                <span>{t('volverALaRuta', 'Volver a la Ruta')}</span>
              </button>
              <span aria-hidden className="text-ink-faint">/</span>
            </>
          )}

          {switchable.length > 1 && onSelectCourse ? (
            <select
              value={course.id}
              onChange={(event) => {
                const selected = switchable.find((item) => item.id === event.target.value);
                if (selected) onSelectCourse(selected);
              }}
              aria-label={t('cambiarDeCurso', 'Cambiar de curso')}
              className="min-w-0 max-w-[24rem] truncate rounded-lg bg-transparent px-1.5 py-1.5 text-meta font-medium text-ink hover:bg-raised focus:outline-none"
            >
              {switchable.map((item) => (
                <option key={item.id} value={item.id} className="bg-surface text-ink">
                  {item.title}
                </option>
              ))}
            </select>
          ) : (
            <span className="min-w-0 truncate px-1.5 text-meta font-medium text-ink">{course.title}</span>
          )}
        </div>
      )}

      <div className={`min-w-0 lg:grid lg:gap-6 ${theaterMode ? 'lg:grid-cols-1' : 'lg:grid-cols-12'}`}>

          {/* Columna del reproductor */}
          <div className={`min-w-0 ${theaterMode ? '' : 'lg:col-span-8'}`}>
            {/* El examen ocupa el sitio del reproductor, con su propio scroll
                en escritorio para que la fila no crezca y el temario siga a la
                vista. Verlo debajo del video mientras corría la clase era leer
                las preguntas —y el cronómetro— antes de llegar a ellas. */}
            {examenActivo && moduloDelExamen && (
              <div id="modulo-examen-container" className="px-4 pb-4 lg:max-h-[calc(100dvh-9.5rem)] lg:overflow-y-auto lg:px-0">
                <ModuleQuizCard
                  key={`${moduloDelExamen.id}-examen`}
                  module={moduloDelExamen}
                  courseId={course.id}
                  user={currentUser}
                  onExit={cerrarExamen}
                  onReviewLesson={(lessonId) => {
                    const indice = examenModuleIndex ?? activeModuleIndex;
                    const mod = course.modules[indice];
                    const vidIdx = mod?.videos?.findIndex((v) => v.id === lessonId) ?? -1;
                    if (vidIdx >= 0) {
                      openLesson(indice, vidIdx);
                    } else {
                      cerrarExamen();
                    }
                  }}
                  onContinue={() => {
                    // Aprobado el examen, la ruta sigue: primera lección del módulo
                    // siguiente o, si era el examen final, vuelta a la ruta y al certificado.
                    const indice = examenModuleIndex ?? activeModuleIndex;
                    const siguiente = course.modules.slice(indice + 1).findIndex((m) => (m.videos?.length || 0) > 0);
                    const destino = siguiente >= 0 ? { moduleIndex: indice + 1 + siguiente, videoIndex: 0 } : null;
                    cerrarExamen();
                    if (isModal && onLessonCompletedAndAdvance) {
                      onLessonCompletedAndAdvance(destino);
                    } else if (isModal && onCloseModal && !destino) {
                      onCloseModal();
                    } else if (destino) {
                      openLesson(destino.moduleIndex, destino.videoIndex);
                    }
                  }}
                  onPassed={async (score) => {
                    setQuizPassKey((prev) => prev + 1);
                    // Aprobar no basta para avanzar: la última lección del módulo
                    // también tiene que quedar completada. Antes había que volver
                    // a la clase y pulsar «Marcar como completado»; quien cerraba
                    // la ventana tras ver «¡Aprobado!» se quedaba con el módulo
                    // siguiente y el certificado bloqueados. Se completa aquí, sin
                    // saltar de lección; el servidor sigue exigiendo el 90 % visto.
                    const ultima = moduloDelExamen.videos?.[moduloDelExamen.videos.length - 1];
                    if (ultima && !completedVideos[ultima.id]) {
                      await completeLesson(ultima.id, false, { advance: false });
                    }
                    // Recargar después de guardar: antes, una respuesta anterior
                    // podía pisar el avance recién guardado.
                    void loadUserProgress();
                    onQuizPassed?.(moduloDelExamen.id, score);
                  }}
                />
              </div>
            )}

            {!examenActivo && (
            <>
            {/* Banner Destacado de Clase Sincrónica En Vivo */}
            {hasAccess && activeLiveMeeting && (
              <div className="mb-4 mx-4 lg:mx-0 rounded-2xl border border-line bg-surface p-4 animate-fade-in">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex w-full min-w-0 items-start gap-3.5 sm:w-auto sm:flex-1 sm:items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-ink-soft">
                      <Radio className="h-5 w-5 text-ink-soft" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-danger-light">
                          <span className="h-2 w-2 rounded-full bg-danger-light" />
                          {t('claseEnVivoAhora', 'En vivo ahora')}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {activeLiveMeeting.meetingType === 'jitsi' ? t('jitsiMeet', 'Jitsi Meet') : t('googleMeet', 'Google Meet')}
                        </span>
                      </div>
                      <h2 className="mt-1 text-section font-semibold leading-tight text-ink [overflow-wrap:anywhere]">
                        {activeLiveMeeting.title.replace(/^[^\p{L}\p{N}¿¡]+/u, '')}
                      </h2>
                      {activeLiveMeeting.description && (
                        <p className="mt-0.5 text-meta text-ink-muted [overflow-wrap:anywhere]">
                          {activeLiveMeeting.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <a
                    href={activeLiveMeeting.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-cyan px-3 text-sm font-medium text-on-brand transition-opacity hover:opacity-90 sm:w-40"
                  >
                    <ExternalLink aria-hidden className="h-4 w-4 shrink-0" />
                    {t('viewer.join', 'Unirme ahora')}
                  </a>
                </div>
              </div>
            )}

            {/* Aviso de Próxima Clase Sincrónica Programada */}
            {hasAccess && !activeLiveMeeting && upcomingMeeting && (
              <div className="mb-3 mx-4 lg:mx-0 rounded-xl border border-line bg-card p-3 flex items-center justify-between gap-3 text-meta animate-fade-in">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Calendar className="h-4 w-4 shrink-0 text-ink-muted" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-ink [overflow-wrap:anywhere]">
                      {t('proximaClaseSincronicaTitle', 'Próxima clase sincrónica: {{title}}', { title: upcomingMeeting.title })}
                    </span>
                    <span className="text-micro text-ink-muted">
                      {t('programadaParaVal', 'Programada para {{val}}', { val: new Date(upcomingMeeting.scheduledAt).toLocaleString(dateLocale(), { dateStyle: 'short', timeStyle: 'short' }) })}
                    </span>
                  </div>
                </div>
                <a
                  href={upcomingMeeting.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-raised border border-line hover:border-brand-cyan text-micro font-bold text-ink-soft hover:text-ink transition-colors flex items-center gap-1"
                >
                  <span>{t('verEnlace', 'Ver enlace')}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {hasAccess && currentTtsGuide && (
              <div className="px-4 pb-3 lg:px-0">
                <MentorTTSGuideWidget
                  guide={currentTtsGuide}
                  onRewardEarned={(xp) => {
                    console.log(`Earned ${xp} XP for completing TTS guide!`);
                  }}
                />
              </div>
            )}

            <div
              className={`app-media-surface group relative mx-auto aspect-video w-full overflow-hidden bg-black lg:w-[min(100%,calc((100dvh-7.5rem)*16/9))] lg:rounded-2xl ${
                showsPlayer && hasAccess && dueNpsStage && !selectedMeetingPlayback ? 'min-h-[360px] sm:min-h-0' : ''
              }`}
            >
              {showsPlayer && (currentVideo || selectedMeetingPlayback) ? (
              <DocentOSPlayer
                key={selectedMeetingPlayback ? `meeting-${selectedMeetingPlayback.id}` : `video-${currentVideo?.id}`}
                video={
                  selectedMeetingPlayback
                    ? {
                        id: selectedMeetingPlayback.id,
                        title: selectedMeetingPlayback.title,
                        embedUrl: selectedMeetingPlayback.recordingUrl || selectedMeetingPlayback.meetingUrl,
                        playbackUrl: selectedMeetingPlayback.recordingUrl || selectedMeetingPlayback.meetingUrl,
                        driveFileId: '',
                        mimeType: 'video/mp4',
                        order: 0,
                      }
                    : currentVideo
                }
                title={selectedMeetingPlayback ? selectedMeetingPlayback.title : currentVideo?.title}
                resolvedUrl={currentVideo ? resolvedPlaybackUrls[currentVideo.id] : undefined}
                initialTime={savedVideoTime}
                theaterMode={theaterMode}
                onToggleTheater={() => setTheaterMode(!theaterMode)}
                autoPlay={false}
                interactionLocked={Boolean(hasAccess && dueNpsStage && !selectedMeetingPlayback)}
                onTimeUpdate={handlePlayerTick}
                onEnded={handlePlayerEnded}
                hasNextLesson={Boolean(nextLesson)}
                onNextLesson={() => {
                  if (nextLesson) {
                    setActiveModuleIndex(nextLesson.moduleIndex);
                    setActiveVideoIndex(nextLesson.videoIndex);
                  }
                }}
              />
            ) : hasAccess ? (
                /* Con acceso concedido y sin clase que reproducir, el curso
                   esta vacio o la leccion no tiene video utilizable. Antes
                   estos casos caian en el panel del candado y el alumno leia
                   «requiere acceso» teniendo el acceso: el mensaje mandaba a
                   pagar algo que ya tenia. */
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface px-6 text-center">
                  <ListTree aria-hidden className="h-7 w-7 text-ink-muted" />
                  <div>
                    <h2 className="text-section font-semibold text-ink">
                      {currentVideo ? t('estaClaseTodaviaNoTieneVideo', 'Esta clase todavía no tiene video') : t('esteCursoTodaviaNoTieneClases', 'Este curso todavía no tiene clases')}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-sm text-meta leading-relaxed text-ink-muted">
                      {currentVideo
                        ? t('tuAccesoEstaActivoFaltaEnlazarElVideoDe', 'Tu acceso está activo. Falta enlazar el video de esta clase.')
                        : t('tuAccesoEstaActivoAunNoSeHaPublicado', 'Tu acceso está activo. Aún no se ha publicado ningún módulo en este curso.')}
                    </p>
                  </div>
                </div>
              ) : currentUser?.role === 'MENTEE' ? (
                /* Para usuarios con rol MENTEE: se desactiva el modal de pago y se muestra
                   el contacto de su mentor o del mentor asignado a este curso. */
                <div className="flex h-full flex-col items-center justify-center gap-5 bg-surface px-6 py-8 text-center">
                  <div className="inline-flex items-center justify-center rounded-2xl p-3 text-brand-cyan border border-line shadow-sm">
                    <GraduationCap aria-hidden className="h-8 w-8" />
                  </div>
                  <div className="max-w-md">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-bold text-brand-cyan mb-2">
                      {t('accesoPorMentoria', 'Acceso por Mentoría')}
                    </span>
                    <h2 className="text-section font-bold text-ink sm:text-xl">
                      {t('aunNoTienesAccesoAEsteCurso', 'Aún no tienes acceso a este curso')}
                    </h2>
                    <p className="mt-2 text-meta leading-relaxed text-ink-muted">
                      {t('comoUsuarioConRolDeMenteeLosCursosSe', 'Como usuario con rol de Mentee, los cursos se habilitan directamente a través de tu mentor asignado sin requerir pagos en la plataforma.')}
                    </p>
                  </div>

                  {effectiveMentor ? (
                    <div className="w-full max-w-md rounded-2xl border border-line-subtle bg-canvas/70 p-4 text-left shadow-lg backdrop-blur-sm sm:p-5">
                      <div className="flex items-center gap-3.5">
                        {effectiveMentor.avatarUrl ? (
                          <img
                            src={effectiveMentor.avatarUrl}
                            alt={effectiveMentor.name}
                            className="h-12 w-12 rounded-full border border-line-subtle object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-violet/20 font-bold text-brand-violet border border-brand-violet/30">
                            {effectiveMentor.name ? effectiveMentor.name.charAt(0).toUpperCase() : 'M'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="text-[11px] font-semibold text-brand-cyan">
                            {course.assignedMentor?.id === effectiveMentor.id ? t('tuMentorAsignado', 'Tu mentor asignado') : t('mentorDelCurso', 'Mentor del curso')}
                          </span>
                          <h3 className="truncate text-sm font-bold text-ink">{effectiveMentor.name}</h3>
                          <p className="truncate text-xs text-ink-muted">{effectiveMentor.email}</p>
                        </div>
                      </div>

                      {hasPendingRequest ? (
                        <div className="mt-4 flex flex-col gap-2.5 pt-3 border-t border-line-subtle">
                          <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs text-warning-light">
                            <Clock aria-hidden className="h-4 w-4 shrink-0 text-warning-light mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <p className="font-bold">{t('solicitudEnviadaATuMentor', 'Solicitud enviada a tu mentor')}</p>
                              <p className="text-[11px] font-normal text-warning-light mt-0.5">
                                {t('tuSolicitudEstaEnEsperaDeAprobacionTu', 'Tu solicitud está en espera de aprobación. Tu mentor tiene la notificación en su panel para autorizar tu acceso en 1 clic.')}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-micro text-ink-muted pt-1">
                            <a
                              href={`mailto:${effectiveMentor.email}?subject=${encodeURIComponent(`Seguimiento: Solicitud de acceso al curso ${course.title}`)}&body=${encodeURIComponent(`Hola ${effectiveMentor.name},\n\nSoy ${currentUser.name} (${currentUser.email}). Te envié una solicitud en la plataforma para acceder al curso "${course.title}".\n\n¡Quedo atento!`)}`}
                              className="hover:text-ink transition-colors flex items-center gap-1"
                            >
                              <Mail aria-hidden className="h-3 w-3" />
                              <span>{t('enviarRecordatorioPorCorreo', 'Enviar recordatorio por correo')}</span>
                            </a>
                            <button
                              type="button"
                              onClick={handleCopyEmail}
                              className="hover:text-ink transition-colors flex items-center gap-1 font-mono"
                            >
                              {copiedEmail ? <span className="text-success-light font-bold">{t('copiado', '¡Copiado!')}</span> : <span>{t('copiarCorreo', 'Copiar correo')}</span>}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 flex flex-col gap-2.5 pt-3 border-t border-line-subtle">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={handleRequestAccess}
                              disabled={isRequestingAccess}
                              className="btn-brand-primary flex flex-1 items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold shadow-md disabled:opacity-50 cursor-pointer"
                            >
                              {isRequestingAccess ? (
                                <>
                                  <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
                                  <span>{t('enviandoSolicitud', 'Enviando solicitud...')}</span>
                                </>
                              ) : (
                                <>
                                  <Send aria-hidden className="h-3.5 w-3.5" />
                                  <span>{t('solicitarAccesoAMiMentor', 'Solicitar acceso a mi mentor')}</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={handleCopyEmail}
                              className="flex items-center justify-center gap-1.5 rounded-lg border border-line-subtle bg-surface px-3 py-2.5 text-xs font-medium text-ink hover:bg-canvas transition-colors cursor-pointer"
                              title={t('copiarCorreoElectronico', 'Copiar correo electrónico')}
                            >
                              {copiedEmail ? (
                                <>
                                  <Check aria-hidden className="h-3.5 w-3.5 text-success-light" />
                                  <span className="text-success-light font-semibold">{t('copiado', '¡Copiado!')}</span>
                                </>
                              ) : (
                                <>
                                  <Copy aria-hidden className="h-3.5 w-3.5 text-ink-muted" />
                                  <span>{t('copiarCorreo', 'Copiar correo')}</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-[11px] text-ink-muted text-center">
                            {t('solicitudInternaMentorLaAutoriceDesdePanel', 'Envía una solicitud interna en 1 clic para que tu mentor la autorice desde su panel.')}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full max-w-md rounded-2xl border border-line-subtle bg-canvas/70 p-4 text-center shadow-lg backdrop-blur-sm sm:p-5">
                      <p className="text-xs text-ink-muted mb-3">
                        {t('ponteEnContactoConLaCoordinacion', 'Ponte en contacto con la coordinación académica o envía una solicitud para que habiliten este curso en tu perfil.')}
                      </p>
                      {hasPendingRequest ? (
                        <div className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 p-2.5 text-xs font-semibold text-warning-light">
                          <Clock aria-hidden className="h-4 w-4 text-warning-light" />
                          <span>{t('solicitudDeAccesoEnviadaEnEspera', 'Solicitud de acceso enviada • En espera')}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleRequestAccess}
                          disabled={isRequestingAccess}
                          className="btn-brand-primary inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold shadow-md disabled:opacity-50 cursor-pointer"
                        >
                          {isRequestingAccess ? (
                            <>
                              <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
                              <span>{t('enviandoSolicitud', 'Enviando solicitud...')}</span>
                            </>
                          ) : (
                            <>
                              <Send aria-hidden className="h-3.5 w-3.5" />
                              <span>{t('solicitarAccesoAlCurso', 'Solicitar acceso al curso')}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface px-6 text-center">
                  <Lock aria-hidden className="h-7 w-7 text-ink-muted" />
                  <div>
                    <h2 className="text-section font-semibold text-ink">{t('estaClaseRequiereAcceso', 'Esta clase requiere acceso')}</h2>
                    <p className="mx-auto mt-1.5 max-w-sm text-meta leading-relaxed text-ink-muted">
                      {t('conElCursoActivoSeAbrenLosVideosLasNotas', 'Con el curso activo se abren los videos, las notas y la mentoría.')}
                    </p>
                  </div>
                  <button type="button" onClick={onOpenPaywall} className="btn-brand-primary px-5 py-2.5 text-meta">
                    {t('verOpcionesDeAcceso', 'Ver opciones de acceso')}
                  </button>
                </div>
              )}

              {/* Salida del modo cine sobre el propio video */}
              {showsPlayer && theaterMode && (
                <button
                  type="button"
                  onClick={() => setTheaterMode(false)}
                  className="pointer-events-auto absolute top-3 right-3 hidden items-center gap-1.5 rounded-lg bg-black/70 border border-white/15 px-3 py-2 text-meta text-white opacity-0 backdrop-blur-sm transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-black/85 lg:flex"
                >
                  <Minimize2 aria-hidden className="h-4 w-4" />
                  {t('salirDelModoCine', 'Salir del modo cine')}
                </button>
              )}

              {/* Encuesta NPS integrada dentro del reproductor */}
              {showsPlayer && hasAccess && dueNpsStage && !selectedMeetingPlayback && (
                <CourseNpsSurveyCard
                  courseId={course.id}
                  stage={dueNpsStage}
                  onCompleted={handleNpsStageUpdated}
                  onDismissed={handleNpsStageUpdated}
                />
              )}

              {/* Avanzar sin salir del video (solo en modo lecciones estándar) */}
              {showsPlayer && !selectedMeetingPlayback && !dueNpsStage && (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 justify-between px-3 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 lg:flex">
                  {previousLesson ? (
                    <button
                      type="button"
                      onClick={() => goToLesson(previousLesson.moduleIndex, previousLesson.videoIndex)}
                      aria-label={t('viewer.previousLesson', 'Lección anterior')}
                      className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-black/65 border border-white/15 text-white backdrop-blur-sm transition-colors hover:bg-black/85"
                    >
                      <ChevronLeft aria-hidden className="h-5 w-5" />
                    </button>
                  ) : (
                    <span />
                  )}
                  {nextLesson ? (
                    <button
                      type="button"
                      onClick={() => goToLesson(nextLesson.moduleIndex, nextLesson.videoIndex)}
                      aria-label={t('viewer.nextLesson', 'Lección siguiente')}
                      className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-black/65 border border-white/15 text-white backdrop-blur-sm transition-colors hover:bg-black/85"
                    >
                      <ChevronRight aria-hidden className="h-5 w-5" />
                    </button>
                  ) : nextLessonLocked ? (
                    <button
                      type="button"
                      aria-disabled="true"
                      onClick={() => setProgressError(LOCKED_NEXT_MESSAGE)}
                      aria-label={t('leccionSiguienteBloqueadaCompletaEsta', 'Lección siguiente bloqueada: completa esta lección para continuar')}
                      title={t('completaEstaLeccionParaContinuar', 'Completa esta lección para continuar')}
                      className="pointer-events-auto flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-full bg-black/50 border border-white/10 text-zinc-400 backdrop-blur-sm"
                    >
                      <Lock aria-hidden className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            {/* Barra de información de la lección o de la sesión asincrónica */}
            {selectedMeetingPlayback ? (
              <div className="mt-3 mx-4 lg:mx-0 rounded-2xl border border-success/40 bg-[#0a1210] p-4 text-meta shadow-xl animate-fade-in">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success/20 text-success-light border border-success/30">
                      <PlaySquare className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-2.5 py-0.5 text-micro font-bold text-success-light border border-success/30">
                          <PlaySquare className="h-3 w-3" />
                          {t('viewer.asyncRecording', 'Grabación Asincrónica')}
                        </span>
                        <span className="text-micro text-ink-muted font-medium">
                          {new Date(selectedMeetingPlayback.scheduledAt).toLocaleDateString(dateLocale(), { dateStyle: 'medium' })}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-ink [overflow-wrap:anywhere]">
                        {selectedMeetingPlayback.title}
                      </h3>
                      {selectedMeetingPlayback.description && (
                        <p className="mt-0.5 text-xs text-ink-soft [overflow-wrap:anywhere]">
                          {selectedMeetingPlayback.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <a
                      href={selectedMeetingPlayback.recordingUrl || selectedMeetingPlayback.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-raised hover:bg-elevated border border-line text-xs font-semibold text-ink-soft hover:text-ink flex items-center gap-1.5 transition-colors"
                    >
                      <span>{t('viewer.openExternalLink', 'Abrir enlace externo')}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedMeetingPlayback(null)}
                      className="btn-brand-primary px-3.5 py-1.5 rounded-lg text-xs font-bold"
                    >
                      {t('viewer.backToSyllabus', 'Volver al Temario')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {currentVideo && (
                  <MobileLessonBar
                    lessonNumber={currentLessonIndex + 1}
                    totalLessons={lessons.length}
                    hasPrevious={Boolean(previousLesson)}
                    hasNext={Boolean(nextLesson)}
                    isCompleted={isCurrentCompleted}
                    canComplete={canCompleteLesson}
                    lockedReason={lessonLockedReason}
                    highlightComplete={justUnlockedVideoId === currentVideo.id && !isCurrentCompleted}
                    autoCompleteIn={!isCurrentCompleted && autoCountdown?.videoId === currentVideo.id ? autoCountdown.seconds : null}
                    onPrevious={() => previousLesson && goToLesson(previousLesson.moduleIndex, previousLesson.videoIndex)}
                    onNext={() => nextLesson && goToLesson(nextLesson.moduleIndex, nextLesson.videoIndex)}
                    onToggleComplete={() => completeLesson(currentVideo.id)}
                  />
                )}

                {currentVideo && (
                  <LessonMetaBar
                    lessonTitle={currentVideo.title}
                    moduleTitle={currentModule?.title || ''}
                    moduleIndex={activeModuleIndex}
                    providerLabel={providerLabel}
                    lessonNumber={currentLessonIndex + 1}
                    totalLessons={lessons.length}
                    isCompleted={isCurrentCompleted}
                    canComplete={canCompleteLesson}
                    lockedReason={lessonLockedReason}
                    highlightComplete={justUnlockedVideoId === currentVideo.id && !isCurrentCompleted}
                    autoCompleteIn={!isCurrentCompleted && autoCountdown?.videoId === currentVideo.id ? autoCountdown.seconds : null}
                    onToggleComplete={() => completeLesson(currentVideo.id)}
                    playbackUrl={showsPlayer ? (resolvedPlaybackUrls[currentVideo.id] || currentVideo.playbackUrl || videoSource?.originalUrl || (videoSource?.videoId ? `https://www.youtube.com/watch?v=${videoSource.videoId}` : undefined)) : undefined}
                    isLive={Boolean(currentVideo.isLive || (activeLiveMeeting && activeLiveMeeting.id === currentVideo.id))}
                    meetingType={currentVideo.meetingType || activeLiveMeeting?.meetingType}
                    meetingUrl={currentVideo.meetingUrl || (activeLiveMeeting?.id === currentVideo.id ? activeLiveMeeting.meetingUrl : undefined)}
                  />
                )}
              </>
            )}
            </>
            )}
          </div>

          {/* Panel lateral. En escritorio se posiciona en absoluto dentro de su
              celda para que la fila la marque el video y no el largo del
              temario; en móvil o modal es un bloque de altura adaptable y responsivo que
              crece de forma dinámica con el contenido (sesiones, notas, mentoría). */}
          <div className={theaterMode ? 'flex flex-col lg:mt-4' : `lg:relative flex flex-col ${isModal ? 'lg:col-span-4 lg:self-start' : 'lg:col-span-4'}`}>
            <div className={`h-auto min-h-0 flex flex-col px-4 ${isModal ? 'max-h-[70dvh] lg:relative lg:h-auto lg:max-h-[calc(100dvh-13rem)] lg:px-0' : 'max-h-[70vh] lg:absolute lg:inset-0 lg:h-auto lg:max-h-none lg:px-0'}`}>
              <CoursePanel
                active={activePanel}
                onChange={setActivePanel}
                theaterMode={theaterMode}
                onToggleTheater={() => setTheaterMode(!theaterMode)}
                showTheater={!isModal}
                tabs={[
                  ...(!hideSyllabus
                    ? [
                        {
                          id: 'syllabus' as const,
                          label: t('viewer.syllabusTab', 'Contenido'),
                          icon: ListTree,
                          content: (
                            <div className="min-h-0 flex-1 overflow-y-auto">
                              <SyllabusTree
                                course={course}
                                hasAccess={hasAccess}
                                userRole={currentUser?.role}
                                completedVideos={completedVideos}
                                activeModuleIndex={activeModuleIndex}
                                activeVideoIndex={activeVideoIndex}
                                moduleLocks={moduleLocks}
                                courseProgressPct={courseProgressPct}
                                completedCourseVideos={completedCourseVideos}
                                totalCourseVideos={totalCourseVideos}
                                onSelectLesson={goToLesson}
                                onOpenQuiz={abrirExamen}
                                quizOpenModuleIndex={examenActivo ? examenModuleIndex : null}
                                onToggleComplete={completeLesson}
                                canUncomplete={false}
                                onOpenPaywall={currentUser?.role === 'MENTEE' ? () => {} : onOpenPaywall}
                              />
                            </div>
                          ),
                        },
                      ]
                    : []),
                  {
                    id: 'sessions',
                    label: t('viewer.sessionsTab', 'Clases'),
                    icon: Radio,
                    count: courseMeetings.length,
                    content: (
                      <SessionsPanel
                        course={course}
                        meetings={courseMeetings}
                        playingId={selectedMeetingPlayback?.id}
                        onPlayRecording={setSelectedMeetingPlayback}
                      />
                    ),
                  },
                  {
                    id: 'resources',
                    label: t('viewer.resourcesTab', 'Recursos'),
                    icon: FolderOpen,
                    count: (() => {
                      const shown = groupResources(course, activeModuleIndex, currentVideo?.id);
                      return shown.lesson.length + shown.general.length;
                    })(),
                    content: <ResourcesPanel course={course} activeModuleIndex={activeModuleIndex} activeVideoId={currentVideo?.id} />,
                  },
                  {
                    id: 'notes',
                    label: t('viewer.notesTab', 'Notas'),
                    icon: Bookmark,
                    count: videoNotes.length,
                    content: (
                      <NotesPanel
                        notes={videoNotes}
                        hasAccess={hasAccess}
                        content={newNoteContent}
                        timestamp={noteTimestampStr}
                        onContentChange={setNewNoteContent}
                        onTimestampChange={setNoteTimestampStr}
                        onSubmit={handleAddVideoNote}
                      />
                    ),
                  },
                  ...(isTutorEnabled
                    ? [
                        {
                          id: 'tutor' as const,
                          label: t('viewer.tutorTab', 'Tutor'),
                          icon: Sparkles,
                          content: (
                            <TutorPanel
                              videoId={currentVideo?.id}
                              videoTitle={currentVideo?.title}
                              notesCount={videoNotes.length}
                              hasAccess={hasAccess}
                            />
                          ),
                        },
                      ]
                    : []),
                  {
                    id: 'mentorship',
                    label: t('nav.mentorship', 'Mentoría'),
                    icon: MessageSquare,
                    count: comments.length,
                    content: (
                      <MentorshipPanel
                        comments={filteredComments}
                        currentUser={currentUser}
                        hasAccess={hasAccess}
                        filterMentorOnly={filterMentorOnly}
                        onToggleFilter={() => setFilterMentorOnly(!filterMentorOnly)}
                        question={newQuestion}
                        onQuestionChange={setNewQuestion}
                        onPostQuestion={handlePostQuestion}
                        replyTextMap={replyTextMap}
                        onReplyTextChange={(commentId, value) =>
                          setReplyTextMap({ ...replyTextMap, [commentId]: value })
                        }
                        replyingToId={replyingToId}
                        onStartReply={setReplyingToId}
                        onPostReply={handlePostReply}
                        onLike={handleLikeComment}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </div>

          {/* Segunda fila: lo que se gana al terminar. Queda bajo el video y
              nunca compite con él. Sin quiz ni diploma no se monta, para no
              dejar una banda de relleno vacía al pie de la página. */}
          {showsExtras && (
            <div className={`flex flex-col gap-4 px-4 py-4 lg:px-0 ${theaterMode ? '' : isModal ? 'lg:col-span-7' : 'lg:col-span-8'}`}>
              {/* El diploma pertenece al final del curso: mostrarlo bajo cada lección
                anunciaba «Disponible» desde la primera clase. */}
              {hasAccess &&
                pluginManager.isEnabled('pdf-certificates') &&
                (courseProgressPct === 100 || courseCertificate) && (
                  <div className="flex flex-col gap-4 rounded-2xl border border-brand-yellow/40 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                      <Award aria-hidden className="h-7 w-7 shrink-0 text-brand-yellow" />
                      <div>
                        <h2 className="text-section font-semibold text-ink">{t('cursoCompletado', 'Curso completado')}</h2>
                        <p className="mt-1 text-meta text-ink-muted">
                          {t('tuDiplomaDeTitleEstaListo', 'Tu diploma de {{title}} está listo.', { title: course.title })}
                          {courseCertificate?.verificationCode && (
                            <>
                              {' '}
                              {t('codigo', 'Código')}{' '}
                              <span className="text-ink-soft tabular-nums">{courseCertificate.verificationCode}</span>.
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {courseCertificate?.verificationCode && (
                        <button
                          type="button"
                          onClick={() => setShowVerifyModal(true)}
                          className="flex items-center gap-1.5 rounded-lg bg-raised px-3.5 py-2.5 text-meta font-medium text-ink-soft transition-colors hover:bg-line hover:text-ink"
                        >
                          <ShieldCheck aria-hidden className="h-4 w-4" />
                          {t('verificar', 'Verificar')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          let cfg = pluginManager.getPlugin('pdf-certificates')?.config;
                          if (!cfg?.signatureImage && !cfg?.signatoryTitle) {
                            try {
                              const pRes = await api.getPlugins();
                              if (pRes?.plugins) {
                                pluginManager.setPlugins(pRes.plugins);
                                cfg = pluginManager.getPlugin('pdf-certificates')?.config;
                              }
                            } catch {
                              // Se mantiene la configuración en memoria si falla la llamada
                            }
                          }
                          const finalCfg = cfg || {};
                          await downloadCertificate({
                            studentName: currentUser.name,
                            courseTitle: course.title,
                            certificateId: courseCertificate?.verificationCode,
                            institutionName: finalCfg.institutionName || 'Academia Giantucchi',
                            signatoryTitle: finalCfg.signatoryTitle || t('profGiancarloGiantucchiMentorDirector', 'Prof. Giancarlo Giantucchi - Mentor Director & Evaluador'),
                            primaryColor: finalCfg.primaryColor || '#06b6d4',
                            badgeText: finalCfg.badgeText || t('certificadoDeExcelenciaTecnica', 'Certificado de Excelencia Técnica'),
                            backgroundColor: finalCfg.backgroundColor || 'dark',
                            institutionLogo: finalCfg.institutionLogo || '/logo.avif',
                            signatureImage: finalCfg.signatureImage || finalCfg.signature,
                            enableUniversitySignature: finalCfg.enableUniversitySignature ?? false,
                            universitySignatoryTitle: finalCfg.universitySignatoryTitle || t('direccionAcademicaUniversidadInstituto', 'Dirección Académica - Universidad / Instituto'),
                            universitySignatureImage: finalCfg.universitySignatureImage,
                          });
                        }}
                        className="rounded-lg bg-brand-yellow px-4 py-2.5 text-meta font-semibold text-canvas transition-opacity hover:opacity-90"
                      >
                        {t('descargarDiploma', 'Descargar diploma')}
                      </button>
                    </div>
                  </div>
                )}
            </div>
          )}

        </div>
    </>
  );

  if (isModal) {
    const handleBackdropClose = (e: React.MouseEvent<HTMLDivElement>) => {
      // Si el examen está activo, se deshabilita el cierre al hacer clic fuera del modal
      // para evitar la pérdida involuntaria del progreso en la evaluación.
      // El alumno solo podrá salir mediante la tecla Escape o el botón de cierre (X).
      if (!canCloseOnBackdropClick(examenActivo, e.target === e.currentTarget)) return;
      if (onCloseModal) {
        onCloseModal();
      }
    };

    return createPortal(
      <div
        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-2 sm:p-4 md:p-6 animate-backdrop-fade overscroll-contain"
        onMouseDown={handleBackdropClose}
        onClick={handleBackdropClose}
        onWheel={(e) => e.stopPropagation()}
      >
        <div
          className="app-dialog academy-study-player constellation-mission-modal relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[95vw] 2xl:max-w-[1540px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl text-slate-900 dark:text-white transition-colors overscroll-contain animate-modal-card"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          {/* Cabecera del Modal de Misión */}
          <header className="flex shrink-0 items-center justify-between border-b border-line px-6 py-4 bg-raised transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink-muted">
                    {moduloDelExamen?.title || currentModule?.title || t('mision', 'Misión')}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    examenActivo
                      ? 'bg-amber-500/15 dark:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-400/30'
                      : 'text-ink-muted'
                  }`}>
                    {examenActivo ? t('evaluacionRequerida', 'Evaluación Requerida') : t('leccionActiveVideoIndexDeVal', 'Lección {{activeVideoIndex}} de {{val}}', { activeVideoIndex: activeVideoIndex + 1, val: currentModule?.videos.length || 1 })}
                  </span>
                </div>
                <h2 className="text-base font-semibold leading-snug text-ink [overflow-wrap:anywhere] sm:text-lg">
                  {examenActivo ? t('examenVal', 'Examen: {{val}}', { val: moduloDelExamen?.title || currentModule?.title }) : currentVideo?.title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onCloseModal}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={t('cerrarVisorDeMision', 'Cerrar visor de misión')}
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          {/* Contenido scrolleable del modal */}
          <div ref={modalScrollRef} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/40 dark:bg-transparent overscroll-contain">
            {viewerBody}
          </div>
        </div>

        {/* Certificate Public Verification Modal */}
        <CertificateVerifyModal
          isOpen={showVerifyModal}
          onClose={() => setShowVerifyModal(false)}
          initialCode={courseCertificate?.verificationCode}
        />
      </div>,
      document.body
    );
  }

  return (
    <div className="academy-study-player animate-fade-in min-h-screen bg-canvas text-ink">
      <div className="mx-auto w-full max-w-[1800px] lg:px-6 lg:pt-6">
        {viewerBody}
      </div>

      {/* Certificate Public Verification Modal */}
      <CertificateVerifyModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        initialCode={courseCertificate?.verificationCode}
      />
    </div>
  );
};
