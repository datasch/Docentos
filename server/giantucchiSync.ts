/**
 * Integración de solo lectura con sb.giantucchi.com para combinar:
 *  - Mentorías activas (public.profiles, public.v_rrhh_personal, public.v_actividades_asignadas_estado)
 *  - Postulaciones de nextgen.giantucchi.com (talent_human.vacancies, talent_human.applications,
 *    talent_human.assessment_reports)
 * con las rutas de carrera (CareerPath) y cursos reales de DocentOS.
 *
 * Seguridad: nunca incluye claves en el código; lee SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
 * exclusivamente desde variables de entorno.
 */

export interface SbMentee {
  id: string;
  name: string;
  email: string;
  status: string;
  userType: string | null;
  department: string | null;
  jobTitle: string | null;
  currentLevel: string | number | null;
  totalPoints: number | null;
  lastActiveAt: string | null;
}

export interface SbActivity {
  id: string;
  tipo: string | null;
  proyectoNombre: string | null;
  titulo: string | null;
  prioridad: string | null;
  fechaObjetivo: string | null;
  asignadoEmail: string | null;
  asignadoNombre: string | null;
  rolAsignacion: string | null;
  estadoActual: string | null;
}

export interface SbVacancy {
  id: string;
  title: string;
  department: string | null;
  status: string | null;
  isMenteeProgram: boolean;
  openPositions: number | null;
  targetRole: string | null;
  cargoTitle: string | null;
}

export interface SbNextgenApplication {
  id: string;
  candidateId: string | null;
  candidateEmail?: string | null;
  candidateName?: string | null;
  vacancyId: string;
  vacancyTitle: string | null;
  department: string | null;
  isMenteeProgram: boolean;
  status: string;
  decision: string | null;
  onboardingStage: string | null;
  assignedRole: string | null;
  verdict: string | null;
  matchScore: number | null;
  createdAt: string | null;
}

export interface SbSnapshot {
  configured: boolean;
  fetchedAt: string;
  mentees: SbMentee[];
  rrhhActiveMenteesCount: number;
  activities: SbActivity[];
  vacancies: SbVacancy[];
  applications: SbNextgenApplication[];
  warnings: string[];
}

export interface CareerMatcher {
  id: string;
  slug: string;
  title: string;
  area: string;
  sbVacancyIds: string[];
  sbDepartments: string[];
  sbJobTitleKeywords: string[];
}

export function normalizeMatchText(input: string | null | undefined): string {
  return String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchCareerPath<T extends CareerMatcher>(
  careers: T[],
  hint: { vacancyId?: string | null; department?: string | null; text?: string | null },
): T | null {
  if (hint.vacancyId) {
    const exact = careers.find((c) => c.sbVacancyIds.includes(hint.vacancyId!));
    if (exact) return exact;
  }

  const depNorm = normalizeMatchText(hint.department);
  if (depNorm) {
    const byDep = careers.find((c) =>
      c.sbDepartments.some((d) => {
        const dn = normalizeMatchText(d);
        return dn.length > 0 && (dn === depNorm || depNorm.includes(dn) || dn.includes(depNorm));
      }),
    );
    if (byDep) return byDep;
  }

  const textNorm = normalizeMatchText(`${hint.text || ''} ${hint.department || ''}`);
  if (textNorm) {
    const byKw = careers.find((c) =>
      c.sbJobTitleKeywords.some((kw) => {
        const kn = normalizeMatchText(kw);
        return kn.length > 0 && textNorm.includes(kn);
      }),
    );
    if (byKw) return byKw;
  }

  return null;
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = (process.env.SUPABASE_URL || 'https://sb.giantucchi.com').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch<T>(
  cfg: { url: string; serviceKey: string },
  path: string,
  schema: 'public' | 'talent_human' = 'public',
  timeoutMs = 15_000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        Accept: 'application/json',
        'Accept-Profile': schema,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} en sb.giantucchi.com (${schema}/${path.split('?')[0]})`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGiantucchiSbSnapshot(options: { includeCandidateEmails?: boolean } = {}): Promise<SbSnapshot> {
  const fetchedAt = new Date().toISOString();
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return {
      configured: false,
      fetchedAt,
      mentees: [],
      rrhhActiveMenteesCount: 0,
      activities: [],
      vacancies: [],
      applications: [],
      warnings: ['SUPABASE_SERVICE_ROLE_KEY no está configurado en el servidor.'],
    };
  }

  const warnings: string[] = [];

  const [profilesRes, rrhhRes, actsRes, vacsRes, appsRes, repsRes, candsRes] = await Promise.allSettled([
    sbFetch<any[]>(
      cfg,
      'profiles?select=id,full_name,email,role,user_type,status,department,job_title,current_level,total_points,last_active_at&limit=1000',
      'public',
    ),
    sbFetch<any[]>(cfg, 'v_rrhh_personal?select=user_id,tipo,departamento&limit=1000', 'public'),
    sbFetch<any[]>(
      cfg,
      'v_actividades_asignadas_estado?select=id,tipo,proyecto_nombre,titulo,prioridad,fecha_objetivo,asignado_email,asignado_nombre,rol_asignacion,estado_actual&limit=500',
      'public',
    ),
    sbFetch<any[]>(
      cfg,
      'vacancies?select=id,title,department,status,is_mentee_program,open_positions,target_role,cargo_title&limit=100',
      'talent_human',
    ),
    sbFetch<any[]>(
      cfg,
      'applications?select=id,candidate_id,vacancy_id,status,decision,onboarding_stage,assigned_role,created_at&order=created_at.desc&limit=500',
      'talent_human',
    ),
    sbFetch<any[]>(
      cfg,
      'assessment_reports?select=application_id,verdict,overall_match_score&limit=500',
      'talent_human',
    ),
    options.includeCandidateEmails
      ? sbFetch<any[]>(cfg, 'candidates?select=id,full_name,email&limit=1000', 'talent_human')
      : Promise.resolve([] as any[]),
  ]);

  const rawProfiles = profilesRes.status === 'fulfilled' ? profilesRes.value : [];
  if (profilesRes.status === 'rejected') warnings.push(`profiles: ${String(profilesRes.reason)}`);

  const rawRrhh = rrhhRes.status === 'fulfilled' ? rrhhRes.value : [];
  if (rrhhRes.status === 'rejected') warnings.push(`v_rrhh_personal: ${String(rrhhRes.reason)}`);

  const rawActs = actsRes.status === 'fulfilled' ? actsRes.value : [];
  if (actsRes.status === 'rejected') warnings.push(`v_actividades_asignadas_estado: ${String(actsRes.reason)}`);

  const rawVacs = vacsRes.status === 'fulfilled' ? vacsRes.value : [];
  if (vacsRes.status === 'rejected') warnings.push(`talent_human.vacancies: ${String(vacsRes.reason)}`);

  const rawApps = appsRes.status === 'fulfilled' ? appsRes.value : [];
  if (appsRes.status === 'rejected') warnings.push(`talent_human.applications: ${String(appsRes.reason)}`);

  const rawReps = repsRes.status === 'fulfilled' ? repsRes.value : [];
  if (repsRes.status === 'rejected') warnings.push(`talent_human.assessment_reports: ${String(repsRes.reason)}`);

  const rawCands = candsRes.status === 'fulfilled' ? candsRes.value : [];
  if (candsRes.status === 'rejected') warnings.push(`talent_human.candidates: ${String(candsRes.reason)}`);

  const mentees: SbMentee[] = rawProfiles
    .filter((p) => {
      const ut = String(p.user_type || '').toLowerCase();
      const jt = String(p.job_title || '').toLowerCase();
      return ut === 'mentee' || jt.includes('mentee') || jt.includes('practicante');
    })
    .map((p) => ({
      id: String(p.id),
      name: String(p.full_name || 'Mentee'),
      email: String(p.email || '').toLowerCase(),
      status: String(p.status || 'unknown'),
      userType: p.user_type ?? null,
      department: p.department ?? null,
      jobTitle: p.job_title ?? null,
      currentLevel: p.current_level ?? null,
      totalPoints: typeof p.total_points === 'number' ? p.total_points : null,
      lastActiveAt: p.last_active_at ?? null,
    }));

  const rrhhActiveMenteesCount = rawRrhh.filter((r) => String(r.tipo || '').toLowerCase() === 'mentee').length;

  const activities: SbActivity[] = rawActs.map((a) => ({
    id: String(a.id),
    tipo: a.tipo ?? null,
    proyectoNombre: a.proyecto_nombre ?? null,
    titulo: a.titulo ?? null,
    prioridad: a.prioridad ?? null,
    fechaObjetivo: a.fecha_objetivo ?? null,
    asignadoEmail: a.asignado_email ? String(a.asignado_email).toLowerCase() : null,
    asignadoNombre: a.asignado_nombre ?? null,
    rolAsignacion: a.rol_asignacion ?? null,
    estadoActual: a.estado_actual ?? null,
  }));

  const vacancies: SbVacancy[] = rawVacs.map((v) => ({
    id: String(v.id),
    title: String(v.title || v.id),
    department: v.department ?? null,
    status: v.status ?? null,
    isMenteeProgram: Boolean(v.is_mentee_program),
    openPositions: typeof v.open_positions === 'number' ? v.open_positions : null,
    targetRole: v.target_role ?? null,
    cargoTitle: v.cargo_title ?? null,
  }));

  const vmap = new Map(vacancies.map((v) => [v.id, v]));
  const rmap = new Map(rawReps.map((r) => [String(r.application_id), r]));
  const cmap = new Map(rawCands.map((c) => [String(c.id), c]));

  const applications: SbNextgenApplication[] = rawApps.map((a) => {
    const vac = vmap.get(String(a.vacancy_id));
    const rep = rmap.get(String(a.id));
    const cand = a.candidate_id ? cmap.get(String(a.candidate_id)) : undefined;
    return {
      id: String(a.id),
      candidateId: a.candidate_id ? String(a.candidate_id) : null,
      ...(options.includeCandidateEmails
        ? {
            candidateEmail: cand?.email ? String(cand.email).toLowerCase() : null,
            candidateName: cand?.full_name ? String(cand.full_name) : null,
          }
        : {}),
      vacancyId: String(a.vacancy_id),
      vacancyTitle: vac?.title ?? null,
      department: vac?.department ?? null,
      isMenteeProgram: Boolean(vac?.isMenteeProgram),
      status: String(a.status || 'unknown'),
      decision: a.decision ?? null,
      onboardingStage: a.onboarding_stage ?? null,
      assignedRole: a.assigned_role ?? null,
      verdict: rep?.verdict ?? null,
      matchScore: typeof rep?.overall_match_score === 'number' ? rep.overall_match_score : null,
      createdAt: a.created_at ?? null,
    };
  });

  return {
    configured: true,
    fetchedAt,
    mentees,
    rrhhActiveMenteesCount,
    activities,
    vacancies,
    applications,
    warnings,
  };
}

export function buildCombinedCareerPipeline<T extends CareerMatcher>(careers: T[], snapshot: SbSnapshot) {
  const activeMentees = snapshot.mentees.filter((m) => m.status === 'active');

  const menteeByCareer = new Map<string, number>();
  const matchedMentees = activeMentees.map((m) => {
    const match = matchCareerPath(careers, { department: m.department, text: m.jobTitle });
    if (match) menteeByCareer.set(match.slug, (menteeByCareer.get(match.slug) || 0) + 1);
    const actCount = snapshot.activities.filter((a) => a.asignadoEmail && a.asignadoEmail === m.email).length;
    return {
      id: m.id,
      name: m.name,
      department: m.department,
      jobTitle: m.jobTitle,
      currentLevel: m.currentLevel,
      totalPoints: m.totalPoints,
      assignedActivities: actCount,
      matchedCareer: match ? { id: match.id, slug: match.slug, title: match.title, area: match.area } : null,
    };
  });

  const appsByStatus: Record<string, number> = {};
  const appsByCareer = new Map<string, { total: number; selected: number; inReview: number }>();
  const matchedApplications = snapshot.applications.map((a) => {
    appsByStatus[a.status] = (appsByStatus[a.status] || 0) + 1;
    const match = matchCareerPath(careers, {
      vacancyId: a.vacancyId,
      department: a.department,
      text: a.vacancyTitle,
    });
    if (match) {
      const cur = appsByCareer.get(match.slug) || { total: 0, selected: 0, inReview: 0 };
      cur.total += 1;
      if (a.status === 'selected') cur.selected += 1;
      if (a.status === 'applied' || a.status === 'under_review' || a.status === 'second_interview') cur.inReview += 1;
      appsByCareer.set(match.slug, cur);
    }
    return {
      ...a,
      matchedCareer: match ? { id: match.id, slug: match.slug, title: match.title, area: match.area } : null,
    };
  });

  const careerStats = careers.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    area: c.area,
    activeMentees: menteeByCareer.get(c.slug) || 0,
    applications: appsByCareer.get(c.slug) || { total: 0, selected: 0, inReview: 0 },
  }));

  const activitiesByProject: Record<string, number> = {};
  for (const a of snapshot.activities) {
    const key = a.proyectoNombre || 'Sin proyecto';
    activitiesByProject[key] = (activitiesByProject[key] || 0) + 1;
  }

  return {
    configured: snapshot.configured,
    fetchedAt: snapshot.fetchedAt,
    warnings: snapshot.warnings,
    summary: {
      totalCareers: careers.length,
      totalMenteeProfiles: snapshot.mentees.length,
      activeMentees: activeMentees.length,
      rrhhActiveMentees: snapshot.rrhhActiveMenteesCount,
      totalInternalActivities: snapshot.activities.length,
      activitiesByProject,
      totalVacancies: snapshot.vacancies.length,
      totalNextgenApplications: snapshot.applications.length,
      applicationsByStatus: appsByStatus,
    },
    careerStats,
    matchedMentees,
    recentApplications: matchedApplications.slice(0, 60),
    vacancies: snapshot.vacancies,
  };
}
