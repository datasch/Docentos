#!/usr/bin/env python3
"""Servidor MCP (stdio, JSON-RPC 2.0, sin dependencias externas) EXCLUSIVO DEL CEO para DocentOS.

Seguridad (fail-closed):
  - Todas las herramientas operativas y de datos verifican `/api/auth/me` en DocentOS:
      1. Debe existir una sesión autenticada válida (DOCENTOS_SESSION_COOKIE o login runtime).
      2. `user.role` debe ser `ADMIN`.
      3. `user.email` debe estar en la lista blanca de correos del CEO
         (DOCENTOS_CEO_EMAILS; por defecto únicamente: mr@giantucchi.com).
  - Si cualquiera de las 3 condiciones falla, se bloquea la ejecución inmediatamente.
  - Combina DocentOS (cursos, rutas de carrera, actividades, mentoría, reuniones, NPS, auditoría)
    con lectura segura desde sb.giantucchi.com (mentorías activas y postulaciones de nextgen.giantucchi.com).

Configuración por variables de entorno o archivos chmod 600 en ~/.giantucchi/secrets/:
  - DOCENTOS_URL               (defecto: https://docentos.giantucchi.com)
  - DOCENTOS_CEO_EMAILS        (archivo: docentos_ceo_emails; defecto: mr@giantucchi.com)
  - DOCENTOS_SESSION_COOKIE    (archivo: docentos_session_cookie; ej. "docentos_session=...")
  - DOCENTOS_EMAIL             (archivo: docentos_email)
  - DOCENTOS_PASSWORD          (archivo: docentos_password)
  - DOCENTOS_INTEGRATION_TOKEN (archivo: docentos_integration_token)
  - SUPABASE_URL               (defecto: https://sb.giantucchi.com)
  - SUPABASE_SERVICE_ROLE_KEY  (archivo: sb_service_role)

Nunca incluye ni imprime credenciales en las respuestas.
"""
from __future__ import annotations

import http.cookiejar
import json
import os
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

SECRETS_DIR = Path(os.path.expanduser("~/.giantucchi/secrets"))
DEFAULT_URL = "https://docentos.giantucchi.com"
DEFAULT_SB_URL = "https://sb.giantucchi.com"
DEFAULT_CEO_EMAILS = ("mr@giantucchi.com",)
MAX_OUTPUT_CHARS = 45_000


def _read_secret(env_name: str, file_name: str) -> str:
    val = os.environ.get(env_name, "").strip()
    if val:
        return val
    p = SECRETS_DIR / file_name
    try:
        if p.is_file():
            return p.read_text(encoding="utf-8").strip()
    except OSError:
        return ""
    return ""


def _base_url() -> str:
    return (os.environ.get("DOCENTOS_URL") or _read_secret("DOCENTOS_URL", "docentos_url") or DEFAULT_URL).rstrip("/")


def _sb_url() -> str:
    return (os.environ.get("SUPABASE_URL") or _read_secret("SUPABASE_URL", "sb_url") or DEFAULT_SB_URL).rstrip("/")


def _allowed_ceo_emails() -> set[str]:
    raw = _read_secret("DOCENTOS_CEO_EMAILS", "docentos_ceo_emails")
    if raw:
        items = {e.strip().lower() for e in raw.replace(";", ",").split(",") if e.strip()}
        if items:
            return items
    return {e.lower() for e in DEFAULT_CEO_EMAILS}


def _norm(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", str(text or ""))
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch)).lower().strip()


class DocentosClient:
    def __init__(self) -> None:
        self.base_url = _base_url()
        self.cookie_jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookie_jar))
        self._logged_in = False
        self._verified_ceo: dict[str, Any] | None = None
        self._raw_cookie = _read_secret("DOCENTOS_SESSION_COOKIE", "docentos_session_cookie")
        self._integration_token = _read_secret("DOCENTOS_INTEGRATION_TOKEN", "docentos_integration_token")

    def auth_mode(self) -> str:
        if self._raw_cookie or self._logged_in:
            return "session_cookie"
        if _read_secret("DOCENTOS_EMAIL", "docentos_email") and _read_secret("DOCENTOS_PASSWORD", "docentos_password"):
            return "email_password_lazy"
        return "unauthenticated"

    def _headers(self, use_integration_token: bool = False, has_body: bool = False) -> dict[str, str]:
        headers = {
            "Accept": "application/json",
            "User-Agent": "docentos-ceo-mcp/2.0",
        }
        if has_body:
            headers["Content-Type"] = "application/json"
        if use_integration_token:
            if not self._integration_token:
                raise RuntimeError("Falta DOCENTOS_INTEGRATION_TOKEN (o ~/.giantucchi/secrets/docentos_integration_token).")
            headers["Authorization"] = f"Bearer {self._integration_token}"
        elif self._raw_cookie:
            cookie_val = self._raw_cookie if "=" in self._raw_cookie else f"docentos_session={self._raw_cookie}"
            headers["Cookie"] = cookie_val
        return headers

    def _ensure_login(self) -> None:
        if self._raw_cookie or self._logged_in:
            return
        email = _read_secret("DOCENTOS_EMAIL", "docentos_email")
        password = _read_secret("DOCENTOS_PASSWORD", "docentos_password")
        if not email or not password:
            raise PermissionError(
                "Acceso denegado (MCP exclusivo del CEO). Configura DOCENTOS_SESSION_COOKIE "
                "o DOCENTOS_EMAIL + DOCENTOS_PASSWORD del CEO en ~/.giantucchi/secrets/."
            )
        if email.strip().lower() not in _allowed_ceo_emails():
            raise PermissionError("Acceso denegado: el correo configurado no pertenece al CEO autorizado.")
        res = self._raw_request("POST", "/api/auth/login", {"email": email, "password": password}, auth=False)
        if isinstance(res, dict) and res.get("requiresTwoFactor"):
            raise PermissionError(
                "La cuenta del CEO tiene 2FA activo. Configura DOCENTOS_SESSION_COOKIE con una sesión verificada."
            )
        self._logged_in = True
        self._verified_ceo = None

    def require_ceo(self) -> dict[str, Any]:
        """Verifica en DocentOS que la sesión pertenece al CEO (ADMIN + correo autorizado)."""
        if self._verified_ceo is not None:
            return self._verified_ceo
        self._ensure_login()
        me = self._raw_request("GET", "/api/auth/me", auth=False)
        user = me.get("user") if isinstance(me, dict) else None
        if not isinstance(user, dict) or not user.get("id"):
            raise PermissionError("Acceso denegado: no hay sesión válida de DocentOS para verificar identidad del CEO.")
        role = str(user.get("role") or "").upper()
        email = str(user.get("email") or "").strip().lower()
        allowed = _allowed_ceo_emails()
        if role != "ADMIN" or email not in allowed:
            raise PermissionError(
                f"Acceso denegado: este MCP de DocentOS es exclusivo del CEO (ADMIN autorizado). "
                f"Sesión actual no autorizada (role={role or 'NONE'})."
            )
        if user.get("isActive") is False:
            raise PermissionError("Acceso denegado: la cuenta de sesión está inactiva.")
        self._verified_ceo = {
            "id": user.get("id"),
            "name": user.get("name"),
            "email": user.get("email"),
            "role": role,
        }
        return self._verified_ceo

    def _raw_request(
        self,
        method: str,
        path: str,
        body: dict[str, Any] | None = None,
        params: dict[str, Any] | None = None,
        use_integration_token: bool = False,
        auth: bool = True,
        timeout: int = 25,
    ) -> Any:
        if auth and not use_integration_token:
            self.require_ceo()
        url = f"{self.base_url}{path}"
        if params:
            clean = {k: v for k, v in params.items() if v is not None and v != ""}
            if clean:
                url = f"{url}?{urllib.parse.urlencode(clean)}"
        data = json.dumps(body).encode("utf-8") if body is not None else None
        headers = self._headers(use_integration_token=use_integration_token, has_body=data is not None)
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        try:
            with self.opener.open(req, timeout=timeout) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                return json.loads(raw) if raw.strip() else {"ok": True, "status": resp.status}
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                self._verified_ceo = None
            err_body = e.read().decode("utf-8", errors="replace")
            try:
                err_json = json.loads(err_body)
                msg = err_json.get("error") or err_json.get("message") or err_body[:400]
            except Exception:
                msg = err_body[:400]
            raise RuntimeError(f"HTTP {e.code} en {method} {path}: {msg}") from None
        except urllib.error.URLError as e:
            raise RuntimeError(f"Error de conexión con {self.base_url}: {e.reason}") from None

    def get(self, path: str, params: dict[str, Any] | None = None, auth: bool = True) -> Any:
        return self._raw_request("GET", path, params=params, auth=auth)

    def post(
        self,
        path: str,
        body: dict[str, Any] | None = None,
        use_integration_token: bool = False,
        auth: bool = True,
    ) -> Any:
        if use_integration_token:
            # Incluso las integraciones disparadas desde este MCP exigen identidad CEO.
            self.require_ceo()
        return self._raw_request("POST", path, body=body or {}, use_integration_token=use_integration_token, auth=auth)

    def put(self, path: str, body: dict[str, Any] | None = None, auth: bool = True) -> Any:
        return self._raw_request("PUT", path, body=body or {}, auth=auth)


def _sb_get(path: str, schema: str = "public", timeout: int = 20) -> Any:
    key = _read_secret("SUPABASE_SERVICE_ROLE_KEY", "sb_service_role")
    if not key:
        raise RuntimeError("Falta SUPABASE_SERVICE_ROLE_KEY (o ~/.giantucchi/secrets/sb_service_role).")
    url = f"{_sb_url()}/rest/v1/{path}"
    req = urllib.request.Request(
        url,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Accept": "application/json",
            "Accept-Profile": schema,
            "User-Agent": "docentos-ceo-mcp/2.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8", errors="replace"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:300]
        raise RuntimeError(f"HTTP {e.code} en sb.giantucchi.com ({schema}/{path.split('?')[0]}): {detail}") from None


CLIENT = DocentosClient()


def _q(val: str) -> str:
    return urllib.parse.quote(str(val).strip(), safe="")


def _courses_list_from(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        items = payload.get("courses") or payload.get("data") or []
        if isinstance(items, list):
            return items
    return []


def _match_career(
    careers: list[dict[str, Any]],
    vacancy_id: str | None = None,
    department: str | None = None,
    text: str | None = None,
) -> dict[str, Any] | None:
    if vacancy_id:
        for c in careers:
            if vacancy_id in (c.get("sbVacancyIds") or []):
                return c
    dep_n = _norm(department or "")
    txt_n = _norm(f"{text or ''} {department or ''}")
    if dep_n:
        for c in careers:
            for d in (c.get("sbDepartments") or []):
                if _norm(d) == dep_n or _norm(d) in dep_n or dep_n in _norm(d):
                    return c
    for c in careers:
        for kw in (c.get("sbJobTitleKeywords") or []):
            kwn = _norm(kw)
            if kwn and kwn in txt_n:
                return c
    return None


def _load_sb_mentorships(active_only: bool = True) -> dict[str, Any]:
    profiles = _sb_get("profiles?select=id,full_name,email,role,user_type,status,department,job_title,current_level,total_points,last_active_at&limit=1000")
    rrhh = _sb_get("v_rrhh_personal?select=user_id,colaborador,poblacion,tipo,vinculo,departamento,jornada,weekly_hours&limit=1000")
    activities = _sb_get("v_actividades_asignadas_estado?select=id,tipo,proyecto_nombre,titulo,prioridad,fecha_objetivo,asignado_email,asignado_nombre,rol_asignacion,estado_actual&limit=500")

    mentees = []
    for p in profiles:
        ut = str(p.get("user_type") or "").lower()
        jt = str(p.get("job_title") or "").lower()
        if ut == "mentee" or "mentee" in jt or "practicante" in jt:
            if active_only and p.get("status") != "active":
                continue
            mentees.append({
                "id": p.get("id"),
                "name": p.get("full_name"),
                "email": p.get("email"),
                "status": p.get("status"),
                "department": p.get("department"),
                "job_title": p.get("job_title"),
                "current_level": p.get("current_level"),
                "total_points": p.get("total_points"),
                "last_active_at": p.get("last_active_at"),
            })
    return {
        "total_mentees": len(mentees),
        "by_department": dict(Counter(m.get("department") or "Sin área" for m in mentees)),
        "rrhh_active_mentees": len([r for r in rrhh if str(r.get("tipo") or "").lower() == "mentee"]),
        "activities_total": len(activities),
        "activities_by_project": dict(Counter(a.get("proyecto_nombre") or "Sin proyecto" for a in activities)),
        "mentees": mentees,
        "recent_activities": activities[:40],
    }


def _load_sb_nextgen(status_filter: str | None = None, vacancy_id: str | None = None, limit: int = 100) -> dict[str, Any]:
    vacancies = _sb_get("vacancies?select=id,title,department,status,is_mentee_program,open_positions,target_role,cargo_title&limit=100", schema="talent_human")
    vmap = {v["id"]: v for v in vacancies}
    apps = _sb_get("applications?select=id,candidate_id,vacancy_id,status,decision,onboarding_stage,assigned_role,ecosystem_user_id,source,created_at,completed_at&order=created_at.desc&limit=500", schema="talent_human")
    reports = _sb_get("assessment_reports?select=application_id,verdict,overall_match_score&limit=500", schema="talent_human")
    rmap = {r["application_id"]: r for r in reports}

    filtered = []
    for a in apps:
        if status_filter and str(a.get("status") or "").lower() != status_filter.lower():
            continue
        if vacancy_id and a.get("vacancy_id") != vacancy_id:
            continue
        vac = vmap.get(a.get("vacancy_id"), {})
        rep = rmap.get(a.get("id"), {})
        filtered.append({
            "id": a.get("id"),
            "vacancy_id": a.get("vacancy_id"),
            "vacancy_title": vac.get("title"),
            "department": vac.get("department"),
            "is_mentee_program": vac.get("is_mentee_program"),
            "status": a.get("status"),
            "decision": a.get("decision"),
            "onboarding_stage": a.get("onboarding_stage"),
            "assigned_role": a.get("assigned_role"),
            "verdict": rep.get("verdict"),
            "match_score": rep.get("overall_match_score"),
            "created_at": a.get("created_at"),
        })

    return {
        "total_vacancies": len(vacancies),
        "total_applications": len(apps),
        "filtered_count": len(filtered),
        "by_status": dict(Counter(a.get("status") or "unknown" for a in apps)),
        "by_vacancy": dict(Counter((vmap.get(a.get("vacancy_id"), {}).get("title") or a.get("vacancy_id")) for a in apps)),
        "vacancies": vacancies,
        "applications": filtered[:max(1, min(limit, 200))],
    }


# --- Herramientas MCP (exclusivas del CEO) ---

def t_status(_args: dict[str, Any]) -> Any:
    health = CLIENT.get("/api/health", auth=False)
    version = CLIENT.get("/api/version", auth=False)
    ceo_ok = False
    ceo_info: dict[str, Any] | None = None
    ceo_reason: str | None = None
    try:
        ceo_info = CLIENT.require_ceo()
        ceo_ok = True
    except Exception as e:
        ceo_reason = str(e)
    return {
        "base_url": CLIENT.base_url,
        "ceo_only": True,
        "ceo_verified": ceo_ok,
        "ceo": ceo_info,
        "ceo_error": ceo_reason,
        "auth_mode": CLIENT.auth_mode(),
        "integration_token_configured": bool(CLIENT._integration_token),
        "sb_configured": bool(_read_secret("SUPABASE_SERVICE_ROLE_KEY", "sb_service_role")),
        "health": health,
        "version": version,
    }


def t_auth_me(_args: dict[str, Any]) -> Any:
    return {"ceo_verified": True, "user": CLIENT.require_ceo()}


def t_list_courses(args: dict[str, Any]) -> Any:
    CLIENT.require_ceo()
    data = CLIENT.get("/api/courses", auth=True)
    courses = _courses_list_from(data)
    category = str(args.get("category") or "").strip().lower()
    query = str(args.get("query") or "").strip().lower()
    include_modules = bool(args.get("include_modules", False))

    filtered = []
    for c in courses:
        cat = str(c.get("category") or "")
        title = str(c.get("title") or "")
        desc = str(c.get("description") or "")
        if category and category not in cat.lower():
            continue
        if query and query not in f"{title} {desc} {cat}".lower():
            continue
        modules = c.get("modules") or []
        item: dict[str, Any] = {
            "id": c.get("id"),
            "title": title,
            "category": cat,
            "published": c.get("published"),
            "price": c.get("price"),
            "currency": c.get("currency"),
            "moduleCount": len(modules),
            "videoCount": sum(len(m.get("videos") or []) for m in modules),
            "resourceCount": len(c.get("resources") or []),
        }
        if include_modules:
            item["modules"] = [
                {
                    "id": m.get("id"),
                    "order": m.get("order"),
                    "title": m.get("title"),
                    "videos": [
                        {"id": v.get("id"), "order": v.get("order"), "title": v.get("title"), "duration": v.get("duration")}
                        for v in (m.get("videos") or [])
                    ],
                }
                for m in modules
            ]
        filtered.append(item)
    return {"total": len(filtered), "courses": filtered}


def t_get_course(args: dict[str, Any]) -> Any:
    return CLIENT.get(f"/api/courses/{_q(args['course_id'])}", auth=True)


def t_verify_certificate(args: dict[str, Any]) -> Any:
    CLIENT.require_ceo()
    return CLIENT.get(f"/api/certificates/verify/{_q(args['code'])}", auth=False)


def t_admin_metrics(_args: dict[str, Any]) -> Any:
    return CLIENT.get("/api/admin/metrics", auth=True)


def t_create_course(args: dict[str, Any]) -> Any:
    body = {
        "title": args["title"],
        "description": args.get("description", ""),
        "category": args.get("category", "Mentoría Elite"),
        "price": args.get("price", 0),
        "currency": args.get("currency", "USD"),
        "published": bool(args.get("published", False)),
        "sequentialUnlock": bool(args.get("sequential_unlock", False)),
        "openToAllRegistered": bool(args.get("open_to_all_registered", False)),
    }
    if args.get("cover_image"):
        body["coverImage"] = args["cover_image"]
    return CLIENT.post("/api/admin/courses", body)


def t_create_module(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {"title": args["title"]}
    if args.get("description") is not None:
        body["description"] = args["description"]
    if args.get("order") is not None:
        body["order"] = args["order"]
    return CLIENT.post(f"/api/admin/courses/{_q(args['course_id'])}/modules", body)


def t_add_video(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {"title": args["title"], "sourceUrl": args["source_url"]}
    for src, dst in [("description", "description"), ("duration", "duration"), ("embed_url", "embedUrl")]:
        if args.get(src):
            body[dst] = args[src]
    return CLIENT.post(f"/api/admin/modules/{_q(args['module_id'])}/videos", body)


def t_list_quizzes(args: dict[str, Any]) -> Any:
    if args.get("course_id"):
        return CLIENT.get(f"/api/courses/{_q(args['course_id'])}/quiz-summary", auth=True)
    return CLIENT.get("/api/quizzes/all", auth=True)


def t_get_module_quiz(args: dict[str, Any]) -> Any:
    return CLIENT.get(f"/api/modules/{_q(args['module_id'])}/quiz", auth=True)


def t_list_users(args: dict[str, Any]) -> Any:
    data = CLIENT.get("/api/admin/users", auth=True)
    users = data.get("users", data) if isinstance(data, dict) else data
    if not isinstance(users, list):
        return data
    role = str(args.get("role") or "").strip().upper()
    query = str(args.get("query") or "").strip().lower()
    limit = max(1, min(int(args.get("limit", 50)), 200))
    out = []
    for u in users:
        if role and str(u.get("role") or "").upper() != role:
            continue
        if query and query not in f"{u.get('name','')} {u.get('email','')}".lower():
            continue
        out.append({k: u.get(k) for k in ("id", "name", "email", "role", "isActive", "strikes", "createdAt")})
    return {"total": len(out), "users": out[:limit]}


def t_list_enrollments(args: dict[str, Any]) -> Any:
    params = {}
    if args.get("course_id"):
        params["courseId"] = args["course_id"]
    if args.get("status"):
        params["status"] = args["status"]
    return CLIENT.get("/api/admin/enrollments", params=params, auth=True)


def t_upsert_enrollment(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {
        "userId": args["user_id"],
        "courseId": args["course_id"],
        "status": args.get("status", "ACTIVE"),
        "source": args.get("source", "ADMIN"),
    }
    if args.get("access_expires_at"):
        body["accessExpiresAt"] = args["access_expires_at"]
    return CLIENT.post("/api/admin/enrollments", body)


def t_integration_enroll(args: dict[str, Any]) -> Any:
    body = {
        "orderId": args["order_id"],
        "courseId": args["course_id"],
        "student": {
            "name": args["student_name"],
            "email": args["student_email"],
            "phone": args.get("student_phone"),
        },
        "payment": {
            "amount": float(args["amount"]),
            "currency": str(args.get("currency", "PEN")).upper(),
            "provider": args["provider"],
            "reference": args.get("reference"),
        },
    }
    return CLIENT.post("/api/integrations/enrollments", body, use_integration_token=True)


def t_mentor_overview(args: dict[str, Any]) -> Any:
    scope = str(args.get("include") or "all").lower()
    result: dict[str, Any] = {}
    if scope in ("all", "courses"):
        result["courses"] = CLIENT.get("/api/mentor/courses", auth=True)
    if scope in ("all", "mentees"):
        result["mentees"] = CLIENT.get("/api/mentor/mentees", auth=True)
    if scope in ("all", "requests"):
        result["access_requests"] = CLIENT.get("/api/mentor/access-requests", auth=True)
    if scope in ("all", "qna"):
        result["qna"] = CLIENT.get("/api/mentor/qna", auth=True)
    return result


def t_resolve_access_request(args: dict[str, Any]) -> Any:
    req_id = _q(args["request_id"])
    action = str(args["action"]).strip().lower()
    if action not in ("approve", "reject"):
        raise ValueError("action debe ser 'approve' o 'reject'.")
    body = {"note": args["note"]} if args.get("note") else {}
    return CLIENT.post(f"/api/mentor/access-requests/{req_id}/{action}", body)


def t_list_meetings(args: dict[str, Any]) -> Any:
    return CLIENT.get("/api/meetings/live" if args.get("live_only") else "/api/meetings", auth=True)


def t_create_meeting(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {
        "title": args["title"],
        "meetingType": args.get("meeting_type", "meet"),
        "meetingUrl": args["meeting_url"],
        "isLive": bool(args.get("is_live", False)),
    }
    for src, dst in [
        ("description", "description"),
        ("scheduled_at", "scheduledAt"),
        ("course_id", "courseId"),
        ("module_id", "moduleId"),
        ("recording_url", "recordingUrl"),
    ]:
        if args.get(src) is not None:
            body[dst] = args[src]
    return CLIENT.post("/api/meetings", body)


def t_toggle_meeting_live(args: dict[str, Any]) -> Any:
    body = {"isLive": bool(args["is_live"])} if args.get("is_live") is not None else {}
    return CLIENT.post(f"/api/meetings/{_q(args['meeting_id'])}/toggle-live", body)


def t_notifications(args: dict[str, Any]) -> Any:
    if args.get("mark_read"):
        return CLIENT.post("/api/notifications/read", {"ids": args["ids"]} if args.get("ids") else {})
    return CLIENT.get("/api/notifications", auth=True)


def t_listening_and_nps(args: dict[str, Any]) -> Any:
    scope = str(args.get("include") or "all").lower()
    out: dict[str, Any] = {}
    if scope in ("all", "listening"):
        out["listening"] = CLIENT.get("/api/admin/listening", auth=True)
    if scope in ("all", "nps"):
        out["nps"] = CLIENT.get("/api/admin/course-nps", auth=True)
    return out


def t_audit_logs(args: dict[str, Any]) -> Any:
    params = {"limit": int(args["limit"])} if args.get("limit") else {}
    return CLIENT.get("/api/admin/audit-logs", params=params, auth=True)


# --- Carreras / Rutas + Integración sb.giantucchi.com (solo CEO) ---

def t_list_careers(_args: dict[str, Any]) -> Any:
    return CLIENT.get("/api/careers", auth=True)


def t_get_career(args: dict[str, Any]) -> Any:
    return CLIENT.get(f"/api/careers/{_q(args['career_id_or_slug'])}", auth=True)


def t_create_career(args: dict[str, Any]) -> Any:
    body = {
        "slug": args["slug"],
        "title": args["title"],
        "description": args.get("description", ""),
        "area": args["area"],
        "entryRole": args.get("entry_role", "MENTEE"),
        "targetOutcome": args.get("target_outcome", ""),
        "sbVacancyIds": args.get("sb_vacancy_ids", []),
        "sbDepartments": args.get("sb_departments", []),
        "sbJobTitleKeywords": args.get("sb_job_title_keywords", []),
        "estimatedWeeks": int(args.get("estimated_weeks", 12)),
        "published": bool(args.get("published", True)),
        "order": int(args.get("order", 0)),
    }
    return CLIENT.post("/api/admin/careers", body)


def t_create_career_stage(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {
        "title": args["title"],
        "description": args.get("description", ""),
        "stageType": args.get("stage_type", "FORMATION"),
        "estimatedWeeks": int(args.get("estimated_weeks", 3)),
    }
    if args.get("order") is not None:
        body["order"] = int(args["order"])
    return CLIENT.post(f"/api/admin/careers/{_q(args['career_id'])}/stages", body)


def t_link_career_course(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {
        "courseId": args["course_id"],
        "required": bool(args.get("required", True)),
        "note": args.get("note"),
    }
    if args.get("order") is not None:
        body["order"] = int(args["order"])
    return CLIENT.post(f"/api/admin/careers/stages/{_q(args['stage_id'])}/courses", body)


def t_create_career_activity(args: dict[str, Any]) -> Any:
    body: dict[str, Any] = {
        "title": args["title"],
        "description": args.get("description", ""),
        "deliverable": args.get("deliverable"),
        "activityType": args.get("activity_type", "INTERNAL_TASK"),
        "externalRef": args.get("external_ref"),
        "required": bool(args.get("required", True)),
    }
    if args.get("order") is not None:
        body["order"] = int(args["order"])
    return CLIENT.post(f"/api/admin/careers/stages/{_q(args['stage_id'])}/activities", body)


def t_seed_default_careers(_args: dict[str, Any]) -> Any:
    return CLIENT.post("/api/admin/careers/seed-defaults", {})


def t_provision_averson_veterinaria(_args: dict[str, Any]) -> Any:
    return CLIENT.post("/api/admin/careers/seed-averson-veterinaria", {})


def t_sync_careers_from_sb(_args: dict[str, Any]) -> Any:
    return CLIENT.post("/api/admin/careers/sync-sb", {})


def t_sb_mentorships(args: dict[str, Any]) -> Any:
    CLIENT.require_ceo()
    return _load_sb_mentorships(active_only=bool(args.get("active_only", True)))


def t_sb_nextgen_applications(args: dict[str, Any]) -> Any:
    CLIENT.require_ceo()
    return _load_sb_nextgen(
        status_filter=args.get("status"),
        vacancy_id=args.get("vacancy_id"),
        limit=int(args.get("limit", 100)),
    )


def t_career_pipeline(_args: dict[str, Any]) -> Any:
    CLIENT.require_ceo()
    mentorships = _load_sb_mentorships(active_only=True)
    nextgen = _load_sb_nextgen(limit=100)
    careers: list[dict[str, Any]] = []
    careers_source = "docentos_api"
    try:
        res = CLIENT.get("/api/careers", auth=True)
        careers = res.get("careers", []) if isinstance(res, dict) else []
    except Exception:
        careers_source = "unavailable_deploy_pending"
        careers = []

    matched_mentees = []
    for m in mentorships["mentees"]:
        c = _match_career(careers, department=m.get("department"), text=m.get("job_title"))
        matched_mentees.append({
            **m,
            "matched_career": {"slug": c.get("slug"), "title": c.get("title")} if c else None,
        })

    matched_apps = []
    for a in nextgen["applications"]:
        c = _match_career(careers, vacancy_id=a.get("vacancy_id"), department=a.get("department"), text=a.get("vacancy_title"))
        matched_apps.append({
            **a,
            "matched_career": {"slug": c.get("slug"), "title": c.get("title")} if c else None,
        })

    return {
        "careers_source": careers_source,
        "careers_count": len(careers),
        "mentorships_summary": {
            "active_mentees": mentorships["total_mentees"],
            "by_department": mentorships["by_department"],
            "activities_total": mentorships["activities_total"],
            "activities_by_project": mentorships["activities_by_project"],
        },
        "nextgen_summary": {
            "vacancies": nextgen["total_vacancies"],
            "applications": nextgen["total_applications"],
            "by_status": nextgen["by_status"],
            "by_vacancy": nextgen["by_vacancy"],
        },
        "matched_mentees": matched_mentees,
        "recent_matched_applications": matched_apps[:40],
    }


def _schema(props: dict[str, Any], required: list[str] | None = None) -> dict[str, Any]:
    return {"type": "object", "properties": props, "required": required or []}


TOOLS: dict[str, tuple[Any, str, dict[str, Any]]] = {
    "docentos_status": (
        t_status,
        "Estado en vivo de DocentOS (/api/health y /api/version) y verificación de identidad del CEO (solo lectura básica).",
        _schema({}),
    ),
    "docentos_auth_me": (
        t_auth_me,
        "[CEO] Verifica la sesión y confirma que corresponde al CEO autorizado.",
        _schema({}),
    ),
    "docentos_list_courses": (
        t_list_courses,
        "[CEO] Lista cursos de DocentOS con conteo de módulos, lecciones y recursos.",
        _schema({
            "category": {"type": "string"},
            "query": {"type": "string"},
            "include_modules": {"type": "boolean"},
        }),
    ),
    "docentos_get_course": (
        t_get_course,
        "[CEO] Obtiene el detalle completo de un curso por ID.",
        _schema({"course_id": {"type": "string"}}, ["course_id"]),
    ),
    "docentos_verify_certificate": (
        t_verify_certificate,
        "[CEO] Verifica un certificado de DocentOS por código público.",
        _schema({"code": {"type": "string"}}, ["code"]),
    ),
    "docentos_admin_metrics": (
        t_admin_metrics,
        "[CEO] Métricas globales del panel de administración de DocentOS.",
        _schema({}),
    ),
    "docentos_create_course": (
        t_create_course,
        "[CEO] Crea un nuevo curso en DocentOS.",
        _schema({
            "title": {"type": "string"},
            "description": {"type": "string"},
            "category": {"type": "string"},
            "price": {"type": "number"},
            "currency": {"type": "string"},
            "published": {"type": "boolean"},
            "sequential_unlock": {"type": "boolean"},
            "open_to_all_registered": {"type": "boolean"},
            "cover_image": {"type": "string"},
        }, ["title"]),
    ),
    "docentos_create_module": (
        t_create_module,
        "[CEO] Crea un módulo dentro de un curso existente.",
        _schema({
            "course_id": {"type": "string"},
            "title": {"type": "string"},
            "description": {"type": "string"},
            "order": {"type": "integer"},
        }, ["course_id", "title"]),
    ),
    "docentos_add_video": (
        t_add_video,
        "[CEO] Agrega una lección/video a un módulo.",
        _schema({
            "module_id": {"type": "string"},
            "title": {"type": "string"},
            "source_url": {"type": "string"},
            "description": {"type": "string"},
            "duration": {"type": "string"},
            "embed_url": {"type": "string"},
        }, ["module_id", "title", "source_url"]),
    ),
    "docentos_list_quizzes": (
        t_list_quizzes,
        "[CEO] Lista quizzes/exámenes o el resumen por curso si se envía course_id.",
        _schema({"course_id": {"type": "string"}}),
    ),
    "docentos_get_module_quiz": (
        t_get_module_quiz,
        "[CEO] Obtiene el examen/quiz de un módulo por module_id.",
        _schema({"module_id": {"type": "string"}}, ["module_id"]),
    ),
    "docentos_list_users": (
        t_list_users,
        "[CEO] Lista usuarios de DocentOS con filtro por rol o búsqueda.",
        _schema({"role": {"type": "string"}, "query": {"type": "string"}, "limit": {"type": "integer"}}),
    ),
    "docentos_list_enrollments": (
        t_list_enrollments,
        "[CEO] Lista matrículas registradas en DocentOS.",
        _schema({"course_id": {"type": "string"}, "status": {"type": "string"}}),
    ),
    "docentos_upsert_enrollment": (
        t_upsert_enrollment,
        "[CEO] Crea o actualiza la matrícula de un usuario en un curso.",
        _schema({
            "user_id": {"type": "string"},
            "course_id": {"type": "string"},
            "status": {"type": "string"},
            "source": {"type": "string"},
            "access_expires_at": {"type": "string"},
        }, ["user_id", "course_id"]),
    ),
    "docentos_integration_enroll": (
        t_integration_enroll,
        "[CEO] Matrícula idempotente externa vía /api/integrations/enrollments.",
        _schema({
            "order_id": {"type": "string"},
            "course_id": {"type": "string"},
            "student_name": {"type": "string"},
            "student_email": {"type": "string"},
            "student_phone": {"type": "string"},
            "amount": {"type": "number"},
            "currency": {"type": "string"},
            "provider": {"type": "string", "enum": ["culqi", "transferencia", "creators_cn"]},
            "reference": {"type": "string"},
        }, ["order_id", "course_id", "student_name", "student_email", "amount", "provider"]),
    ),
    "docentos_mentor_overview": (
        t_mentor_overview,
        "[CEO] Vista consolidada de mentoría: cursos, mentees, solicitudes pendientes y Q&A.",
        _schema({"include": {"type": "string", "enum": ["all", "courses", "mentees", "requests", "qna"]}}),
    ),
    "docentos_resolve_access_request": (
        t_resolve_access_request,
        "[CEO] Aprueba o rechaza una solicitud de acceso de un mentee.",
        _schema({
            "request_id": {"type": "string"},
            "action": {"type": "string", "enum": ["approve", "reject"]},
            "note": {"type": "string"},
        }, ["request_id", "action"]),
    ),
    "docentos_list_meetings": (
        t_list_meetings,
        "[CEO] Lista reuniones/actividades en vivo programadas o activas.",
        _schema({"live_only": {"type": "boolean"}}),
    ),
    "docentos_create_meeting": (
        t_create_meeting,
        "[CEO] Crea una reunión o actividad en vivo en DocentOS.",
        _schema({
            "title": {"type": "string"},
            "meeting_url": {"type": "string"},
            "meeting_type": {"type": "string", "enum": ["meet", "jitsi", "async_record"]},
            "description": {"type": "string"},
            "scheduled_at": {"type": "string"},
            "is_live": {"type": "boolean"},
            "course_id": {"type": "string"},
            "module_id": {"type": "string"},
            "recording_url": {"type": "string"},
        }, ["title", "meeting_url"]),
    ),
    "docentos_toggle_meeting_live": (
        t_toggle_meeting_live,
        "[CEO] Activa o desactiva el estado en vivo de una reunión.",
        _schema({"meeting_id": {"type": "string"}, "is_live": {"type": "boolean"}}, ["meeting_id"]),
    ),
    "docentos_notifications": (
        t_notifications,
        "[CEO] Consulta notificaciones del CEO o las marca como leídas.",
        _schema({"mark_read": {"type": "boolean"}, "ids": {"type": "array", "items": {"type": "string"}}}),
    ),
    "docentos_listening_and_nps": (
        t_listening_and_nps,
        "[CEO] Consulta buzón de escucha y encuestas NPS de cursos.",
        _schema({"include": {"type": "string", "enum": ["all", "listening", "nps"]}}),
    ),
    "docentos_audit_logs": (
        t_audit_logs,
        "[CEO] Consulta registros recientes de auditoría de DocentOS.",
        _schema({"limit": {"type": "integer"}}),
    ),
    "docentos_list_careers": (
        t_list_careers,
        "[CEO] Lista carreras y rutas de aprendizaje configuradas en DocentOS.",
        _schema({}),
    ),
    "docentos_get_career": (
        t_get_career,
        "[CEO] Obtiene la ruta exacta (etapas, cursos y actividades internas) de una carrera.",
        _schema({"career_id_or_slug": {"type": "string"}}, ["career_id_or_slug"]),
    ),
    "docentos_create_career": (
        t_create_career,
        "[CEO] Crea una carrera / ruta de aprendizaje vinculada a vacantes de nextgen y áreas de sb.giantucchi.com.",
        _schema({
            "slug": {"type": "string"},
            "title": {"type": "string"},
            "area": {"type": "string"},
            "description": {"type": "string"},
            "entry_role": {"type": "string"},
            "target_outcome": {"type": "string"},
            "sb_vacancy_ids": {"type": "array", "items": {"type": "string"}},
            "sb_departments": {"type": "array", "items": {"type": "string"}},
            "sb_job_title_keywords": {"type": "array", "items": {"type": "string"}},
            "estimated_weeks": {"type": "integer"},
            "published": {"type": "boolean"},
            "order": {"type": "integer"},
        }, ["slug", "title", "area"]),
    ),
    "docentos_create_career_stage": (
        t_create_career_stage,
        "[CEO] Crea una etapa o tramo dentro de una carrera existente.",
        _schema({
            "career_id": {"type": "string"},
            "title": {"type": "string"},
            "description": {"type": "string"},
            "stage_type": {"type": "string", "enum": ["ONBOARDING", "FORMATION", "INTERNAL_PRACTICE", "COLLABORATION", "CERTIFICATION"]},
            "estimated_weeks": {"type": "integer"},
            "order": {"type": "integer"},
        }, ["career_id", "title"]),
    ),
    "docentos_link_career_course": (
        t_link_career_course,
        "[CEO] Agrupa y vincula un curso existente de DocentOS a una etapa de carrera.",
        _schema({
            "stage_id": {"type": "string"},
            "course_id": {"type": "string"},
            "required": {"type": "boolean"},
            "note": {"type": "string"},
            "order": {"type": "integer"},
        }, ["stage_id", "course_id"]),
    ),
    "docentos_create_career_activity": (
        t_create_career_activity,
        "[CEO] Agrega una actividad interna o entregable a una etapa de carrera.",
        _schema({
            "stage_id": {"type": "string"},
            "title": {"type": "string"},
            "description": {"type": "string"},
            "deliverable": {"type": "string"},
            "activity_type": {"type": "string", "enum": ["INTERNAL_TASK", "SHADOWING", "PROJECT", "ASSESSMENT", "MENTORSHIP_CHECKIN"]},
            "external_ref": {"type": "string"},
            "required": {"type": "boolean"},
            "order": {"type": "integer"},
        }, ["stage_id", "title"]),
    ),
    "docentos_seed_default_careers": (
        t_seed_default_careers,
        "[CEO] Carga o actualiza las 6 carreras base de Giantucchi (incluye Full Stack, Arquitectura de Datos y Ciencia de Datos e IA).",
        _schema({}),
    ),
    "docentos_provision_averson_veterinaria": (
        t_provision_averson_veterinaria,
        "[CEO] Aprovisiona el curso y la ruta estrictamente privados de Medicina Veterinaria (UNMSM & UNFV) para averson@giantucchi.com.",
        _schema({}),
    ),
    "docentos_sync_careers_from_sb": (
        t_sync_careers_from_sb,
        "[CEO] Sincroniza mentorías activas y postulaciones seleccionadas de sb.giantucchi.com hacia carreras de DocentOS.",
        _schema({}),
    ),
    "docentos_sb_mentorships": (
        t_sb_mentorships,
        "[CEO] Lee en vivo desde sb.giantucchi.com las mentorías activas, roster RRHH y actividades asignadas.",
        _schema({"active_only": {"type": "boolean"}}),
    ),
    "docentos_sb_nextgen_applications": (
        t_sb_nextgen_applications,
        "[CEO] Lee en vivo desde sb.giantucchi.com (esquema talent_human) las vacantes, postulaciones e informes de evaluación de nextgen.giantucchi.com.",
        _schema({
            "status": {"type": "string"},
            "vacancy_id": {"type": "string"},
            "limit": {"type": "integer"},
        }),
    ),
    "docentos_career_pipeline": (
        t_career_pipeline,
        "[CEO] Cruza en vivo carreras de DocentOS con mentorías activas y postulaciones de nextgen.giantucchi.com desde sb.giantucchi.com.",
        _schema({}),
    ),
}


def handle_message(msg: dict[str, Any]) -> dict[str, Any] | None:
    method = msg.get("method")
    msg_id = msg.get("id")
    params = msg.get("params") or {}

    if msg_id is None:
        return None

    if method == "initialize":
        result = {
            "protocolVersion": params.get("protocolVersion", "2024-11-05"),
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "docentos", "version": "2.3.0"},
        }
        return {"jsonrpc": "2.0", "id": msg_id, "result": result}

    if method == "ping":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {}}

    if method == "tools/list":
        tools_list = [
            {"name": name, "description": desc, "inputSchema": schema}
            for name, (_, desc, schema) in TOOLS.items()
        ]
        return {"jsonrpc": "2.0", "id": msg_id, "result": {"tools": tools_list}}

    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        if name not in TOOLS:
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "error": {"code": -32602, "message": f"Herramienta desconocida: {name}"},
            }
        try:
            payload = TOOLS[name][0](args)
            text = json.dumps(payload, ensure_ascii=False, indent=2, default=str)[:MAX_OUTPUT_CHARS]
            return {"jsonrpc": "2.0", "id": msg_id, "result": {"content": [{"type": "text", "text": text}]}}
        except Exception as e:
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"isError": True, "content": [{"type": "text", "text": f"{type(e).__name__}: {e}"}]},
            }

    return {
        "jsonrpc": "2.0",
        "id": msg_id,
        "error": {"code": -32601, "message": f"Método no soportado: {method}"},
    }


def main() -> None:
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        resp = handle_message(msg)
        if resp is not None:
            sys.stdout.write(json.dumps(resp, ensure_ascii=False) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
