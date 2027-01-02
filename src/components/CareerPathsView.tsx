import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Flag,
  Layers,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Unlink,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { User } from '../types';
import { api } from '../lib/api';
import { CareerMockExamModal } from './CareerMockExamModal';

type StageStatus = 'COMPLETED' | 'IN_PROGRESS' | 'NEXT' | 'UPCOMING';
type StageType = 'ONBOARDING' | 'FORMATION' | 'INTERNAL_PRACTICE' | 'COLLABORATION' | 'CERTIFICATION';
type ActivityType = 'INTERNAL_TASK' | 'SHADOWING' | 'PROJECT' | 'ASSESSMENT' | 'MENTORSHIP_CHECKIN';

const STAGE_TYPES: StageType[] = ['ONBOARDING', 'FORMATION', 'INTERNAL_PRACTICE', 'COLLABORATION', 'CERTIFICATION'];
const ACTIVITY_TYPES: ActivityType[] = [
  'INTERNAL_TASK',
  'SHADOWING',
  'PROJECT',
  'ASSESSMENT',
  'MENTORSHIP_CHECKIN',
];

interface CatalogCourseOption {
  id: string;
  title: string;
  category: string;
  published: boolean;
}

interface AdminUserOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface CareerEnrollmentRow {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  source: string;
  assignedBy?: string | null;
  enrolledAt: string;
}

interface CareerCourseItem {
  id: string;
  courseId: string;
  order: number;
  required: boolean;
  note?: string | null;
  title: string;
  description: string;
  category: string;
  coverImage: string;
  published: boolean;
  moduleCount: number;
  videoCount: number;
  completedVideos: number;
  remainingVideos: number;
  progressPercent: number;
  isCompleted: boolean;
}

interface CareerActivityItem {
  id: string;
  order: number;
  title: string;
  description: string;
  deliverable?: string | null;
  activityType: ActivityType;
  externalRef?: string | null;
  required: boolean;
  completion: {
    status: 'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'VERIFIED';
    evidenceUrl: string | null;
    notes: string | null;
    completedAt: string | null;
  };
}

interface CareerStageItem {
  id: string;
  order: number;
  title: string;
  description: string;
  stageType: StageType;
  estimatedWeeks: number;
  progressPercent: number;
  isCompleted: boolean;
  remainingCourses: number;
  remainingVideos: number;
  remainingActivities: number;
  status: StageStatus;
  courses: CareerCourseItem[];
  activities: CareerActivityItem[];
}

interface CareerJourney {
  isCompleted: boolean;
  currentStage: {
    id: string;
    order: number;
    title: string;
    progressPercent: number;
    remainingCourses: number;
    remainingVideos: number;
    remainingActivities: number;
    estimatedWeeks: number;
  } | null;
  nextStage: {
    id: string;
    order: number;
    title: string;
    coursesCount: number;
    activitiesCount: number;
  } | null;
  nextCourse: {
    courseId: string;
    title: string;
    stageTitle: string;
    stageOrder: number;
    remainingVideos: number;
    note?: string | null;
  } | null;
  nextActivity: {
    id: string;
    title: string;
    stageTitle: string;
    stageOrder: number;
    deliverable: string | null;
    activityType: string;
  } | null;
  totalRemainingCourses: number;
  totalRemainingVideos: number;
  totalRemainingActivities: number;
  estimatedWeeksRemaining: number;
}

export interface CareerPathItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  area: string;
  entryRole: string;
  targetOutcome: string;
  sbVacancyIds: string[];
  sbDepartments: string[];
  sbJobTitleKeywords: string[];
  estimatedWeeks: number;
  published: boolean;
  order: number;
  stageCount: number;
  courseCount: number;
  activityCount: number;
  enrollmentCount: number;
  enrollment: { status: string; source: string; enrolledAt: string } | null;
  progress: {
    totalRequiredItems: number;
    completedRequiredItems: number;
    progressPercent: number;
  };
  quizMastery?: {
    totalQuizzes: number;
    passedQuizzes: number;
    failedPendingQuizzes: number;
    averageBestScore: number | null;
    masteryPercent: number;
  };
  pacing?: {
    targetExamDate: string;
    isCustomTargetDate: boolean;
    daysRemaining: number;
    expectedProgressPercent: number;
    actualProgressPercent: number;
    deltaPercent: number;
    pacingStatus: 'AHEAD' | 'ON_TRACK' | 'BEHIND';
    daysSinceLastActivity: number | null;
    riskSignal: 'GREEN' | 'YELLOW' | 'RED';
    riskReasons: string[];
    latestMockExam: {
      scorePercentage: number;
      projectedScore2000: number;
      readinessLevel: string;
      totalQuestions: number;
      createdAt: string;
    } | null;
  } | null;
  journey: CareerJourney;
  stages: CareerStageItem[];
}

interface CareerPipelineResponse {
  configured: boolean;
  fetchedAt: string;
  warnings: string[];
  summary: {
    totalCareers: number;
    totalMenteeProfiles: number;
    activeMentees: number;
    rrhhActiveMentees: number;
    totalInternalActivities: number;
    activitiesByProject: Record<string, number>;
    totalVacancies: number;
    totalNextgenApplications: number;
    applicationsByStatus: Record<string, number>;
  };
  careerStats: Array<{
    id: string;
    slug: string;
    title: string;
    area: string;
    activeMentees: number;
    applications: { total: number; selected: number; inReview: number };
  }>;
}

interface CareerPathsViewProps {
  currentUser: User | null;
  onOpenAuth: () => void;
  onOpenCourseById: (courseId: string) => void;
}

interface CareerFormState {
  id: string | null;
  slug: string;
  title: string;
  area: string;
  description: string;
  entryRole: string;
  targetOutcome: string;
  estimatedWeeks: number;
  order: number;
  published: boolean;
  sbVacancyIds: string;
  sbDepartments: string;
  sbJobTitleKeywords: string;
}

interface StageFormState {
  careerId: string;
  stageId: string | null;
  title: string;
  description: string;
  stageType: StageType;
  estimatedWeeks: number;
  order: number;
}

interface LinkCourseFormState {
  stageId: string;
  courseId: string;
  order: number;
  required: boolean;
  note: string;
}

interface ActivityFormState {
  stageId: string;
  activityId: string | null;
  title: string;
  description: string;
  deliverable: string;
  activityType: ActivityType;
  externalRef: string;
  required: boolean;
  order: number;
}

const EMPTY_CAREER_FORM: CareerFormState = {
  id: null,
  slug: '',
  title: '',
  area: '',
  description: '',
  entryRole: 'MENTEE',
  targetOutcome: '',
  estimatedWeeks: 12,
  order: 0,
  published: true,
  sbVacancyIds: '',
  sbDepartments: '',
  sbJobTitleKeywords: '',
};

const parseCsvList = (value: string): string[] =>
  value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

const inputClass =
  'w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900/70 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50';

const labelClass = 'block text-xs font-medium text-slate-600 dark:text-white/65 mb-1';

export const CareerPathsView: React.FC<CareerPathsViewProps> = ({
  currentUser,
  onOpenAuth,
  onOpenCourseById,
}) => {
  const { t, i18n } = useTranslation();
  const [careers, setCareers] = useState<CareerPathItem[]>([]);
  const [catalogCourses, setCatalogCourses] = useState<CatalogCourseOption[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [pipeline, setPipeline] = useState<CareerPipelineResponse | null>(null);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [bannerTone, setBannerTone] = useState<'info' | 'error'>('info');

  const [careerForm, setCareerForm] = useState<CareerFormState | null>(null);
  const [stageForm, setStageForm] = useState<StageFormState | null>(null);
  const [linkCourseForm, setLinkCourseForm] = useState<LinkCourseFormState | null>(null);
  const [activityForm, setActivityForm] = useState<ActivityFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const [enrollmentsOpen, setEnrollmentsOpen] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUserOption[]>([]);
  const [careerEnrollments, setCareerEnrollments] = useState<CareerEnrollmentRow[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [assignEmail, setAssignEmail] = useState('');
  const [assignStatus, setAssignStatus] = useState<'ACTIVE' | 'PAUSED' | 'COMPLETED'>('ACTIVE');
  const [assignLinkedCourses, setAssignLinkedCourses] = useState(true);
  const [mockModalOpen, setMockModalOpen] = useState(false);
  const [targetDateDraft, setTargetDateDraft] = useState('');
  const [savingTargetDate, setSavingTargetDate] = useState(false);
  const [monitorRows, setMonitorRows] = useState<Array<{
    userId: string;
    name: string;
    email: string;
    status: string;
    progressPercent: number;
    passedQuizzes: number;
    totalQuizzes: number;
    failedPendingQuizzes: number;
    averageBestScore: number | null;
    latestMockScore: number | null;
    projectedScore2000: number | null;
    targetExamDate: string | null;
    daysRemaining: number | null;
    daysSinceLastActivity: number | null;
    pacingStatus: 'AHEAD' | 'ON_TRACK' | 'BEHIND';
    riskSignal: 'GREEN' | 'YELLOW' | 'RED';
    riskReasons: string[];
  }>>([]);
  const [monitorLoading, setMonitorLoading] = useState(false);

  const isAdmin = currentUser?.role === 'ADMIN';
  const canMonitorCareers = currentUser?.role === 'ADMIN' || currentUser?.role === 'MENTOR';

  const notify = (msg: string, tone: 'info' | 'error' = 'info') => {
    setBannerTone(tone);
    setBannerMessage(msg);
  };

  const loadCareers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/careers', { credentials: 'include', cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.loadError'));
      const list: CareerPathItem[] = Array.isArray(data.careers) ? data.careers : [];
      const ordered = isAdmin
        ? list
        : [...list].sort((a, b) => {
            const aActive = a.enrollment?.status === 'ACTIVE' ? 0 : 1;
            const bActive = b.enrollment?.status === 'ACTIVE' ? 0 : 1;
            if (aActive !== bActive) return aActive - bActive;
            return 0;
          });
      setCareers(ordered);
      setSelectedSlug((prev) =>
        prev && ordered.some((c) => c.slug === prev)
          ? prev
          : ordered.find((c) => c.enrollment?.status === 'ACTIVE')?.slug || ordered[0]?.slug || null,
      );
    } catch (err: any) {
      setError(err?.message || t('careers.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t, isAdmin]);

  const loadCatalogCourses = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch('/api/courses', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const items = Array.isArray(data?.courses) ? data.courses : Array.isArray(data) ? data : [];
      setCatalogCourses(
        items.map((c: any) => ({
          id: String(c.id),
          title: String(c.title || c.id),
          category: String(c.category || ''),
          published: Boolean(c.published),
        })),
      );
    } catch {
      // Non-blocking for catalog dropdown
    }
  }, [isAdmin]);

  const loadPipeline = useCallback(async () => {
    if (!isAdmin) return;
    setPipelineLoading(true);
    try {
      const res = await fetch('/api/admin/careers/pipeline', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.pipeline) setPipeline(data.pipeline);
    } finally {
      setPipelineLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadCareers();
  }, [loadCareers, currentUser?.id]);

  useEffect(() => {
    if (isAdmin) {
      void loadPipeline();
      void loadCatalogCourses();
    }
  }, [isAdmin, loadPipeline, loadCatalogCourses]);

  const selectedCareer = careers.find((c) => c.slug === selectedSlug) || careers[0] || null;
  const activeOtherCareer =
    !isAdmin && currentUser && selectedCareer
      ? careers.find(
          (c) =>
            c.id !== selectedCareer.id &&
            c.enrollment &&
            (c.enrollment.status === 'ACTIVE' || c.enrollment.status === 'PAUSED'),
        ) || null
      : null;

  const loadAdminUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch('/api/admin/users', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const rows = Array.isArray(data?.users) ? data.users : Array.isArray(data) ? data : [];
      setAdminUsers(
        rows.map((u: any) => ({
          id: String(u.id),
          name: String(u.name || ''),
          email: String(u.email || ''),
          role: String(u.role || ''),
        })),
      );
    } catch {
      // Non-blocking for manual email input
    }
  }, [isAdmin]);

  const loadCareerEnrollments = useCallback(
    async (careerId: string) => {
      if (!isAdmin) return;
      setEnrollmentsLoading(true);
      try {
        const res = await fetch(`/api/admin/careers/${encodeURIComponent(careerId)}/enrollments`, {
          credentials: 'include',
        });
        if (!res.ok) return;
        const data = await res.json();
        setCareerEnrollments(Array.isArray(data?.enrollments) ? data.enrollments : []);
      } finally {
        setEnrollmentsLoading(false);
      }
    },
    [isAdmin],
  );

  useEffect(() => {
    if (isAdmin && enrollmentsOpen && selectedCareer?.id) {
      void loadCareerEnrollments(selectedCareer.id);
      if (adminUsers.length === 0) void loadAdminUsers();
    }
  }, [isAdmin, enrollmentsOpen, selectedCareer?.id, adminUsers.length, loadCareerEnrollments, loadAdminUsers]);

  useEffect(() => {
    setTargetDateDraft(selectedCareer?.pacing?.targetExamDate || '');
  }, [selectedCareer?.id, selectedCareer?.pacing?.targetExamDate]);

  useEffect(() => {
    if (!canMonitorCareers || !selectedCareer?.id) {
      setMonitorRows([]);
      return;
    }
    let active = true;
    setMonitorLoading(true);
    api
      .getCareerMonitor(selectedCareer.id)
      .then((res) => {
        if (active) setMonitorRows(Array.isArray(res.rows) ? res.rows : []);
      })
      .catch(() => {
        if (active) setMonitorRows([]);
      })
      .finally(() => {
        if (active) setMonitorLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canMonitorCareers, selectedCareer?.id]);

  const handleSaveTargetDate = async () => {
    if (!selectedCareer || !targetDateDraft) return;
    setSavingTargetDate(true);
    try {
      await api.updateCareerTargetDate(selectedCareer.id, targetDateDraft);
      notify(t('careers.targetDateSaved', 'Fecha meta actualizada correctamente.'));
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.targetDateError', 'No se pudo guardar la fecha meta.'), 'error');
    } finally {
      setSavingTargetDate(false);
    }
  };

  const handleAssignEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !selectedCareer || !assignEmail.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/careers/${encodeURIComponent(selectedCareer.id)}/enrollments`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: assignEmail.trim().toLowerCase(),
          status: assignStatus,
          enrollLinkedCourses: assignLinkedCourses,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.assignError'));
      notify(
        t('careers.assignDone', {
          email: data?.enrollment?.email || assignEmail.trim(),
          courses: data?.enrolledCoursesCount ?? 0,
        }),
      );
      setAssignEmail('');
      await Promise.all([loadCareerEnrollments(selectedCareer.id), loadCareers()]);
    } catch (err: any) {
      notify(err?.message || t('careers.assignError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveEnrollment = async (row: CareerEnrollmentRow) => {
    if (!isAdmin || !selectedCareer) return;
    if (!window.confirm(t('careers.removeEnrollmentConfirm', { email: row.email }))) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/careers/${encodeURIComponent(selectedCareer.id)}/enrollments/${encodeURIComponent(row.userId)}`,
        { method: 'DELETE', credentials: 'include' },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.deleteError'));
      await Promise.all([loadCareerEnrollments(selectedCareer.id), loadCareers()]);
    } catch (err: any) {
      notify(err?.message || t('careers.deleteError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEnroll = async (career: CareerPathItem) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    setBusyId(career.id);
    try {
      const res = await fetch(`/api/careers/${encodeURIComponent(career.id)}/enroll`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || t('careers.enrollError'));
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.enrollError'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActivity = async (activity: CareerActivityItem) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    const nextStatus =
      activity.completion.status === 'SUBMITTED' || activity.completion.status === 'VERIFIED'
        ? 'IN_PROGRESS'
        : 'SUBMITTED';
    setBusyId(activity.id);
    try {
      const res = await fetch(`/api/careers/activities/${encodeURIComponent(activity.id)}/progress`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error(t('careers.progressError'));
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.progressError'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncSb = async () => {
    if (!isAdmin) return;
    setBannerMessage(null);
    setPipelineLoading(true);
    try {
      const res = await fetch('/api/admin/careers/sync-sb', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.syncError'));
      const s = data.summary;
      notify(t('careers.syncDone', { mentorships: s.syncedMentorships, nextgen: s.syncedNextgen }));
      await Promise.all([loadCareers(), loadPipeline()]);
    } catch (err: any) {
      notify(err?.message || t('careers.syncError'), 'error');
    } finally {
      setPipelineLoading(false);
    }
  };

  const handleSeedDefaults = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/careers/seed-defaults', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.seedDefaultsError'));
      const count = Array.isArray(data?.seeded) ? data.seeded.length : 0;
      notify(t('careers.seedDefaultsDone', { count }));
      await Promise.all([loadCareers(), loadPipeline()]);
    } catch (err: any) {
      notify(err?.message || t('careers.seedDefaultsError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedAverson = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/careers/seed-averson-veterinaria', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.seedAversonError'));
      const r = data?.result;
      notify(
        t('careers.seedAversonDone', {
          email: r.userEmail,
          phases: r.phases,
          lessons: r.lessons,
          activities: r.activities,
        }),
      );
      await Promise.all([loadCareers(), loadCatalogCourses()]);
      if (r?.careerSlug) setSelectedSlug(r.careerSlug);
    } catch (err: any) {
      notify(err?.message || t('careers.seedAversonError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEditCareer = (career: CareerPathItem) => {
    setCareerForm({
      id: career.id,
      slug: career.slug,
      title: career.title,
      area: career.area,
      description: career.description,
      entryRole: career.entryRole,
      targetOutcome: career.targetOutcome,
      estimatedWeeks: career.estimatedWeeks,
      order: career.order,
      published: career.published,
      sbVacancyIds: (career.sbVacancyIds || []).join(', '),
      sbDepartments: (career.sbDepartments || []).join(', '),
      sbJobTitleKeywords: (career.sbJobTitleKeywords || []).join(', '),
    });
  };

  const handleSubmitCareer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!careerForm) return;
    setSaving(true);
    try {
      const payload = {
        slug: careerForm.slug.trim(),
        title: careerForm.title.trim(),
        area: careerForm.area.trim(),
        description: careerForm.description.trim(),
        entryRole: careerForm.entryRole.trim() || 'MENTEE',
        targetOutcome: careerForm.targetOutcome.trim(),
        estimatedWeeks: Number(careerForm.estimatedWeeks) || 12,
        order: Number(careerForm.order) || 0,
        published: careerForm.published,
        sbVacancyIds: parseCsvList(careerForm.sbVacancyIds),
        sbDepartments: parseCsvList(careerForm.sbDepartments),
        sbJobTitleKeywords: parseCsvList(careerForm.sbJobTitleKeywords),
      };
      const isEdit = Boolean(careerForm.id);
      const url = isEdit ? `/api/admin/careers/${encodeURIComponent(careerForm.id!)}` : '/api/admin/careers';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.details?.[0] || data?.error || t('careers.saveError'));
      setCareerForm(null);
      await Promise.all([loadCareers(), loadPipeline()]);
      if (data?.career?.slug) setSelectedSlug(data.career.slug);
    } catch (err: any) {
      notify(err?.message || t('careers.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCareer = async (career: CareerPathItem) => {
    if (!window.confirm(t('careers.confirmDeleteCareer', { title: career.title }))) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/careers/${encodeURIComponent(career.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(t('careers.deleteError'));
      setSelectedSlug(null);
      await Promise.all([loadCareers(), loadPipeline()]);
    } catch (err: any) {
      notify(err?.message || t('careers.deleteError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stageForm) return;
    setSaving(true);
    try {
      const payload = {
        title: stageForm.title.trim(),
        description: stageForm.description.trim(),
        stageType: stageForm.stageType,
        estimatedWeeks: Number(stageForm.estimatedWeeks) || 3,
        order: Number(stageForm.order) || 1,
      };
      const isEdit = Boolean(stageForm.stageId);
      const url = isEdit
        ? `/api/admin/careers/stages/${encodeURIComponent(stageForm.stageId!)}`
        : `/api/admin/careers/${encodeURIComponent(stageForm.careerId)}/stages`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.details?.[0] || data?.error || t('careers.saveError'));
      setStageForm(null);
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStage = async (stage: CareerStageItem) => {
    if (!window.confirm(t('careers.confirmDeleteStage', { title: stage.title }))) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/careers/stages/${encodeURIComponent(stage.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(t('careers.deleteError'));
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.deleteError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitLinkCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkCourseForm || !linkCourseForm.courseId) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/careers/stages/${encodeURIComponent(linkCourseForm.stageId)}/courses`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: linkCourseForm.courseId,
            order: Number(linkCourseForm.order) || 1,
            required: linkCourseForm.required,
            note: linkCourseForm.note.trim() || null,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.details?.[0] || data?.error || t('careers.saveError'));
      setLinkCourseForm(null);
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlinkCourse = async (stageId: string, courseId: string) => {
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/careers/stages/${encodeURIComponent(stageId)}/courses/${encodeURIComponent(courseId)}`,
        { method: 'DELETE', credentials: 'include' },
      );
      if (!res.ok) throw new Error(t('careers.deleteError'));
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.deleteError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityForm) return;
    setSaving(true);
    try {
      const payload = {
        title: activityForm.title.trim(),
        description: activityForm.description.trim(),
        deliverable: activityForm.deliverable.trim() || null,
        activityType: activityForm.activityType,
        externalRef: activityForm.externalRef.trim() || null,
        required: activityForm.required,
        order: Number(activityForm.order) || 1,
      };
      const isEdit = Boolean(activityForm.activityId);
      const url = isEdit
        ? `/api/admin/careers/activities/${encodeURIComponent(activityForm.activityId!)}`
        : `/api/admin/careers/stages/${encodeURIComponent(activityForm.stageId)}/activities`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.details?.[0] || data?.error || t('careers.saveError'));
      setActivityForm(null);
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteActivity = async (act: CareerActivityItem) => {
    if (!window.confirm(t('careers.confirmDeleteActivity', { title: act.title }))) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/careers/activities/${encodeURIComponent(act.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(t('careers.deleteError'));
      await loadCareers();
    } catch (err: any) {
      notify(err?.message || t('careers.deleteError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const stageNodeClass = (status: StageStatus) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-emerald-500 text-white border-emerald-400';
      case 'IN_PROGRESS':
        return 'bg-cyan-500 text-slate-950 border-cyan-300 ring-4 ring-cyan-500/25';
      case 'NEXT':
        return 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/50';
      default:
        return 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-white/60 border-slate-300 dark:border-white/15';
    }
  };

  const stageBadgeClass = (status: StageStatus) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      case 'IN_PROGRESS':
        return 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30';
      case 'NEXT':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
      default:
        return 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-white/60 border-slate-300/60 dark:border-white/10';
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col gap-5 border-b border-slate-200 dark:border-white/10 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
              <Compass className="w-3.5 h-3.5" />
              {t('careers.badge')}
            </div>
            <h1 className="font-constellation-display text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
              {t('careers.title')}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-white/65">{t('careers.subtitle')}</p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={handleSyncSb}
              disabled={pipelineLoading || saving}
              className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-sm font-medium transition-colors shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${pipelineLoading ? 'animate-spin' : ''}`} />
              {t('careers.syncButton')}
            </button>
          )}
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCareerForm({
                  ...EMPTY_CAREER_FORM,
                  order: careers.length + 1,
                })
              }
              disabled={saving}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('careers.newCareerButton')}
            </button>
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={saving}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200 text-xs font-semibold hover:bg-cyan-500/20 disabled:opacity-60"
            >
              <Layers className="w-3.5 h-3.5" />
              {t('careers.seedDefaultsButton')}
            </button>
            <button
              type="button"
              onClick={handleSeedAverson}
              disabled={saving}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs font-semibold hover:bg-amber-500/20 disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              {t('careers.seedAversonButton')}
            </button>
          </div>
        )}
      </div>

      {bannerMessage && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            bannerTone === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200'
              : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200'
          }`}
        >
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
            aria-label={t('careers.cancelButton')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isAdmin && careerForm && (
        <form
          onSubmit={handleSubmitCareer}
          className="rounded-2xl border border-cyan-500/40 bg-white dark:bg-slate-900/60 p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {careerForm.id ? t('careers.editCareerTitle') : t('careers.newCareerTitle')}
            </h2>
            <button
              type="button"
              onClick={() => setCareerForm(null)}
              className="cursor-pointer text-slate-500 hover:text-slate-800 dark:text-white/50 dark:hover:text-white"
              aria-label={t('careers.cancelButton')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>{t('careers.fieldSlug')}</label>
              <input
                required
                value={careerForm.slug}
                onChange={(e) => setCareerForm({ ...careerForm, slug: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('careers.fieldTitle')}</label>
              <input
                required
                value={careerForm.title}
                onChange={(e) => setCareerForm({ ...careerForm, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('careers.fieldArea')}</label>
              <input
                required
                value={careerForm.area}
                onChange={(e) => setCareerForm({ ...careerForm, area: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('careers.fieldEntryRole')}</label>
              <input
                value={careerForm.entryRole}
                onChange={(e) => setCareerForm({ ...careerForm, entryRole: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('careers.fieldTargetOutcome')}</label>
              <input
                value={careerForm.targetOutcome}
                onChange={(e) => setCareerForm({ ...careerForm, targetOutcome: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{t('careers.fieldWeeks')}</label>
                <input
                  type="number"
                  min={1}
                  max={104}
                  value={careerForm.estimatedWeeks}
                  onChange={(e) => setCareerForm({ ...careerForm, estimatedWeeks: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t('careers.fieldOrder')}</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={careerForm.order}
                  onChange={(e) => setCareerForm({ ...careerForm, order: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div>
            <label className={labelClass}>{t('careers.fieldDescription')}</label>
            <textarea
              rows={2}
              value={careerForm.description}
              onChange={(e) => setCareerForm({ ...careerForm, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>{t('careers.fieldVacancyIds')}</label>
              <input
                value={careerForm.sbVacancyIds}
                onChange={(e) => setCareerForm({ ...careerForm, sbVacancyIds: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('careers.fieldDepartments')}</label>
              <input
                value={careerForm.sbDepartments}
                onChange={(e) => setCareerForm({ ...careerForm, sbDepartments: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('careers.fieldKeywords')}</label>
              <input
                value={careerForm.sbJobTitleKeywords}
                onChange={(e) => setCareerForm({ ...careerForm, sbJobTitleKeywords: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={careerForm.published}
                onChange={(e) => setCareerForm({ ...careerForm, published: e.target.checked })}
                className="rounded border-slate-300"
              />
              {t('careers.fieldPublished')}
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCareerForm(null)}
                className="cursor-pointer px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-white/80"
              >
                {t('careers.cancelButton')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold"
              >
                {saving ? t('careers.saving') : t('careers.saveButton')}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500 dark:text-white/50">{t('careers.loading')}</div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      ) : careers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-10 text-center space-y-2">
          <Briefcase className="w-8 h-8 mx-auto text-slate-400 dark:text-white/40" />
          <p className="text-base font-medium text-slate-900 dark:text-white">{t('careers.emptyTitle')}</p>
          <p className="text-sm text-slate-500 dark:text-white/50">{t('careers.emptyDesc')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 space-y-3">
            {careers.map((career) => {
              const active = selectedCareer?.slug === career.slug;
              return (
                <button
                  key={career.id}
                  type="button"
                  onClick={() => setSelectedSlug(career.slug)}
                  className={`cursor-pointer w-full text-left rounded-2xl border p-4 transition-all ${
                    active
                      ? 'border-cyan-500/60 bg-cyan-500/10 shadow-sm'
                      : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-cyan-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300 truncate">
                        {career.area}
                      </span>
                      {!career.published && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                          {t('careers.privateBadge')}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-white/50 shrink-0">
                      <Clock className="w-3 h-3" /> {t('careers.weeksShort', { count: career.estimatedWeeks })}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">{career.title}</h2>
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-white/55">
                    <span>{t('careers.stagesCount', { count: career.stageCount })}</span>
                    <span>•</span>
                    <span>{t('careers.coursesCount', { count: career.courseCount })}</span>
                    <span>•</span>
                    <span>{t('careers.activitiesCount', { count: career.activityCount })}</span>
                  </div>
                  {currentUser && (
                    <div className="mt-3 space-y-1">
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-cyan-500 transition-all"
                          style={{ width: `${career.progress.progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-white/50">
                        <span>{career.progress.progressPercent}%</span>
                        <span>
                          {t('careers.journeyRemainingVideos', { count: career.journey.totalRemainingVideos })}
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </aside>

          {selectedCareer && (
            <section className="lg:col-span-8 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-medium">
                        {selectedCareer.area}
                      </span>
                      {!selectedCareer.published && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium">
                          <Lock className="w-3 h-3" />
                          {t('careers.privateBadge')}
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-white/70">
                        {t('careers.entryLabel', { role: selectedCareer.entryRole })}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-white/70">
                        {t('careers.weeksLong', { count: selectedCareer.estimatedWeeks })}
                      </span>
                    </div>
                    <h2 className="font-constellation-display text-2xl text-slate-900 dark:text-white">
                      {selectedCareer.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-white/65">{selectedCareer.description}</p>
                    {selectedCareer.targetOutcome && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        {t('careers.outcomeLabel', { outcome: selectedCareer.targetOutcome })}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
                    {selectedCareer.enrollment ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t('careers.activeRoute', { percent: selectedCareer.progress.progressPercent })}
                      </span>
                    ) : activeOtherCareer ? (
                      <div className="max-w-xs rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                        <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{t('careers.enrollAlreadyActive', { title: activeOtherCareer.title })}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEnroll(selectedCareer)}
                        disabled={busyId === selectedCareer.id}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-60"
                      >
                        {t('careers.startRoute')}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {isAdmin && (
                      <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setEnrollmentsOpen((prev) => !prev)}
                          className={`cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${
                            enrollmentsOpen
                              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20'
                          }`}
                        >
                          <UserPlus className="w-3 h-3" />
                          {t('careers.manageEnrollmentsButton')}
                          <span className="opacity-75">({selectedCareer.enrollmentCount})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditCareer(selectedCareer)}
                          className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-[11px] font-medium text-slate-700 dark:text-white/80 hover:border-cyan-500/40"
                        >
                          <Pencil className="w-3 h-3" />
                          {t('careers.editButton')}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setStageForm({
                              careerId: selectedCareer.id,
                              stageId: null,
                              title: '',
                              description: '',
                              stageType: 'FORMATION',
                              estimatedWeeks: 3,
                              order: selectedCareer.stages.length + 1,
                            })
                          }
                          className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-[11px] font-medium text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20"
                        >
                          <Plus className="w-3 h-3" />
                          {t('careers.addStageButton')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCareer(selectedCareer)}
                          disabled={saving}
                          className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/30 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-500/10"
                          title={t('careers.deleteButton')}
                          aria-label={t('careers.deleteButton')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {isAdmin && enrollmentsOpen && (
                <div className="rounded-2xl border border-emerald-500/35 bg-white dark:bg-slate-900/60 p-5 space-y-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-emerald-500" />
                        {t('careers.enrollmentsTitle')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-white/55 mt-0.5">
                        {t('careers.enrollmentsSubtitle')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEnrollmentsOpen(false)}
                      className="cursor-pointer text-slate-500 hover:text-slate-800 dark:text-white/50 dark:hover:text-white"
                      aria-label={t('careers.cancelButton')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleAssignEnrollment} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-6">
                      <label className={labelClass}>{t('careers.enrollUserLabel')}</label>
                      <input
                        type="email"
                        required
                        list={`career-users-${selectedCareer.id}`}
                        value={assignEmail}
                        onChange={(e) => setAssignEmail(e.target.value)}
                        placeholder={t('careers.enrollUserPlaceholder')}
                        className={inputClass}
                      />
                      <datalist id={`career-users-${selectedCareer.id}`}>
                        {adminUsers.map((u) => (
                          <option key={u.id} value={u.email}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </datalist>
                    </div>
                    <div className="sm:col-span-3">
                      <label className={labelClass}>{t('careers.enrollStatusLabel')}</label>
                      <select
                        value={assignStatus}
                        onChange={(e) => setAssignStatus(e.target.value as 'ACTIVE' | 'PAUSED' | 'COMPLETED')}
                        className={inputClass}
                      >
                        <option value="ACTIVE">{t('careers.enrollmentStatuses.ACTIVE')}</option>
                        <option value="PAUSED">{t('careers.enrollmentStatuses.PAUSED')}</option>
                        <option value="COMPLETED">{t('careers.enrollmentStatuses.COMPLETED')}</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="submit"
                        disabled={saving || !assignEmail.trim()}
                        className="cursor-pointer w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        {saving ? t('careers.saving') : t('careers.assignButton')}
                      </button>
                    </div>
                    <label className="sm:col-span-12 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-white/75 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignLinkedCourses}
                        onChange={(e) => setAssignLinkedCourses(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      {t('careers.enrollLinkedCoursesLabel')}
                    </label>
                  </form>

                  <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                    {enrollmentsLoading ? (
                      <p className="text-xs text-slate-500 dark:text-white/50">{t('careers.loading')}</p>
                    ) : careerEnrollments.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-white/50">{t('careers.noEnrollmentsYet')}</p>
                    ) : (
                      <div className="space-y-2">
                        {careerEnrollments.map((row) => (
                          <div
                            key={row.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-white truncate">
                                {row.name} <span className="text-slate-500 dark:text-white/50">({row.email})</span>
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-white/50">
                                {row.role} · {t(`careers.enrollmentStatuses.${row.status}`)} · {row.source}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveEnrollment(row)}
                              disabled={saving}
                              className="cursor-pointer p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0"
                              title={t('careers.removeEnrollment')}
                              aria-label={t('careers.removeEnrollment')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Hero Journey / "Estás aquí / Cuánto falta" */}
              <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 via-white to-emerald-500/5 dark:from-cyan-500/10 dark:via-slate-900/60 dark:to-emerald-500/10 p-5 sm:p-6 space-y-4">
                {selectedCareer.journey.isCompleted ? (
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {t('careers.journeyCompletedTitle')}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-white/65">
                        {t('careers.journeyCompletedDesc')}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-cyan-500/20 text-cyan-800 dark:text-cyan-200">
                          <Flag className="w-3 h-3" />
                          {t('careers.journeyHereBadge')}
                        </span>
                        {selectedCareer.journey.currentStage && (
                          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                            {t('careers.journeyStageMeta', {
                              order: selectedCareer.journey.currentStage.order,
                              title: selectedCareer.journey.currentStage.title,
                              percent: selectedCareer.journey.currentStage.progressPercent,
                            })}
                          </h3>
                        )}
                      </div>

                      <div className="text-xs font-medium text-slate-600 dark:text-white/70">
                        {t('careers.journeyEstimatedWeeks', {
                          count: selectedCareer.journey.estimatedWeeksRemaining,
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-2">
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                          {selectedCareer.journey.totalRemainingCourses}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-white/55">
                          {t('careers.journeyRemainingCourses', {
                            count: selectedCareer.journey.totalRemainingCourses,
                          })}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-2">
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                          {selectedCareer.journey.totalRemainingVideos}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-white/55">
                          {t('careers.journeyRemainingVideos', {
                            count: selectedCareer.journey.totalRemainingVideos,
                          })}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-2">
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                          {selectedCareer.journey.totalRemainingActivities}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-white/55">
                          {t('careers.journeyRemainingActivities', {
                            count: selectedCareer.journey.totalRemainingActivities,
                          })}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-2">
                        <p className="text-lg font-semibold text-cyan-700 dark:text-cyan-300">
                          {selectedCareer.progress.progressPercent}%
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-white/55">
                          {selectedCareer.progress.completedRequiredItems} /{' '}
                          {selectedCareer.progress.totalRequiredItems}
                        </p>
                      </div>
                    </div>

                    {selectedCareer.quizMastery && selectedCareer.quizMastery.totalQuizzes > 0 && (
                      <div className="rounded-xl border border-cyan-500/25 bg-white/85 dark:bg-slate-950/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-white/80">
                          <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                            {t('careers.quizMasteryLabel', 'Exámenes aprobados')}:{' '}
                            {selectedCareer.quizMastery.passedQuizzes} / {selectedCareer.quizMastery.totalQuizzes}
                          </span>
                          {selectedCareer.quizMastery.averageBestScore !== null && (
                            <span className="text-slate-500 dark:text-white/60">
                              • {t('careers.quizMasteryAvg', 'Promedio')}: {selectedCareer.quizMastery.averageBestScore}%
                            </span>
                          )}
                          {selectedCareer.quizMastery.failedPendingQuizzes > 0 && (
                            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              {t('careers.quizPendingReinforcement', '{{count}} módulo(s) por reforzar', {
                                count: selectedCareer.quizMastery.failedPendingQuizzes,
                              })}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setMockModalOpen(true)}
                          className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-cyan-500 transition-colors"
                        >
                          <Target className="w-3.5 h-3.5" />
                          {t('careers.openMockExam', 'Simulacro Integral Cronometrado')}
                        </button>
                      </div>
                    )}

                    {selectedCareer.pacing && (
                      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-950/35 px-3.5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              selectedCareer.pacing.riskSignal === 'RED'
                                ? 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : selectedCareer.pacing.riskSignal === 'YELLOW'
                                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                selectedCareer.pacing.riskSignal === 'RED'
                                  ? 'bg-rose-500'
                                  : selectedCareer.pacing.riskSignal === 'YELLOW'
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                              }`}
                            />
                            {selectedCareer.pacing.riskSignal === 'RED'
                              ? t('careers.riskRed', 'Atención prioritaria')
                              : selectedCareer.pacing.riskSignal === 'YELLOW'
                                ? t('careers.riskYellow', 'Reforzar ritmo')
                                : t('careers.riskGreen', 'En buen ritmo')}
                          </span>
                          <span className="text-slate-600 dark:text-white/75 tabular-nums">
                            {selectedCareer.pacing.daysRemaining >= 0
                              ? t('careers.daysLeftMeta', 'Faltan {{days}} día(s) para tu examen', {
                                  days: selectedCareer.pacing.daysRemaining,
                                })
                              : t('careers.daysOverMeta', 'Fecha meta alcanzada')}
                          </span>
                          {selectedCareer.pacing.latestMockExam && (
                            <span className="font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                              • {t('careers.latestMockProjection', 'Proyección')}:{' '}
                              {selectedCareer.pacing.latestMockExam.projectedScore2000} / 2000
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <label htmlFor="career-target-date" className="text-[11px] text-slate-500 dark:text-white/60">
                            {t('careers.targetDateLabel', 'Fecha meta')}:
                          </label>
                          <input
                            id="career-target-date"
                            type="date"
                            value={targetDateDraft}
                            onChange={(e) => setTargetDateDraft(e.target.value)}
                            className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            disabled={savingTargetDate || !targetDateDraft || targetDateDraft === selectedCareer.pacing.targetExamDate}
                            onClick={() => void handleSaveTargetDate()}
                            className="cursor-pointer rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40"
                          >
                            {t('guardar', 'Guardar')}
                          </button>
                        </div>
                      </div>
                    )}

                    {canMonitorCareers && (monitorLoading || monitorRows.length > 0) && (
                      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-950/45 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-white/80">
                            {t('careers.monitorTitle', 'Semáforo de Seguimiento (10s)')}
                          </h4>
                          <span className="text-[11px] text-slate-500 dark:text-white/55 tabular-nums">
                            {monitorRows.length} {t('careers.monitorStudents', 'inscrito(s)')}
                          </span>
                        </div>
                        {monitorLoading ? (
                          <p className="text-xs text-slate-500 dark:text-white/60">
                            {t('cargando', 'Cargando…')}
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {monitorRows.map((row) => (
                              <div
                                key={row.userId}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3 py-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                      row.riskSignal === 'RED'
                                        ? 'bg-rose-500'
                                        : row.riskSignal === 'YELLOW'
                                          ? 'bg-amber-500'
                                          : 'bg-emerald-500'
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                                      {row.name || row.email}
                                    </p>
                                    {row.riskReasons.length > 0 && (
                                      <p className="truncate text-[11px] text-slate-500 dark:text-white/55">
                                        {row.riskReasons.join(' · ')}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700 dark:text-white/80 tabular-nums">
                                  <span>{row.progressPercent}%</span>
                                  <span>
                                    {row.passedQuizzes}/{row.totalQuizzes} ex.
                                  </span>
                                  {row.projectedScore2000 !== null && (
                                    <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                                      {row.projectedScore2000}/2000
                                    </span>
                                  )}
                                  {row.daysSinceLastActivity !== null && (
                                    <span className="text-slate-500 dark:text-white/55">
                                      {row.daysSinceLastActivity}d inact.
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {selectedCareer.journey.nextCourse && (
                        <div className="rounded-xl border border-cyan-500/25 bg-white/90 dark:bg-slate-950/40 p-3.5 flex flex-col justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                              {t('careers.journeyNextCourse')}
                            </p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                              {selectedCareer.journey.nextCourse.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-white/55">
                              {t('careers.journeyVideosLeft', {
                                count: selectedCareer.journey.nextCourse.remainingVideos,
                              })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenCourseById(selectedCareer.journey.nextCourse!.courseId)}
                            className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                          >
                            {t('careers.journeyOpenNextCourse')}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {selectedCareer.journey.nextActivity && (
                        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-slate-950/40 p-3.5 space-y-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                            {t('careers.journeyNextActivity')}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                            {selectedCareer.journey.nextActivity.title}
                          </p>
                          {selectedCareer.journey.nextActivity.deliverable && (
                            <p className="text-xs text-slate-500 dark:text-white/55">
                              {t('careers.deliverableLabel', {
                                text: selectedCareer.journey.nextActivity.deliverable,
                              })}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {selectedCareer.journey.nextStage && (
                      <p className="text-xs text-slate-600 dark:text-white/60">
                        {t('careers.journeyNextStage', {
                          order: selectedCareer.journey.nextStage.order,
                          title: selectedCareer.journey.nextStage.title,
                        })}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Admin Stage Form */}
              {isAdmin && stageForm && stageForm.careerId === selectedCareer.id && (
                <form
                  onSubmit={handleSubmitStage}
                  className="rounded-2xl border border-cyan-500/40 bg-white dark:bg-slate-900/60 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {stageForm.stageId ? t('careers.editStageTitle') : t('careers.newStageTitle')}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStageForm(null)}
                      className="cursor-pointer text-slate-500 hover:text-slate-800 dark:text-white/50"
                      aria-label={t('careers.cancelButton')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>{t('careers.fieldTitle')}</label>
                      <input
                        required
                        value={stageForm.title}
                        onChange={(e) => setStageForm({ ...stageForm, title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{t('careers.fieldStageType')}</label>
                      <select
                        value={stageForm.stageType}
                        onChange={(e) => setStageForm({ ...stageForm, stageType: e.target.value as StageType })}
                        className={inputClass}
                      >
                        {STAGE_TYPES.map((st) => (
                          <option key={st} value={st}>
                            {t(`careers.stageTypes.${st}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={labelClass}>{t('careers.fieldWeeks')}</label>
                        <input
                          type="number"
                          min={1}
                          max={52}
                          value={stageForm.estimatedWeeks}
                          onChange={(e) => setStageForm({ ...stageForm, estimatedWeeks: Number(e.target.value) })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{t('careers.fieldOrder')}</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={stageForm.order}
                          onChange={(e) => setStageForm({ ...stageForm, order: Number(e.target.value) })}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>{t('careers.fieldDescription')}</label>
                    <textarea
                      rows={2}
                      value={stageForm.description}
                      onChange={(e) => setStageForm({ ...stageForm, description: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setStageForm(null)}
                      className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-white/80"
                    >
                      {t('careers.cancelButton')}
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="cursor-pointer px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-60"
                    >
                      {t('careers.saveButton')}
                    </button>
                  </div>
                </form>
              )}

              {/* Connected Vertical Timeline ("Camino") */}
              <div className="relative space-y-5">
                {selectedCareer.stages.map((stage, idx) => {
                  const isLast = idx === selectedCareer.stages.length - 1;
                  return (
                    <div key={stage.id} className="relative pl-11 sm:pl-12">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[17px] top-9 bottom-[-22px] w-0.5 ${
                            stage.status === 'COMPLETED'
                              ? 'bg-emerald-500/60'
                              : 'bg-slate-200 dark:bg-white/15'
                          }`}
                        />
                      )}
                      <span
                        className={`absolute left-0 top-1.5 w-9 h-9 rounded-full border-2 font-semibold text-sm inline-flex items-center justify-center transition-all ${stageNodeClass(
                          stage.status,
                        )}`}
                      >
                        {stage.status === 'COMPLETED' ? <CheckCircle2 className="w-4 h-4" /> : stage.order}
                      </span>

                      <div
                        className={`rounded-2xl border bg-white dark:bg-white/[0.02] p-5 space-y-4 ${
                          stage.status === 'IN_PROGRESS'
                            ? 'border-cyan-500/50 shadow-sm'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider ${stageBadgeClass(
                                  stage.status,
                                )}`}
                              >
                                {t(`careers.stageStatuses.${stage.status}`)}
                              </span>
                              <span className="uppercase tracking-wider font-semibold text-slate-500 dark:text-white/50">
                                {t(`careers.stageTypes.${stage.stageType}`, stage.stageType)}
                              </span>
                              <span className="text-slate-400 dark:text-white/40">
                                • {t('careers.weeksShort', { count: stage.estimatedWeeks })}
                              </span>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{stage.title}</h3>
                            {stage.description && (
                              <p className="text-sm text-slate-600 dark:text-white/60">{stage.description}</p>
                            )}
                          </div>

                          {isAdmin && (
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setStageForm({
                                    careerId: selectedCareer.id,
                                    stageId: stage.id,
                                    title: stage.title,
                                    description: stage.description,
                                    stageType: stage.stageType,
                                    estimatedWeeks: stage.estimatedWeeks,
                                    order: stage.order,
                                  })
                                }
                                className="cursor-pointer p-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-slate-600 dark:text-white/70 hover:border-cyan-500/40"
                                title={t('careers.editButton')}
                                aria-label={t('careers.editButton')}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStage(stage)}
                                className="cursor-pointer p-1.5 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10"
                                title={t('careers.deleteButton')}
                                aria-label={t('careers.deleteButton')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-white/55">
                            <span>{stage.progressPercent}%</span>
                            <span>
                              {t('careers.stageRemaining', {
                                videos: stage.remainingVideos,
                                activities: stage.remainingActivities,
                              })}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                stage.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-cyan-500'
                              }`}
                              style={{ width: `${stage.progressPercent}%` }}
                            />
                          </div>
                        </div>

                        {/* Courses in Stage */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-white/50 inline-flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5" /> {t('careers.stageCourses')}
                            </h4>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLinkCourseForm({
                                    stageId: stage.id,
                                    courseId: catalogCourses[0]?.id || '',
                                    order: stage.courses.length + 1,
                                    required: true,
                                    note: '',
                                  })
                                }
                                className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-[11px] font-medium text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20"
                              >
                                <Plus className="w-3 h-3" />
                                {t('careers.linkCourseButton')}
                              </button>
                            )}
                          </div>

                          {isAdmin && linkCourseForm && linkCourseForm.stageId === stage.id && (
                            <form
                              onSubmit={handleSubmitLinkCourse}
                              className="rounded-xl border border-cyan-500/35 bg-cyan-500/5 p-3.5 space-y-3"
                            >
                              {catalogCourses.length === 0 ? (
                                <p className="text-xs text-slate-600 dark:text-white/60">
                                  {t('careers.noCoursesAvailable')}
                                </p>
                              ) : (
                                <>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    <select
                                      required
                                      value={linkCourseForm.courseId}
                                      onChange={(e) =>
                                        setLinkCourseForm({ ...linkCourseForm, courseId: e.target.value })
                                      }
                                      className={`${inputClass} sm:col-span-2`}
                                    >
                                      <option value="">{t('careers.selectCoursePlaceholder')}</option>
                                      {catalogCourses.map((opt) => (
                                        <option key={opt.id} value={opt.id}>
                                          {opt.title}
                                          {opt.published ? '' : ` (${t('careers.unpublishedCourse')})`}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={linkCourseForm.order}
                                      onChange={(e) =>
                                        setLinkCourseForm({ ...linkCourseForm, order: Number(e.target.value) })
                                      }
                                      className={inputClass}
                                      aria-label={t('careers.fieldOrder')}
                                    />
                                  </div>
                                  <input
                                    value={linkCourseForm.note}
                                    onChange={(e) =>
                                      setLinkCourseForm({ ...linkCourseForm, note: e.target.value })
                                    }
                                    placeholder={t('careers.fieldCourseNote')}
                                    className={inputClass}
                                  />
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-white/80 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={linkCourseForm.required}
                                        onChange={(e) =>
                                          setLinkCourseForm({ ...linkCourseForm, required: e.target.checked })
                                        }
                                      />
                                      {t('careers.fieldRequired')}
                                    </label>
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setLinkCourseForm(null)}
                                        className="cursor-pointer px-2.5 py-1 rounded-lg border border-slate-300 dark:border-white/15 text-xs"
                                      >
                                        {t('careers.cancelButton')}
                                      </button>
                                      <button
                                        type="submit"
                                        disabled={saving || !linkCourseForm.courseId}
                                        className="cursor-pointer px-3 py-1 rounded-lg bg-cyan-600 text-white text-xs font-semibold disabled:opacity-60"
                                      >
                                        {t('careers.saveButton')}
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                            </form>
                          )}

                          {stage.courses.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {stage.courses.map((course) => (
                                <div
                                  key={course.id}
                                  className="group relative rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-cyan-500/40 p-3.5 transition-colors space-y-1.5"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onOpenCourseById(course.courseId)}
                                    className="cursor-pointer w-full text-left space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2 pr-6">
                                      <span className="text-[11px] font-medium text-cyan-700 dark:text-cyan-300">
                                        {course.required ? t('careers.required') : t('careers.optional')}
                                      </span>
                                      {currentUser && (
                                        <span className="text-[11px] text-slate-500 dark:text-white/50">
                                          {course.progressPercent}%
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm font-medium text-slate-900 dark:text-white leading-snug">
                                      {course.title}
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-white/50">
                                      {t('careers.courseLessonsProgress', {
                                        done: course.completedVideos,
                                        total: course.videoCount,
                                      })}
                                    </p>
                                    {course.note && (
                                      <p className="text-xs text-slate-500 dark:text-white/50">{course.note}</p>
                                    )}
                                  </button>

                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => handleUnlinkCourse(stage.id, course.courseId)}
                                      className="cursor-pointer absolute top-2.5 right-2.5 p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                                      title={t('careers.unlinkCourse')}
                                      aria-label={t('careers.unlinkCourse')}
                                    >
                                      <Unlink className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Activities in Stage */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-white/50 inline-flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5" /> {t('careers.stageActivities')}
                            </h4>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  setActivityForm({
                                    stageId: stage.id,
                                    activityId: null,
                                    title: '',
                                    description: '',
                                    deliverable: '',
                                    activityType: 'INTERNAL_TASK',
                                    externalRef: '',
                                    required: true,
                                    order: stage.activities.length + 1,
                                  })
                                }
                                className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20"
                              >
                                <Plus className="w-3 h-3" />
                                {t('careers.addActivityButton')}
                              </button>
                            )}
                          </div>

                          {isAdmin && activityForm && activityForm.stageId === stage.id && (
                            <form
                              onSubmit={handleSubmitActivity}
                              className="rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-3.5 space-y-2.5"
                            >
                              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                {activityForm.activityId
                                  ? t('careers.editActivityTitle')
                                  : t('careers.newActivityTitle')}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                  required
                                  value={activityForm.title}
                                  onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                                  placeholder={t('careers.fieldTitle')}
                                  className={`${inputClass} sm:col-span-2`}
                                />
                                <select
                                  value={activityForm.activityType}
                                  onChange={(e) =>
                                    setActivityForm({
                                      ...activityForm,
                                      activityType: e.target.value as ActivityType,
                                    })
                                  }
                                  className={inputClass}
                                >
                                  {ACTIVITY_TYPES.map((at) => (
                                    <option key={at} value={at}>
                                      {t(`careers.activityTypes.${at}`)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <textarea
                                rows={2}
                                value={activityForm.description}
                                onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                                placeholder={t('careers.fieldDescription')}
                                className={inputClass}
                              />
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  value={activityForm.deliverable}
                                  onChange={(e) => setActivityForm({ ...activityForm, deliverable: e.target.value })}
                                  placeholder={t('careers.fieldDeliverable')}
                                  className={inputClass}
                                />
                                <input
                                  value={activityForm.externalRef}
                                  onChange={(e) => setActivityForm({ ...activityForm, externalRef: e.target.value })}
                                  placeholder={t('careers.fieldExternalRef')}
                                  className={inputClass}
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-white/80 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={activityForm.required}
                                    onChange={(e) =>
                                      setActivityForm({ ...activityForm, required: e.target.checked })
                                    }
                                  />
                                  {t('careers.fieldRequired')}
                                </label>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setActivityForm(null)}
                                    className="cursor-pointer px-2.5 py-1 rounded-lg border border-slate-300 dark:border-white/15 text-xs"
                                  >
                                    {t('careers.cancelButton')}
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={saving}
                                    className="cursor-pointer px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold disabled:opacity-60"
                                  >
                                    {t('careers.saveButton')}
                                  </button>
                                </div>
                              </div>
                            </form>
                          )}

                          {stage.activities.length > 0 && (
                            <div className="space-y-2">
                              {stage.activities.map((act) => {
                                const done =
                                  act.completion.status === 'SUBMITTED' || act.completion.status === 'VERIFIED';
                                return (
                                  <div
                                    key={act.id}
                                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-3.5 flex items-start gap-3"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleToggleActivity(act)}
                                      disabled={busyId === act.id}
                                      className="cursor-pointer mt-0.5 shrink-0 text-cyan-600 dark:text-cyan-400 disabled:opacity-50"
                                      title={done ? t('careers.markProgress') : t('careers.markDone')}
                                    >
                                      {done ? (
                                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                      ) : (
                                        <Circle className="w-5 h-5 text-slate-400 dark:text-white/35" />
                                      )}
                                    </button>
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <p
                                          className={`text-sm font-medium ${
                                            done
                                              ? 'line-through text-slate-400 dark:text-white/40'
                                              : 'text-slate-900 dark:text-white'
                                          }`}
                                        >
                                          {act.title}
                                        </p>
                                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-white/60">
                                          {t(`careers.activityTypes.${act.activityType}`, act.activityType)}
                                        </span>
                                      </div>
                                      {act.description && (
                                        <p className="text-xs text-slate-600 dark:text-white/60">{act.description}</p>
                                      )}
                                      {act.deliverable && (
                                        <p className="text-xs text-cyan-700 dark:text-cyan-300">
                                          {t('careers.deliverableLabel', { text: act.deliverable })}
                                        </p>
                                      )}
                                    </div>
                                    {isAdmin && (
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setActivityForm({
                                              stageId: stage.id,
                                              activityId: act.id,
                                              title: act.title,
                                              description: act.description,
                                              deliverable: act.deliverable || '',
                                              activityType: act.activityType,
                                              externalRef: act.externalRef || '',
                                              required: act.required,
                                              order: act.order,
                                            })
                                          }
                                          className="cursor-pointer p-1 rounded-md text-slate-400 hover:text-cyan-500"
                                          title={t('careers.editButton')}
                                          aria-label={t('careers.editButton')}
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteActivity(act)}
                                          className="cursor-pointer p-1 rounded-md text-slate-400 hover:text-rose-500"
                                          title={t('careers.deleteButton')}
                                          aria-label={t('careers.deleteButton')}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {isAdmin && pipeline && (
        <section className="rounded-2xl border border-cyan-500/25 bg-white dark:bg-white/[0.02] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-500" />
                {t('careers.pipelineTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-white/50">
                {t('careers.updatedAt', { date: new Date(pipeline.fetchedAt).toLocaleString(i18n.language || 'es-PE') })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5">
              <p className="text-xs text-slate-500 dark:text-white/50">{t('careers.activeMentees')}</p>
              <p className="text-2xl font-semibold text-slate-900 dark:text-white">{pipeline.summary.activeMentees}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5">
              <p className="text-xs text-slate-500 dark:text-white/50">{t('careers.sbActivities')}</p>
              <p className="text-2xl font-semibold text-slate-900 dark:text-white">
                {pipeline.summary.totalInternalActivities}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5">
              <p className="text-xs text-slate-500 dark:text-white/50">{t('careers.nextgenVacancies')}</p>
              <p className="text-2xl font-semibold text-slate-900 dark:text-white">{pipeline.summary.totalVacancies}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5">
              <p className="text-xs text-slate-500 dark:text-white/50">{t('careers.nextgenApps')}</p>
              <p className="text-2xl font-semibold text-slate-900 dark:text-white">
                {pipeline.summary.totalNextgenApplications}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-xs uppercase text-slate-500 dark:text-white/50">
                  <th className="py-2 pr-4">{t('careers.colCareer')}</th>
                  <th className="py-2 pr-4">{t('careers.colArea')}</th>
                  <th className="py-2 pr-4 text-right">{t('careers.activeMentees')}</th>
                  <th className="py-2 pr-4 text-right">{t('careers.nextgenApps')}</th>
                  <th className="py-2 text-right">{t('careers.colSelected')}</th>
                </tr>
              </thead>
              <tbody>
                {pipeline.careerStats.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 dark:border-white/5">
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{row.title}</td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-white/60">{row.area}</td>
                    <td className="py-2.5 pr-4 text-right text-slate-900 dark:text-white">{row.activeMentees}</td>
                    <td className="py-2.5 pr-4 text-right text-slate-900 dark:text-white">{row.applications.total}</td>
                    <td className="py-2.5 text-right text-emerald-600 dark:text-emerald-300 font-medium">
                      {row.applications.selected}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selectedCareer && (
        <CareerMockExamModal
          open={mockModalOpen}
          careerId={selectedCareer.id}
          careerTitle={selectedCareer.title}
          onClose={() => setMockModalOpen(false)}
          onSubmitted={() => {
            void loadCareers();
          }}
        />
      )}
    </div>
  );
};
