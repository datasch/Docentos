# DocentOS MCP Server (Exclusivo del CEO)

Servidor **MCP** (`stdio`, JSON-RPC 2.0, **sin dependencias externas**) para orquestar actividades, tareas, cursos, **carreras/rutas de aprendizaje**, mentoría, evaluaciones y métricas de **DocentOS**, combinado en vivo con **`sb.giantucchi.com`** (mentorías activas y postulaciones de **`nextgen.giantucchi.com`**).

## Control de acceso (Fail-Closed: solo CEO)

Todas las herramientas operativas y de datos validan `/api/auth/me` en DocentOS antes de ejecutarse:
1. Sesión autenticada válida (`DOCENTOS_SESSION_COOKIE` o `DOCENTOS_EMAIL` + `DOCENTOS_PASSWORD`).
2. `user.role === "ADMIN"`.
3. `user.email` incluido en `DOCENTOS_CEO_EMAILS` (por defecto únicamente **`mr@giantucchi.com`**).

Solo `docentos_status` responde el estado público básico (`/api/health`, `/api/version`) junto con `ceo_verified: true/false`.

## Configuración

Variables de entorno **o** archivos privados (`chmod 600`) dentro de `~/.giantucchi/secrets/`:

| Variable de entorno | Archivo alternativo | Uso |
| --- | --- | --- |
| `DOCENTOS_URL` | `docentos_url` | URL base (defecto: `https://docentos.giantucchi.com`) |
| `DOCENTOS_CEO_EMAILS` | `docentos_ceo_emails` | Lista blanca de correos del CEO (defecto: `mr@giantucchi.com`) |
| `DOCENTOS_SESSION_COOKIE` | `docentos_session_cookie` | Cookie de sesión (`docentos_session=...`) — recomendado si hay 2FA |
| `DOCENTOS_EMAIL` / `DOCENTOS_PASSWORD` | `docentos_email` / `docentos_password` | Login en tiempo de ejecución (`/api/auth/login`) |
| `DOCENTOS_INTEGRATION_TOKEN` | `docentos_integration_token` | Token Bearer para `/api/integrations/enrollments` |
| `SUPABASE_URL` | `sb_url` | Defecto: `https://sb.giantucchi.com` |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_service_role` | Lectura de mentorías (`public`) y postulaciones `nextgen` (`talent_human`) |

## Herramientas disponibles (35)

- **Estado y sesión:** `docentos_status`, `docentos_auth_me`.
- **Cursos, módulos, lecciones y exámenes:** `docentos_list_courses`, `docentos_get_course`, `docentos_verify_certificate`, `docentos_admin_metrics`, `docentos_create_course`, `docentos_create_module`, `docentos_add_video`, `docentos_list_quizzes`, `docentos_get_module_quiz`.
- **Alumnos, matrículas y mentoría:** `docentos_list_users`, `docentos_list_enrollments`, `docentos_upsert_enrollment`, `docentos_integration_enroll`, `docentos_mentor_overview`, `docentos_resolve_access_request`.
- **Actividades en vivo, notificaciones y feedback:** `docentos_list_meetings`, `docentos_create_meeting`, `docentos_toggle_meeting_live`, `docentos_notifications`, `docentos_listening_and_nps`, `docentos_audit_logs`.
- **Carreras / Rutas + cursos privados + `sb.giantucchi.com`:** `docentos_list_careers`, `docentos_get_career`, `docentos_create_career`, `docentos_create_career_stage`, `docentos_link_career_course`, `docentos_create_career_activity`, `docentos_seed_default_careers`, `docentos_provision_averson_veterinaria`, `docentos_sync_careers_from_sb`, `docentos_sb_mentorships`, `docentos_sb_nextgen_applications`, `docentos_career_pipeline`.
