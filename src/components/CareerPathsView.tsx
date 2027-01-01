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
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { User } from '../types';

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
  progressPercent: number;
}

interface CareerActivityItem {
  id: string;
  order: number;
  title: string;
  description: string;
  deliverable?: string | null;
  activityType: string;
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
  stageType: string;
  estimatedWeeks: number;
  courses: CareerCourseItem[];
  activities: CareerActivityItem[];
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
  estimatedWeeks: number;
  published: boolean;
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

export const CareerPathsView: React.FC<CareerPathsViewProps> = ({
  currentUser,
  onOpenAuth,
  onOpenCourseById,
}) => {
  const { t, i18n } = useTranslation();
  const [careers, setCareers] = useState<CareerPathItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [pipeline, setPipeline] = useState<CareerPipelineResponse | null>(null);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'ADMIN';

  const loadCareers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/careers', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || t('careers.loadError'));
      const list: CareerPathItem[] = Array.isArray(data.careers) ? data.careers : [];
      setCareers(list);
      setSelectedSlug((prev) => (prev && list.some((c) => c.slug === prev) ? prev : list[0]?.slug || null));
    } catch (err: any) {
      setError(err?.message || t('careers.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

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
    if (isAdmin) void loadPipeline();
  }, [isAdmin, loadPipeline]);

  const selectedCareer = careers.find((c) => c.slug === selectedSlug) || careers[0] || null;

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
      if (!res.ok) throw new Error(t('careers.enrollError'));
      await loadCareers();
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
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncSb = async () => {
    if (!isAdmin) return;
    setSyncResult(null);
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
      setSyncResult(t('careers.syncDone', { mentorships: s.syncedMentorships, nextgen: s.syncedNextgen }));
      await Promise.all([loadCareers(), loadPipeline()]);
    } catch (err: any) {
      setSyncResult(err?.message || t('careers.syncError'));
    } finally {
      setPipelineLoading(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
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
            disabled={pipelineLoading}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-sm font-medium transition-colors shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${pipelineLoading ? 'animate-spin' : ''}`} />
            {t('careers.syncButton')}
          </button>
        )}
      </div>

      {syncResult && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-800 dark:text-cyan-200">
          {syncResult}
        </div>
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
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                      {career.area}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-white/50">
                      <Clock className="w-3 h-3" /> {t('careers.weeksShort', { count: career.estimatedWeeks })}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">{career.title}</h2>
                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-white/55">
                    <span>{t('careers.stagesCount', { count: career.stageCount })}</span>
                    <span>·</span>
                    <span>{t('careers.coursesCount', { count: career.courseCount })}</span>
                    <span>·</span>
                    <span>{t('careers.activitiesCount', { count: career.activityCount })}</span>
                  </div>
                  {currentUser && (
                    <div className="mt-3 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-cyan-500 transition-all"
                        style={{ width: `${career.progress.progressPercent}%` }}
                      />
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
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {selectedCareer.stages.map((stage) => (
                  <div
                    key={stage.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="w-6 h-6 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold inline-flex items-center justify-center">
                            {stage.order}
                          </span>
                          <span className="uppercase tracking-wider font-semibold text-slate-500 dark:text-white/50">
                            {t(`careers.stageTypes.${stage.stageType}`, stage.stageType)}
                          </span>
                          <span className="text-slate-400 dark:text-white/40">
                            · {t('careers.weeksShort', { count: stage.estimatedWeeks })}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{stage.title}</h3>
                        {stage.description && (
                          <p className="text-sm text-slate-600 dark:text-white/60">{stage.description}</p>
                        )}
                      </div>
                    </div>

                    {stage.courses.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-white/50 inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" /> {t('careers.stageCourses')}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {stage.courses.map((course) => (
                            <button
                              key={course.id}
                              type="button"
                              onClick={() => onOpenCourseById(course.courseId)}
                              className="cursor-pointer text-left rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-cyan-500/40 p-3.5 transition-colors space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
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
                              {course.note && (
                                <p className="text-xs text-slate-500 dark:text-white/50">{course.note}</p>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {stage.activities.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-white/50 inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" /> {t('careers.stageActivities')}
                        </h4>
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
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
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
    </div>
  );
};
