# Changelog

Todos los cambios relevantes de DocentOS se documentarán en este archivo.

El formato sigue Keep a Changelog y el proyecto utilizará Versionado Semántico
cuando alcance su primera versión estable.

## Unreleased

### Planned

- Recuperar la variante `arm64` de las imágenes sobre runners ARM nativos, si
  algún despliegue llega a necesitarla.

## [2.4.0] - 2027-01-01

**No migra el esquema de base de datos.**

### Added

- **Motor cíclico de exámenes interactivos y plan de refuerzo para todas las carreras (`src/lib/quizReinforcement.ts`).** Tras cada intento no aprobado (y al regresar durante el tiempo de enfriamiento), el servidor calcula los temas débiles y los enlaza con la lección exacta que el alumno debe repasar —sin filtrar nunca la respuesta correcta ni la explicación—.
- **Panel de Diagnóstico y Plan de Refuerzo en `ModuleQuizCard.tsx` + enlace directo «Repasar lección».** Muestra barra de dominio vs meta, puntos faltantes, lista de temas a reforzar con acceso directo al video/guía en `CourseViewer.tsx` y pasos del ciclo antes del siguiente intento.
- **Dominio real de exámenes en `/careers` (`server/careerService.ts`, `CareerPathsView.tsx`).** Cada ruta de aprendizaje expone `quizMastery` (`passedQuizzes / totalQuizzes`, promedio de mejor puntaje y alerta de módulos pendientes de refuerzo).
- **Metadatos `topic` y `lessonOrder` en `QuizQuestion` (`server/quizService.ts`)** aplicados a las 30 preguntas de Medicina Veterinaria (`server/aversonVeterinariaContent.ts`).

### Changed

- **Progresión secuencial cíclica activada en Medicina Veterinaria (`server/privateCourses.ts`, `server.ts`).** `sequentialUnlock: true` exige completar las clases y aprobar el examen de cada fase (`≥ 80 %`) antes de abrir la siguiente; la auto-actualización en `GET /api/careers` y `GET /api/courses/:courseId` lo aplica automáticamente en producción.

## [2.3.4] - 2027-01-01

**No migra el esquema de base de datos.**

### Added

- **26 clases reales en video de YouTube en español para Medicina Veterinaria (`server/aversonVeterinariaContent.ts`).** Cada una de las 26 lecciones (Fases 1 a 6, nivel preuniversitario UNMSM Área C / UNFV) ahora incluye un video real público, embebible y verificado vía YouTube `oembed` (`source: 'YOUTUBE'`, `mimeType: 'video/youtube'`, duración real de `4:03` a `1:16:42`, sin duplicados), conservando las guías de estudio y los 6 exámenes por fase.

### Changed

- **Auto-actualización en producción (`server.ts`).** `GET /api/careers` y `GET /api/courses/:courseId` actualizan automáticamente las 26 lecciones de `course-averson-veterinaria-unmsm-unfv` cuando detectan que aún no están migradas a `source: 'YOUTUBE'`.

## [2.3.3] - 2027-01-01

**No migra el esquema de base de datos.**

### Added

- **Guías de estudio reales y 6 exámenes por fase para Medicina Veterinaria (`server/aversonVeterinariaContent.ts`).** Se incorporan 26 guías completas estructuradas (objetivo, conceptos clave, fórmulas/esquemas, ejemplo tipo DECO UNMSM/UNFV y errores frecuentes) y 6 `ModuleQuiz` de 5 preguntas cada uno (30 preguntas reales con explicación).
- **Lector interactivo de Guía de Estudio en `DocentOSPlayer.tsx`.** Las lecciones de lectura (`text/markdown`, `text/html`, `text/plain`) ya no muestran el reproductor negro en `0:00`: renderizan una vista legible y segura (sin `dangerouslySetInnerHTML`) con duración estimada, narración por voz en español (`speechSynthesis`) y enlace oficial de referencia.

### Fixed

- **`isDriveVideo()` y `supportsPlaybackTracking()` (`src/lib/videoParser.ts`).** Se excluyen los tipos de lectura (`text/markdown`, `text/html`, `text/plain`) para evitar tratar IDs de guía como videos de Google Drive y permitir marcar lecciones completadas sin el bloqueo del 90 % de reproducción.
- **Actualización idempotente automática en producción.** `provisionAversonVeterinariaCourse()` actualiza lecciones existentes y carga los 6 exámenes; `GET /api/careers` y `GET /api/courses/:courseId` auto-actualizan el curso privado si detectan lecciones antiguas o exámenes faltantes.

## [2.3.2] - 2027-01-01

**No migra el esquema de base de datos.**

### Fixed

- **Visibilidad y prioridad de la ruta privada en `/careers` (`aversonjzn@gmail.com` y `averson@giantucchi.com`).**
  - Se agrega `Cache-Control: no-store, private` y `Vary: Cookie` en `GET /api/careers` y `GET /api/careers/:idOrSlug` (y `cache: 'no-store'` en el fetch de `CareerPathsView.tsx`) para evitar respuestas anónimas en caché.
  - Búsqueda *case-insensitive* de usuarios en `provisionAversonVeterinariaCourse()` y auto-aprovisionamiento seguro desde `GET /api/careers` si entra un correo autorizado sin matrícula activa aún.
  - En `CareerPathsView.tsx`, las rutas con matrícula `ACTIVE` se ordenan primero y se seleccionan por defecto para no-admin.
- **Apertura y visibilidad de cursos privados (`published: false`) con matrícula activa.** Se actualizan `CourseOverview.tsx`, `ConstellationAppShell.tsx` y `src/lib/myLearning.ts` (y `accessReason` en `src/types.ts`) para que los cursos privados con acceso activo (`active_enrollment`, `mentorship_assignment`, `confirmed_payment`) abran correctamente sin mostrar «Este curso no está disponible» y aparezcan en «Mi Aprendizaje».

## [2.3.1] - 2027-01-01

**No migra el esquema de base de datos.**

### Added

- **Acceso dual al curso y ruta privados de Medicina Veterinaria (`server/privateCourses.ts`).** `AVERSON_ALLOWED_EMAILS` ahora incluye tanto `aversonjzn@gmail.com` como `averson@giantucchi.com`, matriculando a ambos en el mismo curso (`course-averson-veterinaria-unmsm-unfv`) y la misma ruta (`averson-medicina-veterinaria-unmsm-unfv`), ambos estrictamente privados (`published: false`, sin contraseñas fijas).
- **Gestión de inscripciones y límite de ruta activa en `/careers`.** Se añade validación para impedir auto-inscripción simultánea en múltiples rutas activas/pausadas (salvo `ADMIN`), además de endpoints y UI (`CareerPathsView.tsx`, i18n en 5 idiomas) para listar y asignar inscripciones por usuario o correo.

## [2.3.0] - 2027-01-01

**No migra el esquema de base de datos.**

### Added

- **Constructor visual de carreras y tramos en `/careers` (ADMIN).** Permite crear, editar y eliminar carreras, agregar/editar/eliminar etapas o tramos, agrupar cursos reales de DocentOS desde un selector (con orden, obligatoriedad y nota), desvincular cursos y gestionar actividades/entregables internos. Incluye botones de 1 clic para cargar las 6 carreras base (`POST /api/admin/careers/seed-defaults`) y aprovisionar el curso privado de Medicina Veterinaria para `averson@giantucchi.com` (`POST /api/admin/careers/seed-averson-veterinaria`).
- **Rastreador visual del camino («Estás aquí / Cuánto falta»).** Tarjeta superior con la etapa actual, porcentaje de avance, lecciones/cursos/actividades pendientes, semanas estimadas restantes, botón directo al siguiente curso y vista previa del próximo tramo. Timeline vertical conectado con nodos por estado (`COMPLETED`, `IN_PROGRESS`, `NEXT`, `UPCOMING`) y barras de progreso por etapa.
- **3 nuevas rutas solicitadas en `server/careerSeeds.ts` (6 totales).** Se incorporan `desarrollador-full-stack` (*Ruta del Desarrollador Full Stack*), `arquitectura-de-datos` (*Ruta de Arquitectura de Datos*) e `ingenieria-ciencia-datos-ia` (*Ruta de Ingeniería de Ciencia de Datos e IA*), además de `mentee-talento-humano`, `mentee-ciberseguridad` y `mentee-marketing-operaciones`.
- **Curso y ruta estrictamente privados de Medicina Veterinaria (UNMSM Área C / UNFV) para `averson@giantucchi.com`.** Módulo `server/privateCourses.ts` y CLI `scripts/seed-averson-veterinaria.ts` con 6 fases completas, 26 temas y 8 actividades. Se crea oculto (`published: false`, `openToAllRegistered: false`, `isDemo: false`) y sin contraseña hardcodeada (`passwordHash: null` si el usuario es nuevo).
- **Nuevos endpoints de gestión y seed.** `DELETE /api/admin/careers/:id`, `PUT`/`DELETE /api/admin/careers/stages/:stageId`, `DELETE /api/admin/careers/stages/:stageId/courses/:courseId`, `PUT`/`DELETE /api/admin/careers/activities/:activityId`, `POST /api/admin/careers/seed-defaults` y `POST /api/admin/careers/seed-averson-veterinaria`.
- **5 nuevas herramientas en el MCP exclusivo del CEO (`mcp/docentos_mcp.py`, 35 en total).** `docentos_create_career_stage`, `docentos_link_career_course`, `docentos_create_career_activity`, `docentos_seed_default_careers` y `docentos_provision_averson_veterinaria`, todas protegidas por `require_ceo()` (*fail-closed*).
- **Paridad i18n en los 5 idiomas (`es`, `en`, `fr`, `it`, `pt`).** Todas las etiquetas del constructor visual y del rastreador de progreso.

### Security

- **Aislamiento estricto de cursos y rutas no publicadas.** `GET /api/courses` y `listCareerPaths()` solo muestran elementos con `published: false` a `ADMIN` o a usuarios con matrícula `ACTIVE`/`COMPLETED` vigente. `GET /api/courses/:courseId` y `getCareerPathByIdOrSlug()` devuelven `404` a cualquier otro usuario o visitante.

## [2.2.0] - 2027-01-01

**Migra el esquema de base de datos** (`20270101120000_career_paths`).

### Added

- **Carreras y Rutas de Aprendizaje (`/careers`).** Nuevos modelos Prisma (`CareerPath`, `CareerStage`, `CareerStageCourse`, `CareerActivity`, `UserCareerEnrollment`, `CareerActivityCompletion`), API REST completa y vista web internacionalizada en 5 idiomas (`es`, `en`, `fr`, `it`, `pt`).
- **Integración con `sb.giantucchi.com` (mentorías y `nextgen.giantucchi.com`).** Lectura de mentorías activas (`public.profiles`, `v_rrhh_personal`, `v_actividades_asignadas_estado`) y vacantes/postulaciones (`talent_human.vacancies`, `applications`, `assessment_reports`) con emparejamiento automático y endpoint de sincronización `POST /api/admin/careers/sync-sb`.
- **Seed inicial de rutas Giantucchi (`scripts/seed-careers.ts`).** Incluye **Mentee de Talento Humano → Colaborador Giantucchi** (`vac_1789162895449_du0p`) y rutas para Datos, Full Stack & IA, Ciberseguridad y Marketing/Operaciones.
- **Servidor MCP exclusivo del CEO (`mcp/docentos_mcp.py`).** 30 herramientas `stdio` JSON-RPC 2.0 sin dependencias externas para orquestar DocentOS y `sb.giantucchi.com`, con bloqueo *fail-closed* para el CEO (`ADMIN` + correo autorizado en `DOCENTOS_CEO_EMAILS`).
- **Integración `creators_cn`.** Soporte para matrículas gratuitas del programa de creadores (`amount = 0`, excluidas del acceso pagado permanente) y script `npm run seed:creators`.

### Security

- **Vite actualizado a `^6.4.6`** para cerrar `GHSA-p4f5-76q4-ffq7` (RCE en servidor de desarrollo).
- **Eliminación de claves hardcodeadas de `sb.giantucchi.com`** en el flujo SSO de `server.ts` (solo por variables de entorno).

### Fixed

- **Traducciones de respuestas del servidor.** Se agregaron en `server/responseTranslations.ts` los mensajes de SSO, carreras, actividades y `creators_cn` para mantener en verde `tests/server-response-i18n.test.ts`.

## [2.1.10] - 2026-12-01

**No migra el esquema de base de datos.**

### Added

- **Detener los audios de voz.** En Audio TTS, en las guías de las lecciones y en el recorrido del asistente, el mismo botón que reproduce el audio pasa a «Detener» mientras suena. Al cerrar la lección o salir de Audio TTS, el audio se corta.

### Changed

- **El examen es un domo más de la ruta.** Sustituye a la tarjeta que cerraba cada módulo: tiene la misma forma que las lecciones, con un anillo dorado y un icono de examen, y se distingue si está bloqueado, disponible o aprobado. Ya no muestra el número de preguntas.
- **El orbe se detiene en el examen pendiente.** Al terminar las lecciones de un módulo, el orbe y el camino iluminado se quedan en su examen hasta aprobarlo, en vez de pasar a una lección bloqueada. Al aprobar el examen final, el orbe se queda en él.
- **Sin aviso de «Rendir el examen» bajo el video.** La lección anterior al examen se ve como las demás: el examen se abre solo al terminar el video.
- **Admin → Plugins:** se muestra siempre en lista; se retira la vista de tarjetas.

### Fixed

- **Volver a ver la última lección también lleva al examen.** Si ya estaba completada y el examen seguía pendiente, al terminar el video no se abría nada.
- **La ruta ya no ofrece iniciar lecciones bloqueadas por un examen anterior:** aplica la misma regla que el visor de lecciones.
- **Al entrar al curso se abre lo que corresponde:** la ruta espera a conocer los exámenes aprobados antes de abrir la siguiente lección o el examen.
- **«Ver más» de la última lección** ya no queda tapado por el examen del módulo.

### Security

- **Dependencia `cross-spawn` actualizada de 7.0.6 a 7.1.2** por un aviso crítico (GHSA-ghv9-86vm-4v8m). Solo afecta a Windows; los despliegues en contenedor no estaban expuestos.

## [2.1.9] - 2026-11-30

**No migra el esquema de base de datos.**

### Added

- **Encuesta NPS integrada dentro del visor de cursos:** reemplaza el modal emergente por una tarjeta inline con escala visual de 1 a 5 estrellas (equivalente a puntaje NPS 0–10), selección rápida por teclado (`1`–`5`) y etiquetas de perfil y objetivo al inicio del curso.
- **Promedio agrupado por curso y detalle interactivo por etapa en Admin → NPS:** en el detalle de cada estudiante, cada curso aparece una sola vez con el promedio NPS de las etapas respondidas (1, 2 o 3) y botones por etapa (`Inicio`, `Mitad`, `Final`) para inspeccionar el puntaje, comentario y fecha de cada etapa individualmente.

### Changed

- **Obligatoriedad selectiva de las encuestas NPS:** solo la encuesta final al completar el 100 % del curso es obligatoria; las encuestas de inicio y mitad son opcionales.
- **Pausa y bloqueo del reproductor durante la encuesta:** mientras la encuesta NPS está visible en pantalla, el reproductor pausa automáticamente el video (nativo o YouTube) y bloquea atajos de teclado e interacción hasta completarla u omitirla.

### Fixed

- **Tarjetas duplicadas por curso en el detalle NPS del alumno:** cursos evaluados en más de una etapa (por ejemplo, Mitad y Final) ya no se repiten como tarjetas separadas en el panel lateral de administración.

## [2.1.5] - 2026-11-27

**No migra el esquema de base de datos.**

### Fixed

- **Aprobar el examen ya no deja al alumno bloqueado.** Hasta la 2.1.4, tras ver «¡Aprobado!» había que volver a la clase y pulsar «Marcar como completado»; quien cerraba la ventana se quedaba con el módulo siguiente y el certificado bloqueados. Ahora, al aprobar, la última lección del módulo se completa sola si ya se vio, y el aprobado que cuenta es el del servidor.
- **Admin → Cursos:** Mentores, Temario y Editar vuelven a ir en una fila y «Publicar» / «Pasar a borrador» debajo, a todo el ancho; la vista de lista vuelve a mostrar un curso por fila con los botones alineados. «Publicar» ya no desaparece al pasar el ratón en modo claro.
- **Selectores sin huecos.** «Certificados | Contratos», «Lista | Tarjetas», «Resueltas | Solo pendientes», «Buscar por tema | Pegar URL de playlist» y similares ya no dejan una columna vacía a la derecha.
- **Recursos:** «Eliminar» ocupa todo el ancho bajo el selector de lección y «Abrir», en lista y en tarjetas.
- **Buzón de escucha:** el asunto de cada mensaje se ve completo, sin puntos suspensivos.

### Added

- **El examen es una lección propia en la ruta.** Después de las lecciones de cada módulo con examen aparece la parada «Examen del módulo N» (o «Examen final» en el último), bloqueada hasta completar las lecciones, disponible después y marcada al aprobarla. Al terminar la última lección del módulo se abre el examen y, aprobado, «Continuar» lleva al módulo siguiente o al certificado. El examen sigue siendo obligatorio para abrir el módulo siguiente y para el certificado; el progreso de las lecciones no cambia.

### Changed

- **Admin → Cursos:** «Pasar a borrador» usa el color de acento del tema, y en la vista de lista el estado (Publicado / Borrador) va arriba a la derecha.
- **Audio TTS:** la voz («Español (Latinoamérica…)») va en una línea aparte del nombre del mentor.
- **Modo claro:** «Desde YouTube con IA» y «Desde Google Drive» tienen hover con el color de acento.

## [2.1.4] - 2026-11-27

**No migra el esquema de base de datos.**

### Fixed

- **Examen de módulo en modo claro.** Las tarjetas de datos, las preguntas y las opciones se veían en un gris azulado lavado; ahora son blancas sobre el panel, la opción elegida se distingue con un borde claro del color de acento y el icono del examen usa el acento del tema en lugar de un violeta fijo.
- **Corrección y resultado legibles en modo claro.** Respuestas correctas e incorrectas y el aviso «Aprobado / Reprobado» usan un verde y un rojo con buen contraste; «Volver a la clase» y «Reintentar examen» se leen bien también cuando están deshabilitados.

## [2.1.3] - 2026-11-26

**Migración de esquema de base de datos:** esta versión añade el enum `CourseNpsStage` y la tabla `CourseNpsSurvey` en PostgreSQL (migración aditiva aplicada automáticamente al iniciar el contenedor; no altera ni elimina datos existentes).

### Added
- Encuestas de calidad NPS por etapas del curso (`Inicio`, `Mitad` y `Fin`) para estudiantes y panel de analítica NPS en administración (`Portada | NPS` → `NPS de calidad de cursos`).
- Notificaciones en tiempo real para nuevos mensajes y actividad en el buzón de escucha y alertas administrativas.
- Visualización de la URL de la lista de reproducción de YouTube y campo de enlace editable por cada video dentro de **Editar curso → Temario** para administradores y mentores (oculto en la API pública y sesiones de mentees).

### Changed
- Eliminación de raíz del subtítulo de rol en las tarjetas de testimonios («Lo que opinan nuestros mentees») en la portada pública y en el endpoint de testimonios.
- Unificación de la barra de pestañas subrayadas en `Recursos` (`Materiales | Videos Drive | Audio TTS`) y en `NPS` (`Buzón de Escucha | NPS de calidad de cursos`), ajuste compacto de los selectores `Portada | NPS` y `Catálogo | Recursos`, y título `Cursos`.
- Integración completa con los cambios de `2.0.3` (bloqueo de progreso al cambiar de curso, asignación a lección, preservación de ruta al recargar) y salida TAP explícita en el hook pre-push para Node 26.

### Fixed
- Contraste en modo claro para la insignia `Programa destacado` (incluyendo sincronización de color en modo navideño) y para botones `aria-pressed` sin interferir con pestañas segmentadas ni pestañas de portada.
- Normalización de URLs de video (YouTube, Google Drive o HTTPS) al editar el temario e invalidación automática de la duración cacheada cuando cambia el enlace del video.
- Paridad completa de claves de internacionalización (`es`, `en`, `fr`, `it`, `pt`) y mensajes localizados del servidor.

## [2.0.3] - 2026-11-26

**No migra el esquema de base de datos.** Es un arreglo de seguridad del progreso: tras desplegarlo, ya nadie puede desmarcar una lección completada.

### Fixed

- **El progreso de una lección completada ya no se puede borrar.** Hasta la 2.0.2, pulsar «Marcar como completado» varias veces desmarcaba la lección y eliminaba su registro, y el alumno veía retroceder su avance. Ahora el servidor rechaza cualquier desmarcado (`403 PROGRESS_LOCKED`) para todos los roles, administración incluida (en la 2.0.2 un administrador aún podía), y completar una lección que ya estaba completada no escribe nada, ni siquiera la fecha. El progreso que ya está en producción no se modifica.
- **Varios clics seguidos ya no lanzan peticiones duplicadas** al completar una lección.
- **Abrir o recargar un curso en el visor abría otro curso.** Con cursos guardados en el navegador, recargar `/learning/course/…` o entrar por un enlace podía llevar al último curso estudiado (o al primero) en lugar del pedido, y se cargaban sus videos. Ahora siempre se abre el curso de la dirección.
- **Botones de guardar a medias en las hojas laterales de Admin.** «Guardar mentores» (Admin → Cursos → Mentores) y «Crear curso» ocupaban solo la mitad del ancho, y «Cancelar» de «Editar curso» quedaba solo en media fila. Ahora los botones principales ocupan todo el ancho.

### Added

- **Contador dentro del botón de completar.** En los últimos 10 segundos del video, el propio botón muestra «Completando en N s» y, al llegar a cero, completa la lección y pasa a la siguiente. En la última lección de un módulo con examen sin aprobar no se muestra, porque ahí no se completa sola.
- **Asignar un recurso a una lección** desde Admin → Cursos → Recursos, con un selector en cada fila para los recursos que ya existían.

### Changed

- **Recursos sin lección ya no se repiten en todas las clases.** Los del módulo salen solo en la primera lección de su módulo y los del curso en la primera del curso; el resto de lecciones muestra solo los suyos.
- **«Misión completada» es una insignia fija**, no un botón: pastilla con borde verde y check.
- **Reproductor:** el botón de play usa el color de acento y las barras ya no se ven como un bloque gris en modo claro.
- **Modo claro, selectores y pestañas:** lo seleccionado se marca solo con el borde y la letra del acento, sin fondo tintado; lo no seleccionado no lleva borde. Afecta a Catálogo/Recursos, Todos/Publicados/Borradores, Lista/Tarjetas y la navegación de Cursos y de Mentoría.
- **Admin → Usuarios → Gestionar** y las insignias de rol, con más contraste en modo claro. Las acciones críticas («Dar un strike», «Suspender cuenta», «Reactivar cuenta») conservan su color pero más intenso, y un botón deshabilitado se ve gris y legible en lugar de lavado.
- **Colores y contraste en todo el sitio.** Tonos que en modo claro se veían tenues o demasiado fuertes pasan a los colores del tema; todos los textos auditados superan 5,5:1 en claro y 4,5:1 en oscuro.
- **Interfaz más sobria.** Sin brillos ni sombras de color, botones de un solo color en lugar de degradados, etiquetas sin mayúsculas forzadas, títulos menos gruesos y sin animaciones de pulso que no indicaban nada. Las decoraciones de Festividades no cambian.

## [2.0.2] - 2026-11-25

**Incluye una migración aditiva:** añade la columna opcional `videoId` (con índice y clave foránea) a la tabla `CourseResource`, para asignar un recurso a una lección. No toca datos existentes y se aplica sola al arrancar.

### Added

- **Recursos por lección.** En Admin → Cursos → Recursos, al crear un recurso se puede asignar a una lección concreta. El alumno ve en cada lección sus propios materiales; el material general del módulo y del curso queda recogido en un bloque plegable aparte, y ya no aparecen los de otros módulos. Si se borra una lección, sus recursos vuelven a su módulo en lugar de perderse.
- **Asignación automática al importar desde Google Drive.** Un archivo con el mismo nombre que un video (`03 Clase.mp4` y `03 Clase.pdf`) se asigna solo a esa lección. Los recursos que ya existían no se mueven solos: `npx tsx scripts/assign-resources-to-lessons.ts` muestra qué asignaría y, con `--apply`, lo guarda; los que no tengan pareja se asignan a mano.
- **Transición entre modo claro y oscuro.** El tema nuevo se revela como un círculo que nace en el botón, en lugar de cambiar de golpe. Con «reducir movimiento» solo hay un fundido corto.

### Changed

- **Las lecciones se completan solas.** En los últimos 10 segundos del video aparece una cuenta regresiva y, al terminar, la lección se marca como completada sin pulsar nada. Sigue exigiéndose haber visto el 90 % sin adelantar, y en la última lección de un módulo con examen no se completa hasta aprobarlo.
- **Una lección completada ya no se puede desmarcar.** El servidor rechaza la petición (`PROGRESS_LOCKED`); solo un administrador puede reiniciar el progreso.
- **Panel de recursos del visor.** Tiene altura limitada y su propio scroll sin barra visible, para que no haya doble scroll con la página.
- **Modo claro más legible.** Se subió el contraste de los textos atenuados del visor, de los chips de rol en Usuarios y de la insignia de notificaciones, y del botón bloqueado «Ver video para completar». La página ya no arranca con un fogonazo negro para quien usa modo claro.
- **Rediseño de detalles.** Estados vacíos de «Mi aprendizaje» como tarjeta, filas del temario de Admin en azul muy claro y menú «Filtros» de Admin con estados de hover y activo discretos.

### Fixed

- **Precio en la gestión de cursos de mentoría.** Se veía el texto `<3>USD</3>` literal; ahora se muestra con la moneda real del curso, o «Gratuito».
- **Botón de reproducir invisible en modo claro.** El ícono de «Ver lección» tenía el mismo color que el fondo del botón.
- **Menú «Filtros» de Admin en modo claro.** Cada opción aparecía como un botón con borde y la activa como un bloque pesado, por una regla global del tema claro.

## [2.0.1] - 2026-11-23

### Changed

- **Configuración de plugins con listas desplegables.** En Admin → Sistema → Plugins, los campos con opciones cerradas (como el modo de festividad en *Festividades y Ambientación Estacional* y el idioma por defecto en *AI YouTube Course Builder*) pasan a mostrarse como selectores desplegables en lugar de campos de texto libre, y la lista se abre superpuesta sin desplazar el resto de los ajustes.

### Removed

- **Escena de Papá Noel y chimenea en la portada navideña.** Se retiró la decoración lateral en la hero principal para mantener despejado el emblema de la plataforma.

## [2.0.0] - 2026-11-20

**Incluye una migración aditiva:** crea la tabla `ModerationEvent` (historial de moderación). No toca datos existentes y se aplica sola al arrancar.

### Changed

- **La plataforma tiene una imagen nueva.** El panel de administración, el
  catálogo, Mi aprendizaje, el reproductor, el inicio de sesión y el registro
  comparten los mismos espacios, bordes y botones.
- **El color de acento por defecto pasa de cian a ámbar.** Quien tuviera guardado
  el cian en la personalización verá el ámbar; se puede volver a elegir otro
  desde Admin → Sistema.
- **El reproductor se ordena en pestañas** (Clases, Recursos, Notas y Mentoría),
  con la guía de bienvenida arriba, un solo desplazamiento y botones del mismo
  tamaño en móvil y en escritorio.
- **Términos y privacidad, la firma al ingresar y la verificación de certificados**
  se presentan como un documento y no como ventanas de aplicación.
- **Los mensajes de éxito y error del panel salen como avisos** en la esquina, en
  vez de franjas dentro de la página.
- **El catálogo es más fácil de recorrer:** una sola barra con categoría, búsqueda
  y vista, y «Mostrar más» cuando hay muchos cursos.

### Added

- **Pestaña «Recursos» en el reproductor** con los materiales del módulo y del curso.
- **Buscador en Admin → Sistema.**
- **Al recargar dentro de un curso se vuelve a la misma lección y pestaña.**
- **Ambientación de temporada ajustable desde el plugin de festividades.**


- **Los strikes son trazables.** Cada strike puesto o quitado, suspensión y
  reactivación queda registrado con quién lo hizo, a quién y cuándo. En Admin →
  Personas → Directorio hay un botón «Historial» por persona.
- **Con 5 strikes la cuenta se suspende sola.** El máximo de strikes pasa de 100
  a 5; «+1 Strike» queda desactivado al llegar a 5 y una cuenta con 5 strikes no
  se puede reactivar hasta quitar uno. El panel avisa de la suspensión
  automática y de los errores del servidor.

- **La guía de voz lee en el idioma del texto.** Si el guion está en otro idioma
  que la voz elegida (por ejemplo, texto en inglés con voz española), se usa
  la voz de ese idioma. La detección usa `tinyld` (variante ligera, unos 69 KB,
  limitada a es/en/pt/fr/it) y solo cambia de voz cuando el resultado es claro;
  con textos muy cortos se respeta la voz elegida.

### Fixed

- **La guía de voz (TTS) podía quedarse muda.** Chrome ignoraba el audio lanzado
  justo después de cancelar el anterior, cortaba los guiones largos y dejaba la
  cola atascada. Ahora el guion se reproduce por fragmentos, con reintento si el
  motor no arranca y sin dejar el botón «reproduciendo» si falla. La
  previsualización del panel de administración usa la misma ruta que las lecciones.

## [1.1.3] - 2026-11-17

**Esta versión no migra el esquema de la base de datos.** No hace falta cambiar variables en Coolify: basta con actualizar las imágenes y reiniciar.

### Added

- **Toda la interfaz está disponible en cinco idiomas.** Español, inglés,
  portugués, francés e italiano, también en el panel de mentor, el de
  administración y los plugins. El idioma se elige en el selector de la barra;
  se recuerda en el navegador y, si la persona no ha elegido, se usa el de la
  instancia. Los correos no cambian y siguen saliendo como hasta ahora.
- **Términos y privacidad en cinco idiomas, con un diseño nuevo.** Cada texto
  tiene resumen, índice, barra de avance y el sello del documento. Las
  traducciones son de cortesía y avisan de ello, con un botón para leer el
  original en español. Las firmas ya registradas siguen siendo válidas porque
  siempre se firma el texto original. Conviene que alguien con criterio legal
  revise las traducciones.
- **Se puede quitar un strike puesto por error.** En Admin → Personas →
  Directorio hay un botón «−1 Strike» junto a «+1 Strike»; queda desactivado si
  la persona no tiene strikes.
- **Los mensajes de error del servidor salen en el idioma de la aplicación.**
  Unos 200 avisos (acceso denegado, validaciones, fallos al guardar…) se
  traducen según el idioma elegido, no según el del navegador.

### Changed

- **Las notificaciones se muestran en el idioma activo**, incluidas las que ya
  estaban guardadas («Nueva pregunta de…», «Tu consulta fue respondida»).
- **Las fechas y horas siguen el idioma elegido** y no el del navegador.
- **Pasar un strike o suspender a una persona ya no devuelve al panel a
  «Inicio».** Se queda en el directorio donde estaba trabajando.
- **El servidor rechaza cantidades de strikes no válidas.** Antes aceptaba
  cualquier número, incluso negativos; ahora solo admite enteros de 0 a 100.
- **La integración continua valida los idiomas:** comprueba que ningún idioma
  tenga claves de menos y que no queden textos sueltos sin traducir.

### Fixed

- **La etiqueta «MENTOR» de la lista de usuarios del panel de administración
  se veía rota** («key 'mentor (es)' returned an object instead of string»).

## [1.1.2] - 2026-11-16

**Esta versión no migra el esquema de la base de datos.**

### Fixed

- **El enlace del correo de recuperación no abría el formulario.** Al pulsar el
  enlace «restablecer contraseña» se cargaba la página de inicio y había que
  volver a abrir el acceso a mano. Ahora el enlace abre directamente el
  formulario para elegir la nueva contraseña.
- **Los fallos al enviar el correo de recuperación pasaban desapercibidos.**
  DocentOS siempre decía «se enviaron las instrucciones» aunque el envío
  fallara. La pantalla sigue diciendo lo mismo (por seguridad, no revela si la
  cuenta existe), pero ahora cada fallo queda en los logs del servidor como
  `password_reset.delivery_failed`, con el motivo. Si no hay ningún canal de
  envío configurado, se registra `password_reset.not_configured` y se avisa al
  arrancar. También se avisa si `APP_URL` apunta a `localhost`, porque los
  enlaces de los correos no funcionarían fuera del servidor.

### Added

- **Envío del correo de recuperación por SMTP propio (opcional).** Con las
  variables nuevas `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`,
  `SMTP_PASS` y `MAIL_FROM`, DocentOS envía el correo directamente (Gmail,
  Outlook, el correo del dominio, Brevo, Resend…) y comprueba las credenciales
  al arrancar. **Si `SMTP_HOST` queda vacío, todo sigue igual:** el correo se
  entrega por el webhook configurado en `PASSWORD_RESET_WEBHOOK_URL` (n8n),
  exactamente como hasta ahora. No hace falta cambiar nada en Coolify.
- **El «Buzón de escucha» flotante se puede cerrar.** Tiene una «x» dentro del
  propio botón; al cerrarlo se desliza hasta el pie de página, junto al enlace
  de GitHub, desde donde se sigue pudiendo abrir. Al recargar la página vuelve
  a aparecer flotando.

### Changed

- **El saludo de la portada usa solo el primer nombre.** «Continúa tu
  aprendizaje, Juan» en lugar del nombre completo con apellidos; los
  tratamientos como «Prof.» o «Dra.» y las etiquetas de rol se omiten.
- **El pie de página ya no deja un hueco vacío debajo.**
- **La imagen Docker se construye más rápido**: los permisos de los archivos se
  asignan al copiarlos en lugar de recorrer después todo `node_modules`.

## [1.1.1] - 2026-11-13

**Esta versión no migra el esquema de la base de datos.**

### Fixed

- **La notificación «Tu consulta fue respondida» llevaba al curso equivocado.**
  Si el alumno preguntaba en un curso y después pasaba a otro, al pulsar el
  aviso de respuesta se abría el último curso que había visitado en lugar del
  curso donde hizo la pregunta. Ahora el aviso abre el curso correcto, en la
  misma lección de la pregunta y con la pestaña Mentoría abierta, para que la
  respuesta se vea al instante. Si esa lección ya estaba abierta, cambia a la
  conversación sin recargar.

## [1.1.0] - 2026-11-12

**Esta versión migra el esquema de la base de datos** (migración aditiva
`20261112170000_realtime_notifications`: tabla nueva `Notification`). Se aplica
sola al arrancar y no modifica datos existentes.

### Added

- **Notificaciones en vivo de las consultas de mentoría.** Cuando un alumno
  pregunta en una lección, los mentores asignados a ese curso y los
  administradores reciben el aviso al instante: un mensaje emergente, una
  campana con contador en la barra superior, y la bandeja de consultas del
  mentor se actualiza sola, sin recargar la página. Cuando el mentor responde,
  el alumno recibe «Tu consulta fue respondida» y, si tiene abierta esa lección,
  ve la respuesta sin salir del video.
- **Los avisos quedan guardados:** quien estaba desconectado los encuentra al
  volver. Desde la campana se abren directamente las consultas (mentor) o el
  curso (alumno), y se pueden marcar como leídos.
- **Indicador de carga en el reproductor.** Aparece en el mismo momento en que
  se pulsa play, en el centro, donde estaba el botón, sin oscurecer el video.
  En los cortes a mitad del video solo se muestra si la espera dura más de
  medio segundo.

### Changed

- **Completar una lección es decisión del alumno.** Al ver el 90% del video el
  botón cambia de «Ver video para completar» a «Marcar como completado» con una
  animación, y es el alumno quien la completa. Ya no se completa sola.
- **No se puede saltar a la lección siguiente sin completar la actual.** Las
  flechas sobre el video, el botón «siguiente» del reproductor, la barra móvil y
  el temario siguen la misma regla que la Ruta Cósmica. Mientras tanto la
  flecha muestra un candado. Hacia atrás siempre se puede ir.
- **Los videos de Google Drive se reproducen de forma fluida.** El servidor
  guarda cada video completo en disco la primera vez que alguien lo abre y,
  desde entonces, reproducir, adelantar o volver a la lección no espera a
  Google, que tardaba entre 1,5 y 7 s por tramo y congelaba los videos pesados.
  Se reproduce mientras baja. Espacio por defecto: 2 GB (`DRIVE_STREAM_CACHE_MB`,
  `0` la desactiva). La lección siguiente se descarga después de la actual, sin
  quitarle velocidad.
- **Las lecciones muestran su duración real** en cuanto se conoce, en lugar de
  la estimación por tamaño que se hacía al importar desde Drive (por ejemplo,
  «0:24» en vez de «8:29»).

### Fixed

- **Un mentor asignado a un curso no podía responder sus consultas.** Si no
  tenía alumnos asignados, recibía un error de acceso al abrir las lecciones o
  responder. Ahora el mentor del curso tiene acceso a él.

### Notas para el despliegue

- La caché de video usa la carpeta temporal del contenedor y se vacía al
  reiniciar; cada video se vuelve a descargar de Drive la primera vez que se
  abre. Asegúrate de que el servidor tenga al menos 2 GB libres o ajusta
  `DRIVE_STREAM_CACHE_MB`.
- Las notificaciones usan una conexión abierta por pestaña (Server-Sent Events).
  Si hay un proxy delante, no debe acumular las respuestas de
  `/api/notifications/stream`. El servidor ya envía `X-Accel-Buffering: no` y un
  mensaje cada 25 s para que no se corte la conexión.
- Los videos de 1080p a 20 Mbps pesan unas 8 veces más de lo necesario para una
  clase. Se recomienda comprimirlos antes de subirlos con
  `ffmpeg -i video.mp4 -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 128k -movflags +faststart salida.mp4`.

## [1.0.3] - 2026-11-12

**Esta versión migra el esquema de la base de datos** (migración aditiva
`20261112150000_video_watch_tracking`: tabla nueva `VideoWatch` y dos columnas
opcionales en `VideoDriveLink`). Se aplica sola al arrancar y no modifica datos
existentes.

### Fixed

- **El reproductor de YouTube se quedaba en 00:00 y no respondía a play/pausa.**
  El reproductor propio no completaba el saludo con YouTube, que ignoraba sus
  mensajes. Ahora el tiempo avanza y los controles funcionan.
- **Una lección se podía dar por vista sin verla.** Los videos de Google Drive
  contaban como vistos con solo abrirlos, y en YouTube bastaba con arrastrar la
  barra hasta el final.

### Changed

- **La siguiente lección se desbloquea al ver el 90% del video «de forma
  limpia»**, en Google Drive y en YouTube. Solo cuenta lo reproducido de verdad:
  adelantar con la barra o con +10 s no suma, repetir un tramo no cuenta dos
  veces y ver a 1.5x o 2x sí cuenta.
- **Al llegar al 90% la lección se completa sola** y se abre la siguiente sin
  sacar al alumno del video; al terminar el video avanza como antes al pulsar
  «completar». Si es la última lección de un módulo con examen sin aprobar, la
  lección queda vista y completarla sigue pidiendo el examen.
- **El servidor decide el 90%.** Completar una lección medida sin haberla visto
  responde `409` con el código `WATCH_REQUIRED`. Las lecciones ya completadas
  antes de esta versión se conservan y no se revisan.
- **El botón de la lección muestra el avance** («Visto 67%») o «Ver video para
  desbloquear» mientras no hay datos.

### Notas para el despliegue

- Las marcas locales de «visto pero no completado» de versiones anteriores se
  descartan: el alumno tendrá que ver esos videos de nuevo.
- Vimeo, Loom y los iframes pegados no se pueden medir y siguen sin exigir el
  90%.
- Sin credenciales de Google Drive, la duración del video la fija el primero que
  lo reproduce; un mentor o administrador que abra la lección la corrige. Con
  credenciales se toma de los metadatos de Drive.
- Si el stream de Drive falla (por ejemplo, por la cuota diaria por archivo), el
  alumno no puede avanzar en esa lección hasta que vuelva a reproducirse.

## [1.0.2] - 2026-11-11

**Esta versión no migra el esquema de la base de datos.**

### Fixed

- **Endurecimiento de rutas privadas (admin/mentor):** el acceso no autorizado a `/admin`, `/admin/plugins` y `/mentor/dashboard` ahora recibe un 404 que no revela la existencia de la página (en lugar de 401/403). Las páginas privadas se sirven con `Cache-Control: no-store` y, si la validación de sesión falla por infraestructura, se responde 503 sin filtrar detalles internos. El cliente bloquea además la renderización de vistas privadas hasta verificar el rol.

### Added

- **Rediseño de los paneles de administración y mentoría** con el sistema de estilos «academy»: `AdminDashboard`, `MentorDashboard` y el gestor de plugins adoptan los tokens de color (canvas, superficie, tinta, acento cian) y la tipografía Manrope/Source Sans 3.
- **Navegación modular del panel de administración** (`adminNavigation`) y **configuración del personalizador** (`customizerConfig`), con refinamiento del aplicador de temas.

### Changed

- **Página 404 de rutas privadas alineada al sistema academy** (mismo motivo `orbit-line`, paleta y tipografía del rediseño) para que el error no se vea distinto al resto de la interfaz.

## [1.0.1] - 2026-11-11

**Esta versión no migra el esquema de la base de datos.**

### Fixed

- **Gestor de Evaluaciones & Exámenes con IA**: Resuelta la discrepancia donde la opción marcada como correcta contradecía la justificación pedagógica explicada por la IA. Se implementó un contrato semántico explícito (`correctAnswer` textual y `distractors`) que elimina la alucinación de índices posicionales en los modelos de lenguaje.
- **Barajado Determinista de Opciones**: La distribución aleatoria de las respuestas de examen ahora es gestionada exclusivamente por el backend mediante el algoritmo Fisher-Yates, eliminando conflictos de doble aleatorización entre el modelo de IA y el servidor.
- **Conciliación Semántica de Opciones**: Guardián semántico automático que detecta desalineaciones léxicas entre opciones y justificaciones pedagógicas, corrigiendo de forma transparente el índice hacia la opción verdadera.
- **Detección Visual en Tiempo Real**: El modal del gestor de exámenes ahora avisa a los mentores y administradores en tiempo real si una justificación describe una opción distinta a la marcada, ofreciendo un botón para corregirla en un clic y un botón de auto-conciliación global.

### Added

- **Script de Auditoría y Reparación para Producción**: Nueva herramienta CLI (`npx tsx scripts/reconcile-quiz-answers.ts`) con modo de simulación segura (dry run) y modo de reparación activa (`--fix`) para corregir inconsistencias en exámenes ya creados en bases de datos de producción.
- **Endpoint Administrativo de Conciliación**: Ruta protegida `POST /api/quizzes/audit-repair` para auditar y reparar evaluaciones desde la consola administrativa con registro de auditoría.

## [1.0.0] - 2026-11-10

**Esta versión migra el esquema de la base de datos.** Añade la tabla `CourseMentor`
para la gestión y asignación granular de cursos a mentores con aislamiento estricto.
Se recomienda realizar backup antes de desplegar. Las migraciones se aplican
automáticamente al arrancar.

### Added

- **Soporte multilingüe integral (i18n)**: Localización completa en 5 idiomas
  (Español, Inglés, Portugués, Francés e Italiano) abarcando navegación,
  catálogo, visor estelar de lecciones, paneles de administración, paneles de
  mentoría, modales de términos y contratos de aprendizaje.
- **Asignación granular y aislamiento de cursos para mentores**: Nueva entidad
  `CourseMentor` que permite asignar formalmente cursos a mentores específicos,
  aislando estrictamente la visibilidad de estudiantes, progreso y evaluaciones
  entre distintos mentores.
- **Acceso para invitados y compartición social de cursos**: Capacidad de compartir
  cursos mediante enlaces directos con vista previa para visitantes no registrados
  y botón de solicitud directa de mentoría en un clic.
- **Estandarización de categorías y búsqueda neuronal**: Sistema oficial de
  categorización con filtros interactivos y búsqueda semántica de cursos.
- **Blindaje de seguridad y estrangulamiento de tasa (Rate Limiting)**: Protección
  reforzada contra ataques de fuerza bruta en inicio de sesión por IP y cuenta,
  con almacenamiento de intentos y cabeceras de respuesta estándar.

### Changed

- **Interactividad total en tarjetas de cursos**: Las tarjetas en el catálogo y en
  la sección de aprendizaje ahora responden al clic en cualquier área (portada,
  título, progreso o contenedor) con soporte accesible de teclado.
- **Auto-navegación al orbe y apertura automática de lección**: Al acceder a un
  curso, la interfaz guía suavemente al estudiante hasta la lección en curso y abre
  el reproductor para continuar el aprendizaje sin interrupciones.
- **Fondo cósmico activo en toda la academia**: El lienzo de partículas y
  resplandores atmosféricos se mantiene continuo entre las vistas de catálogo,
  exploración y aprendizaje personal.

### Fixed

- **Fluidez absoluta de scroll y eliminación de tirones**: Se fijó la geometría del
  navbar superior y se optimizó en GPU el astro solar, eliminando recalcular
  el diseño (reflows) y logrando scroll a 60+ FPS tanto al bajar como al subir.
- **Prevención de cursos duplicados**: Saneamiento de registros duplicados en base
  de datos y aislamiento en suites de prueba con limpieza automática tras la ejecución.
- **Acceso fluido para alumnos con rol Mentee**: Corrección de comprobaciones de
  rol estáticas para garantizar acceso directo a los cursos asignados.

## 0.5.0-beta.21 - 2026-11-05

**Esta versión migra el esquema de la base de datos.** Añade la columna
`cooldownUntil` (`TIMESTAMP(3)`) a la tabla `QuizAttempt` para gestionar
períodos de enfriamiento entre intentos de examen. Se recomienda realizar backup
antes de desplegar. Las migraciones se aplican automáticamente al arrancar.

### Added

- **Período de enfriamiento (cooldown) y políticas de examen configurables**: Los
  administradores ahora pueden configurar el tope de intentos diarios, límites
  de espera mínimo y máximo (`cooldownMinMinutes` y `cooldownMaxMinutes`) y la
  zona horaria de reinicio diario para el plugin de exámenes (`interactive-quizzes`).
- **Verificación en tiempo real y cabecera Retry-After**: Nuevo endpoint de
  consulta de disponibilidad de examen que informa los intentos utilizados,
  tiempo restante y reloj sincronizado con el servidor, devolviendo `HTTP 429`
  con la cabecera estándar `Retry-After` ante intentos prematuros.
- **Temporizador reactivo en interfaz del estudiante**: El visor de exámenes
  muestra una cuenta regresiva sincronizada con la hora exacta en que se
  habilitará el próximo intento y bloquea reintentos anticipados.

### Fixed

- **Acceso por curso individual para rol MENTEE**: Se corrigió la validación
  de acceso general en el cliente, permitiendo el ingreso directo a los cursos
  asignados al estudiante sin depender de comprobaciones estáticas de rol.
- **Reactivación de cursos revocados**: Reasignar un curso a un alumno con
  asignación en estado `REVOKED` ahora restaura su estado a `ACTIVE` conservando
  el progreso y porcentaje de lecciones completadas, preservando el estado de
  alumnos graduados y asegurando el aislamiento entre mentores.

## 0.5.0-beta.20 - 2026-11-04

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias.

### Fixed

- **Apertura de Exámenes y Quizzes en Reproductor**: Se solucionó el problema por el cual el botón «Rendir el examen» en la última lección de un módulo no abría el modal ni la vista del examen cuando el módulo no estaba explícitamente expandido en el acordeón del temario.
- **Sincronización en Experiencia Constellation**: Los quizzes y el estado del curso ahora se inicializan al montar el visor del estudiante y se sincronizan reactivamente al aprobar una evaluación.
- **Manejo Seguro de Respuestas de Red en Intentos**: Se añadieron protecciones en el componente de examen para evitar excepciones de JavaScript cuando la API de intentos devuelve valores nulos o indefinidos ante respuestas vacías.

## 0.5.0-beta.19 - 2026-10-29

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias.

### Added

- Opción de forzar eliminación en el Gestor de Cursos: se permite purgar cursos, módulos y lecciones/videos de forma definitiva cuando la base de datos bloquea el borrado por restricciones de integridad foránea (progreso de alumnos, notas personales, comentarios de mentoría, intentos de examen o matrículas).
- Modal interactivo de confirmación y advertencia: se sustituyeron los diálogos nativos del navegador por un modal estilizado que detecta automáticamente los conflictos por progreso o pagos y habilita el botón «Forzar eliminación» para ejecutar una purga atómica en cascada.

### Fixed

- Desbloqueo de cursos y lecciones con alumnos matriculados o progreso registrado: la administración ahora puede limpiar lecciones del temario o cursos de prueba sin quedar atascada por errores 409 de clave foránea.

## 0.5.0-beta.18 - 2026-10-28

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias.

### Fixed

- Reproducción confiable de Google Drive sin bloqueos en negro: se eliminó el bloqueo de URLs temporales `/api/` en memoria que congelaba el reproductor en pantalla negra antes de resolver la vista previa de Drive, se habilitó el parseo de rutas virtuales protegidas para todos los proveedores y se condicionó el renderizado del iframe a tener una URL válida.
- Conexión directa y resolución instantánea para videos de Drive: el reproductor monta directamente la URL de vista previa de Google Drive tan pronto como se resuelve la autorización (sin redirecciones intermedias 302 que sean interceptadas o bloqueadas por navegadores como Brave con escudos de rastreo activados).
- Botón de acceso directo a Google Drive en el reproductor: se añadió un acceso flotante «Abrir en Google Drive» sobre el reproductor y se enlazó la URL resuelta en «Abrir el video aparte», permitiendo a los alumnos abrir la clase en pestaña nueva con un clic si su navegador bloquea el almacenamiento en marcos embebidos.

## 0.5.0-beta.17 - 2026-10-28

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias.

### Fixed

- Marcado manual y compleción de lecciones en Google Drive: las lecciones alojadas en Google Drive ahora permiten ser marcadas manualmente como completadas por el alumno sin trabar su progreso, preservando las evaluaciones obligatorias si el módulo las requiere.
- Rendimiento y carga fluida para videos de Google Drive: se estabilizó la clave del reproductor para evitar parpadeos y desmontajes al interactuar, se añadió precarga en segundo plano y se incorporó un temporizador de auxilio tras 8 segundos con opción de reintento y enlace alternativo.
- Altura dinámica y diseño responsivo para el panel lateral de cursos: las pestañas de Sesiones, Notas y Mentoría ahora inician compactas abrazando su contenido en lugar de forzar un alto fijo de 70vh, expandiéndose dinámicamente según se añaden elementos y permitiendo scroll fluido si superan la pantalla.
- Restauración y reubicación del Buzón de Escucha: se recuperó el botón flotante en la interfaz principal, ubicado en la esquina inferior izquierda con su tooltip, distintivo de respuestas no leídas y nivel de superposición calibrado.
- Generador de cursos con IA desde YouTube: discriminación estricta entre credenciales de Gemini y proveedores genéricos (OpenAI/DeepSeek), evitando retardos innecesarios en la cola de trabajos asíncronos.

## 0.5.0-beta.16 - 2026-10-26

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias.

### Added

- Publicación directa e inmediata desde el creador de cursos con IA desde
  YouTube: tanto administradores como mentores pueden marcar la casilla
  «Publicar inmediatamente» para que el curso quede activo en el catálogo
  al guardar, o desmarcarla para conservarlo como borrador.
- Publicación de cursos desde el panel del mentor: los mentores pueden
  publicar directamente en el catálogo sus cursos generados sin depender del
  panel de administración.
- Endpoint público de marca (`GET /api/public/brand`) para servir el nombre y
  logotipo institucional a visitantes, invitaciones y navegación en incógnito.

### Fixed

- Persistencia de identidad y marca del campus: se resolvió el parpadeo en el
  que la marca configurada en el plugin volvía temporalmente al valor por
  defecto al recargar la página.
- Sincronización proactiva de plugins en el arranque de la aplicación sin
  requerir la apertura previa del panel de administración.
- Optimización de rendimiento móvil: desactivación condicional del renderizado 3D
  pesado en dispositivos táctiles/móviles para garantizar 60 FPS estables y cero
  bloqueos al desplazarse.
- Eliminación de parpadeos de autenticación (FOUC) en la cabecera al refrescar.
- Retiro del botón de atajo `⌘K` redundante en la barra de navegación superior.

## 0.5.0-beta.15 - 2026-10-26

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias.

### Added

- Experiencia interactiva Constellation: portada inmersiva con animación de
  partículas estelares y navegación dinámica.
- Generador de portadas de curso con IA: creación de portadas vectoriales SVG
  temáticas (frontend, ingeniería, arquitectura, etc.) con personalización y
  descarga directa.
- Sistema de ambientación estacional: soporte para temas automáticos de temporada
  (Noche de Brujas / Halloween, Navidad, San Valentín, etc.) adaptables al logo
  y estilo visual de la escuela.

### Fixed

- Desbloqueo automático del botón de lección completada: integración completa
  con YouTube IFrame API mediante inyección de `enablejsapi=1`, `widgetid=1` y
  `origin` en el backend y el visor de cursos, detectando de forma fiable el
  final de la reproducción para habilitar el avance pedagógico.
- Persistencia y reanudación de reproducción por lección en el almacenamiento
  local del alumno.

## 0.5.0-beta.14 - 2026-10-15

**Esta versión no migra el esquema de la base de datos.** No elimina registros
ni añade variables obligatorias. `GEMINI_MODEL` es opcional.

### Added

- Modo claro y modo oscuro, con un botón en la barra de navegación y en la
  página pública. La elección se guarda en cada navegador.
- Plugin de personalización para administración: color de acento (cian,
  violeta, esmeralda o ámbar), densidad de la interfaz y elección entre el
  panel de administración moderno (secciones agrupadas) y el clásico (todas
  las pestañas a la vista, como en versiones anteriores).
- El creador de cursos con IA desde YouTube busca videos y playlists por
  título y palabras clave, además de por enlace. Necesita la cuenta de YouTube
  vinculada o `YOUTUBE_API_KEY` en el servidor.
- El creador de cursos desde YouTube también está disponible para
  administración, en la gestión de cursos.

### Changed

- El panel de administración se reorganiza en secciones: cursos, usuarios e
  inscripciones, medios, documentos legales, plugins y portal.
- La generación de cursos y exámenes con IA prueba primero el modelo de
  `GEMINI_MODEL` y, si falla, los modelos anteriores.
- Al generar un curso desde YouTube, el mentor vuelve a la lista de cursos.
- Los filtros de la agenda de reuniones se adaptan mejor a pantallas estrechas.

### Known issues

- En modo claro, los acentos violeta, esmeralda y ámbar tienen poco contraste.
  El acento cian se ve bien en los dos modos.
- El verificador de diseño señala colores y tamaños fuera de los tokens del
  proyecto en las pantallas nuevas. Queda pendiente para una próxima versión.

## 0.5.0-beta.13 - 2026-10-12

**Esta versión migra el esquema de la base de datos (2 migraciones aditivas).**
Añade el buzón de escucha y el registro de firmas de contratos. El contenedor
aplica las migraciones al arrancar; haz backup antes de desplegar. No elimina
registros existentes ni añade variables obligatorias.

### Added

- Buzón de escucha para enviar sugerencias, quejas, felicitaciones y dudas,
  con valoración de la experiencia, NPS opcional y envío anónimo al equipo.
  Cada persona puede consultar sus aportes y las respuestas recibidas.
- Panel de escucha para administración con respuestas, filtros, indicadores
  de satisfacción y exportación a CSV.
- Aceptación del contrato y las políticas al ingresar, con registro de la
  firma, fechas de vigencia y consulta de evidencias en administración.
- Revocación de acceso desde la integración de pagos al vencer una
  suscripción, con registro de auditoría y opción de retirar el rol VIP.

### Changed

- El botón flotante abre el buzón de escucha y avisa de respuestas nuevas.
- El icono de la pestaña usa el isotipo con trazos más finos.
- Se actualizan dependencias transitivas para corregir avisos de seguridad.

### Fixed

- Se completan las migraciones para que la firma de contratos funcione al
  actualizar una instalación existente o instalar desde cero.
- Se corrigen los permisos de los reproductores de Drive y la referencia al
  favicon para evitar errores de consola.
- Las pantallas nuevas respetan los colores y la tipografía del proyecto.

## 0.5.0-beta.12 - 2026-09-29

Correccion urgente de la 0.5.0-beta.11. Sin migraciones ni variables nuevas.

### Fixed

- Los videos de las clases no se reproducian: el filtro de URLs descartaba la
  ruta propia `/api/content/videos/<id>` por no ser `https://` absoluta.
- Un `CSP_MODE` vacio, que es lo que pasa el manifiesto si no se rellena,
  impedia arrancar en vez de usar el valor por defecto.

## 0.5.0-beta.11 - 2026-09-29

**Esta version migra el esquema de la base de datos (5 migraciones aditivas).
Haz backup antes.** Tablas nuevas para el importador de YouTube, los intentos de
examen y el `state` de OAuth, y siete claves foraneas que pasan de `CASCADE` a
`RESTRICT`. El contenedor las aplica al arrancar. Se borra: nada.

**Variables nuevas** (hay que volver a pegar `docker-compose.community.yml` en
Coolify): `INTEGRATION_API_TOKEN`, `INTEGRATION_MENTOR_EMAIL`,
`ACTIVATION_TTL_HOURS`, `COMPLAINTS_BOOK_URL`, `CSP_MODE` y `YOUTUBE_*`. Ninguna
es obligatoria para arrancar.

### Added

- Alta automatica desde la pasarela de pagos de Giantucchi: cuenta, matricula,
  mentoria y enlace de activacion (`INTEGRATION_API_TOKEN`).
- Constructor de cursos desde playlists de YouTube, con IA opcional.
- Examenes calificados en el servidor: las respuestas correctas ya no llegan al
  navegador y los intentos quedan guardados.
- Content-Security-Policy (`CSP_MODE`), en modo bloqueo fuera de desarrollo.

### Changed

- El certificado exige, ademas de los videos, los examenes del curso aprobados.
- Las clases en vivo y grabaciones solo las ve quien tiene acceso al curso.
- Los plugins solo los configura administracion; un mentor publica solo sus
  borradores; las reuniones las edita su anfitrion.
- Borrar un curso con pagos, matriculas o certificados se rechaza: hay que
  despublicarlo.
- 2FA: codigos de recuperacion mas largos; activar el segundo factor pide la
  contraseña y cierra las demas sesiones.

### Fixed

- Los tokens de recuperacion ya no quedan en los logs.
- `staging` exige las mismas claves que produccion.
- Un reintento de la pasarela ya no reactiva una matricula revocada.
- Stripe: un evento tardio ya no deshace un reembolso.
- `/api/admin/metrics` respondia siempre 401.

## 0.5.0-beta.10 - 2026-09-18

**Esta version migra el esquema de la base de datos.** Añade el segundo factor
a `User` con sus dos tablas nuevas, y una tabla para los examenes de cada
modulo. El contenedor aplica las migraciones al arrancar; no hay que ejecutar
nada a mano. Se borra: nada.

**Antes de desplegar hay que definir una variable nueva.**
`DOCENTOS_ENCRYPTION_KEY` pasa a ser **obligatoria en produccion**: sin ella la
aplicacion se niega a arrancar, a proposito, en vez de cifrar con una clave de
desarrollo que esta escrita en el propio repositorio. Se genera una sola vez con
`npm run secrets:init` (o `openssl rand -base64 32`) y se guarda como el resto de
secretos: **si se pierde, lo que ya este cifrado no se puede recuperar.**

### Added

- **Verificacion en dos pasos, voluntaria.** Cada persona la activa si quiere,
  desde «Seguridad de la cuenta» —donde ya se cambiaba la contraseña—: sale un
  codigo QR, se escanea con Google Authenticator o cualquier aplicacion
  equivalente y se confirma con un codigo de seis cifras. Al activarla se
  entregan **diez codigos de recuperacion**, que se muestran una unica vez y
  sirven para entrar si se pierde el telefono. Quien no la active no nota
  ningun cambio al entrar.
- **Cifrado en reposo de los datos sensibles.** El secreto del segundo factor y
  la configuracion de los plugins —donde viven claves de API y enlaces de
  webhook— se guardan cifrados con AES-256-GCM. Quien lea la base de datos, o
  una copia de seguridad, ya no los ve en claro. Lo que ya estuviera guardado
  sin cifrar se sigue leyendo y se cifra la proxima vez que se guarde.
- **Roles y permisos (RBAC).** Administracion, mentoria y alumnado ven y pueden
  cosas distintas, y las rutas del servidor lo comprueban, no solo la interfaz.
- **Examenes por modulo.** Cada modulo puede tener su evaluacion, creada a mano
  o generada con IA a partir de las clases del propio modulo. Aprobar abre el
  modulo siguiente; suspender no.

### Changed

- **Los examenes pasan a PostgreSQL.** Vivian en un archivo dentro del
  contenedor: dos mentores guardando a la vez se pisaban y uno perdia su
  trabajo sin aviso, las copias de seguridad no los incluian, y al borrar un
  modulo su examen quedaba huerfano para siempre. Ahora son filas, entran en la
  copia diaria y desaparecen con su modulo. Si queda el archivo antiguo con
  examenes validos, se importan solos en el primer arranque.
- **El examen se abre cuando toca y ocupa el sitio de la clase.** Antes colgaba
  bajo el reproductor durante todo el modulo. Ahora se abre desde el temario,
  como un paso mas, sustituye al video mientras se rinde y siempre tiene
  «Volver a la clase». Antes de empezar se anuncia cuantas preguntas hay, cuanto
  se necesita para aprobar, cuanto tiempo y cuantos intentos quedan.
- **Fuera la pestaña «Drive» de la barra superior.** Sin credenciales de Google
  Drive configuradas solo enseñaba un catalogo de siete videos de muestra cuyos
  enlaces no reproducen nada. Lo que si funciona —importar una carpeta de Drive,
  o pegar el enlace al crear el video— sigue en su sitio, dentro de
  Administracion. De paso, el recorrido del asistente dejaba de funcionar en su
  ultimo paso: llevaba a esa pestaña y se quedaba clavado sin llegar al
  formulario de opinion.

### Fixed

- **Un examen no se entrega solo mientras se ve la clase.** El cronometro de
  cinco minutos arrancaba al cargar la pagina del modulo, no al empezar el
  examen: a los cinco minutos de video el examen se enviaba en blanco y gastaba
  un intento de tres, sin que nadie lo hubiera leido. Ahora el reloj empieza al
  pulsar «Comenzar examen».
- **Las preguntas y sus respuestas ya no viajan antes de tiempo.** Para saber si
  un modulo tenia examen, el navegador se descargaba el examen entero del modulo
  abierto, con la respuesta correcta de cada pregunta dentro. Ahora recibe solo
  un recuento; las preguntas bajan al empezar el examen, y solo a quien tiene
  acceso al curso.
- **La nota para aprobar es una sola.** La tarjeta del examen exigia 80 % y el
  candado del modulo siguiente 70 %: un alumno con 75 leia «Reprobado» y veia
  abrirse el modulo siguiente. Ahora ambos leen el mismo valor, el del plugin.
- **Marcar una clase como vista deja de mentir.** Si el servidor rechazaba
  guardarlo, la casilla se quedaba marcada igual y el progreso real era otro.
  Ahora vuelve atras y lo dice.
- **El catalogo de plugins describe el plugin que existe.** El de examenes se
  anunciaba con otro nombre, otra version y otra configuracion que la del codigo.
- **Un curso no puede tener precio negativo.**

## 0.5.0-beta.9 - 2026-09-17

### Fixed

- **El catalogo de plugins existe en produccion.** La tabla `Plugin` nacia
  vacia alli y el panel salia en blanco: el catalogo se sembraba dentro del
  seed de demostracion, y el seed entero esta detras de `SEED_DEMO_DATA`, que
  produccion rechaza arrancar. Esas filas no se habian podido crear nunca. Un
  catalogo de plugins no son datos de demostracion, es configuracion del
  producto: ahora la aplicacion lo asegura en cada arranque, en cualquier
  entorno. Es idempotente y respeta lo que administracion haya configurado.
- El gestor de plugins deja de quedarse en blanco sin explicar por que. Con la
  lista vacia la vista se vaciaba en silencio, porque en JavaScript `[]` es
  verdadero. Ahora se distingue «no hay plugins» de «el filtro no encuentra
  ninguno».

### Changed

- El catalogo pasa a estar en un solo sitio, `server/pluginCatalog.ts`. Estaba
  duplicado entre el seed y el cliente, y las dos copias ya se habian separado:
  distintos nombres y distintas versiones para el mismo plugin.

## 0.5.0-beta.8 - 2026-09-17

### Added

- Tokens de estado para error, exito y aviso (`danger`, `success`, `warning`,
  cada uno con su variante clara). El rojo, el verde y el ambar de la interfaz
  salian de la paleta por defecto de Tailwind, que coincide de color por
  casualidad y el dia que cambie la marca no la sigue. Los valores son los que
  ya se usaban: nada cambia de aspecto.

### Changed

- Los colores literales de las pantallas de clases sincronicas, gestor de
  plugins y reproductor pasan a tokens del proyecto. `MeetingManager.tsx` eran
  938 lineas sin un solo token: 128 hexadecimales, 102 clases de la paleta de
  Tailwind y 30 clases prohibidas por las reglas; ahora 0, 5 y 0. Solo cambian
  cadenas de clases: ni estado, ni efectos, ni props, ni tipos.

## 0.5.0-beta.7 - 2026-09-17

### Added

- Clases sincrónicas y asincrónicas: un programador de sesiones con Google Meet,
  Jitsi Meet y grabaciones, con su pestaña propia en el panel del mentor.
  **Esta versión migra el esquema**: añade columnas opcionales de reunión a
  `VideoDriveLink` y crea la tabla `Meeting`. Es aditivo, sin `DROP` ni
  reescritura de filas, y lo aplica solo el `prisma migrate deploy` del
  `entrypoint.sh`.
- Firmas digitales en los certificados: pad de trazo, firma institucional y
  personalización de la plantilla.
- El pase que antes se llamaba VIP se concede y se retira desde el mismo botón,
  y al retirarlo la cuenta vuelve a ser un estudiante normal.
- La columna «Rol Actual» permite retirar el rol de administrador.

### Changed

- **Puede haber varios administradores.** La regla de administrador único
  bloqueaba nombrar a un segundo y, de paso, impedía retirarle el rol a nadie;
  el panel además se tragaba el motivo del rechazo en la consola, así que el
  botón parecía no hacer nada. Ahora solo se protege quedarse sin ningún
  administrador activo, y nadie puede retirarse el rol a sí mismo: eso cierra la
  sesión en el acto y deja el panel inalcanzable.
- «Pase VIP» pasa a llamarse «Pase Mentee» en toda la interfaz y en los cinco
  idiomas. El identificador interno del rol sigue siendo `VIP`: está en la base
  de datos y cambiarlo retiraría accesos.
- El panel del mentor pierde «Asignar Nuevo Mentee» y «Crear Nuevo Programa» de
  la cabecera. Los programas los crea administración; el alta de mentees por
  nombre y correo vive ahora dentro del selector de «Gestión de Cursos», que es
  donde se sabe a qué curso se asigna.
- El catálogo de plugins del seed incluye ya Google Drive Video Engine y
  Discord / Slack Webhook. Sin fila en la base, un plugin no existe para la
  aplicación por mucho que esté en el código.

### Fixed

- **Las credenciales de la configuración de un plugin no salen de
  administración.** `/api/plugins` se abrió a cualquier cuenta autenticada y
  enmascaraba un único plugin por su id, así que `discord-webhooks` —que guarda
  la misma clase de URL— se servía entero a cualquier alumno con sesión. Y
  `/api/plugins/toggle` y `/api/plugins/config` respondían siempre como si
  preguntara administración: a un mentor le bastaba pulsar un interruptor para
  leer lo que el `GET` le negaba. Ahora la regla mira la forma de la clave, no
  el id del plugin, y la credencial desaparece de la respuesta en vez de
  enmascararse.
- Los modales vuelven a cubrir la pantalla. `.animate-fade-in` llevaba
  `forwards`, que congela el `transform` del último fotograma; Chrome lo deja en
  la matriz identidad, que no es `none`, y eso convierte al contenedor en el
  marco de referencia de sus hijos `position: fixed`. El diálogo de programar
  una clase se dibujaba a media página en vez de sobre la ventana.
- «Esta clase requiere acceso» ya no aparece con el acceso concedido. Un curso
  abierto a todos los registrados y todavía sin módulos mandaba al alumno al
  panel del candado, con un botón para pagar algo que ya tenía. Además el
  permiso pasa a ser del curso abierto: el frontend guardaba un único
  `hasAccess` para toda la sesión, tomado del campo global de `/api/courses`,
  que responde «¿tiene acceso a alguno?».
- La importación desde Google Drive retira el «Copia de» que Drive antepone a
  los duplicados, incluidos los encadenados y el «Copy of» de las cuentas en
  inglés.

## 0.5.0-beta.6 - 2026-09-15

### Changed

- El precio de un curso deja de conceder el acceso. Cualquier curso publicado a
  cero quedaba abierto a todo el mundo —incluido quien no tenía cuenta— porque
  la decisión se resolvía antes de mirar matrículas, y quien acababa de
  registrarse aterrizaba en el catálogo con cursos activos que nadie le había
  dado. Ahora el acceso lo concede administración persona a persona
  (`CourseEnrollment`), y la apertura a todo el mundo es una bandera que se
  declara curso por curso: el botón **«Todos los registrados»** del panel, o su
  casilla en el formulario del curso. Solo administración la ve y la toca, y
  abierto no significa público: sin cuenta no se entra. La columna nace apagada
  también en los cursos gratuitos que ya existían, porque esa intención nunca se
  declaró, se dedujo del precio, y deducirla otra vez repetiría el fallo.
- El selector de «Asignar mentees al curso» alcanza ya a cualquier cuenta
  registrada y activa. Exigía el rol `MENTEE`, así que devolvía 4 candidatos de
  16 cuentas: el resto estaba registrado, activo y era invisible para quien
  reparte. Las cuentas de administración quedan fuera, salvo que tengan una
  asignación viva.
- «Asignar Nuevo Mentee» ya no convierte la cuenta que encuentra. Hacía
  `role: 'MENTEE'` sobre una cuenta existente: a un VIP le retiraba la membresía
  —y con ella el acceso a todos los cursos publicados— a cambio de darle uno
  solo, y de paso le sustituía el nombre por el escrito en el formulario. Una
  cuenta que ya existe se asigna tal cual; una cuenta nueva sí nace `MENTEE`,
  porque ahí no hay nada previo que destruir. El acceso lo concede la
  asignación, no el rol. Se siguen rechazando las cuentas de administración o de
  mentor y las desactivadas.

### Fixed

- «Editar cursos» respondía «Mentee no encontrado» sobre personas que salían en
  la propia lista del panel. La lista se arma desde las asignaciones, pero esa
  ruta buscaba a la persona exigiendo el rol `MENTEE`, así que una cuenta
  `PUBLIC_USER` o `VIP` con curso asignado aparecía y luego no existía. Ahora
  quien ya tiene una asignación viva pasa siempre, aunque su rol o su estado no
  cuadren hoy.

### Added

- Primeras pruebas de extremo a extremo sobre HTTP (`tests/http-mentorship.test.ts`).
  El resto de la suite llama a las funciones de `server/` una a una, y eso deja
  fuera lo que solo existe dentro de una ruta: los permisos, el código de estado
  y qué toca y qué no toca una petición en la base. `server.ts` exporta `app` y
  admite `DOCENTOS_SKIP_LISTEN=1` para levantarla en un puerto efímero; ni el
  desarrollo ni la imagen de producción declaran esa variable, así que para
  ellos no cambia nada.

## 0.5.0-beta.5 - 2026-09-14

### Added

- Los testimonios de la portada los escriben ahora las personas que usan la
  plataforma, con su valoración de una a cinco estrellas. Hasta aquí eran un
  JSON que se redactaba a mano en el editor de portada: texto inventado sin
  nadie detrás. Nada se publica solo —la portada es pública y cualquiera con
  cuenta puede escribir—, así que toda opinión nace pendiente y se aprueba en
  Administración → Portada → Testimonios. El texto no se puede editar desde ahí:
  si administración pudiera reescribirlo volverían a ser inventados con otro
  nombre encima. El nombre, el cargo y la foto se leen de la ficha de cada
  persona en cada carga, de modo que un cambio de foto se refleja solo.
- Reparto de cursos entre mentees desde el panel de mentoría, en los dos
  sentidos: desde un curso se marcan las personas, y desde la ficha de una
  persona se marcan sus cursos. Un mentee puede llevar uno o varios. El alta de
  un mentee nuevo permite además elegir a qué curso entra.
- Las cuentas sin foto de perfil salen con el logo de la escuela
  (`public/logo.avif`) en lugar de un retrato de banco de imágenes, que hacía
  pensar que detrás de esa ficha había una persona concreta.

### Fixed

- Retirar a un mentee de un curso dejaba de contar como mentoría pero la persona
  seguía entrando: además de la asignación había una matrícula
  (`CourseEnrollment`) que también concede acceso y se quedaba viva. Ahora se
  anula junto con la asignación, pero solo si su origen es `MENTORSHIP`, que es
  la misma concesión con otro nombre; una matrícula pagada o dada de alta a mano
  no se toca, y si alguien conserva el acceso por esa vía el panel lo dice.
- «Mentees Asignados» contaba asignaciones en vez de personas: quien llevaba
  tres cursos aparecía tres veces y ninguna fila decía de qué curso hablaba. El
  porcentaje global pasa a calcularse sobre el total de lecciones de todos sus
  cursos; promediando porcentajes, terminar un curso de tres clases pesaba lo
  mismo que uno de ciento treinta.
- Repartir cursos como administración dejaba de mentor a quien pulsaba el botón,
  robándole los mentees a su mentor. Ahora se respeta el mentor que ya lleva a
  esa persona.
- El desplegable «Cambiar de curso» y el buscador de la barra interna ofrecían
  el catálogo entero: elegir un curso ajeno llevaba a una pantalla bloqueada.
  Ahora solo aparece lo que quien mira puede abrir. Mentores y administración
  conservan el catálogo completo, que es lo que gestionan.
- El modal público de inicio de sesión mostraba, bajo «Cargar Credenciales de
  Prueba (Demo RBAC)», el correo y la contraseña de las cuatro cuentas de
  demostración. Cualquiera que pulsara «Iniciar Sesión» las veía. El bloque se
  ha eliminado.

### Changed

- Con la sesión abierta, la portada deja de ser un escaparate: la sección pasa a
  llamarse «Tus cursos» y solo muestra los programas a los que esa persona tiene
  acceso. Se ocultan también «Nuevos cursos», que repetía las mismas tarjetas, y
  el enlace «ver todo el catálogo». Sin sesión todo sigue igual, porque es lo
  que invita a registrarse. El marcado para buscadores mantiene el catálogo
  completo: quien lo lee nunca tiene sesión.
- Desaparece el distintivo «Premium» de la barra pública.

### Migration

- `20260914120000_public_testimonials` añade el estado de moderación a la tabla
  `Feedback`. Es aditiva (`ADD COLUMN IF NOT EXISTS`, `CREATE TYPE` condicional)
  y no borra ni reescribe ninguna fila. Las opiniones que ya existían quedan en
  `PENDING`: se recogieron en el recorrido de bienvenida, para uso interno, sin
  avisar de que pudieran acabar en la portada, así que se aprueban una a una
  desde el panel o no se publican.

## 0.5.0-beta.4 - 2026-09-14

### Changed

- La portada deja de mostrar «Lo que opinan nuestros mentees» y «Membresías y
  tiers de admisión». Las dos secciones siguen en el código detrás de los
  indicadores `MOSTRAR_TESTIMONIOS` y `MOSTRAR_PLANES`, de modo que recuperarlas
  es cuestión de volver a ponerlos en `true`.
- Retirar una sección deja sin destino a todo lo que apuntaba a ella, así que
  los enlaces se movieron con ella: desaparecen las entradas del menú y del pie,
  y el segundo botón de la cabecera, el distintivo «Premium» de la barra y el
  «ver todo» del catálogo llevan ahora al catálogo. Los alias guardados
  (`#vip`, `/vip`, `#planes`, `#pricing`, `#testimonios`) resuelven también al
  catálogo, para que un enlace configurado desde el panel no quede muerto.

## 0.5.0-beta.3 - 2026-09-07

### Fixed

- Una instalación sin cursos ya no se queda encerrada en la pantalla de carga.
  `App.tsx` tapaba la aplicación mientras no hubiera un curso abierto, y en una
  instancia recién instalada el catálogo está vacío por definición: no se veía
  la portada, no había forma de iniciar sesión y el administrador no podía
  llegar al panel donde se crea el primer curso. Ahora la pantalla de carga
  cubre solo la carga inicial, el catálogo vacío muestra un aviso con acceso
  directo al panel, y el panel de administración acepta trabajar sin curso.
- El contenedor de copias de seguridad hacía copias de nada. El manifiesto le
  pasaba `BACKUP_RETENTION_DAYS/WEEKS/MONTHS`, `BACKUP_SCHEDULE_CRON` y las
  claves `S3_*`, pero los scripts leen `BACKUP_RETENTION_DAILY/WEEKLY/MONTHLY`,
  `BACKUP_INTERVAL_SECONDS` y las variables estándar `AWS_*`. Sin las de
  retención el script abortaba con código 1 antes de tocar la base de datos y
  reintentaba en bucle cada cinco minutos; con las de S3 mal nombradas la
  subida remota se saltaba en silencio. El servicio se declaraba `healthy`
  igualmente porque su comprobación solo mira que exista `/backups`.

## 0.5.0-beta.2 - 2026-09-07

### Changed

- Las imágenes de contenedor se construyen únicamente para `linux/amd64`. La
  variante `arm64` se emulaba con QEMU, cada `npm ci` del `Dockerfile` tardaba
  varios minutos y el trabajo agotaba su límite de treinta minutos antes de
  firmar nada: ninguna imagen llegaba a publicarse. El servidor de despliegue
  es x86_64, así que la variante emulada no compraba nada con ese gasto.
- `docker-compose.community.yml` y las instrucciones de descarga del README
  apuntan a `ghcr.io/datasch/docentos`, que es donde ahora se publican las
  imágenes.

## 0.5.0-beta.1 - 2026-09-03

### Added

- Importación de cursos completos desde una carpeta de Google Drive. El
  administrador pega el enlace de la carpeta en `/admin`, revisa el plan
  propuesto y crea el curso: las subcarpetas se convierten en módulos, los
  vídeos y audios en lecciones, y los ZIP, RAR, PDF o subtítulos en recursos
  descargables del módulo. Los subtítulos se enganchan a su vídeo por nombre,
  tolerando el sufijo de idioma (`clase.en_US.srt` junto a `clase.mp4`).
- Lectura de carpetas en el servidor (`server/driveFolder.ts`) con dos
  estrategias: la página pública de Drive cuando no hay credenciales, y la API
  v3 cuando se configura `GOOGLE_DRIVE_API_KEY` o la cuenta de servicio, que
  además aporta la duración real de cada vídeo en lugar de estimarla por tamaño.
  El recorrido respeta topes de profundidad, elementos y tiempo, y marca el plan
  como incompleto en vez de entregar en silencio una parte del curso.
- Planificador determinista (`server/courseImportPlan.ts`): orden natural —la
  clase 10 va después de la 2—, limpieza de títulos (`001__[Udemy] Nombre` pasa
  a `Nombre`) y categoría sugerida. Un módulo sin vídeos asciende sus documentos
  a lecciones en lugar de quedarse vacío.
- Organización opcional con IA (`server/aiProvider.ts`, `server/courseImportAi.ts`).
  Un solo adaptador atiende OpenAI y DeepSeek, que comparten protocolo. Con
  `AI_PROVIDER=auto` y las dos claves configuradas, DeepSeek responde también
  cuando OpenAI falla en caliente, sin que la importación se detenga.
- Panel «Importar desde Google Drive» en la gestión de cursos: árbol revisable
  con casillas y títulos editables, totales que se recalculan al vuelo, aviso de
  duraciones estimadas y botón «Mejorar con IA» deshabilitado con su motivo
  cuando no hay proveedor configurado.
- `Course.driveFolderId` e índices por `driveFileId` y `externalFileId`
  (migración `20260903090000_drive_course_import`). Reimportar la misma carpeta
  ya no duplica nada: el servidor responde 409 y la interfaz ofrece añadir solo
  lo que falte o crear un curso aparte.
- `tests/course-import.test.ts` y `tests/course-import-ui.test.tsx` con 102
  pruebas nuevas, más `tests/module-quiz.test.tsx` y
  `tests/course-navigation.test.tsx` con 33; la suite pasa de 55 a 190.
- Botones **Anterior** y **Siguiente** con el contador `n/total` en el
  reproductor, selector para cambiar de curso sin salir y botón de vuelta al
  inicio: hasta ahora la única forma de moverse era la barra lateral, y desde un
  curso no había camino de regreso al catálogo.
- Publicación continua de la imagen `:edge` en GHCR al integrar en `main`, y
  publicación de la imagen de respaldos (`docentos-backup`), que
  `docker-compose.community.yml` ya referenciaba sin que nadie la construyera.
  Ambos workflows avisan a Coolify si existe el secreto `COOLIFY_WEBHOOK_URL`.

### Fixed

- El «Examen de Validación» aparecía al final de todas las lecciones de todos los
  cursos, con preguntas sobre la arquitectura de DocentOS dentro de un curso de
  inglés: el componente traía un cuestionario de ejemplo incrustado. Ahora las
  preguntas se consultan por módulo y un módulo sin examen no dibuja nada.
- Ese mismo examen inexistente bloqueaba los módulos 2 en adelante. El bloqueo
  solo se aplica ya cuando el módulo anterior tiene preguntas de verdad; sin
  esto, un temario recién importado quedaba cerrado sin forma de abrirlo.
- El progreso del curso contaba las lecciones completadas del alumno en **todos**
  los cursos. Con varios cursos el porcentaje se disparaba y el diploma podía
  emitirse antes de terminar; ahora se cuentan solo las lecciones de este curso.
- El certificado se anunciaba en todas las lecciones. Aparece al completar el
  curso, o si ya se emitió.
- Al abrir un curso se retomaba siempre la primera lección, incluso ya vista.
  Ahora se abre por la primera pendiente, y la vista arranca arriba en lugar de
  desplazada al final.
- El formulario «Matricular Usuario en Curso» no tenía selector de curso:
  matriculaba en silencio en el curso que estuviera abierto. Se elige el curso
  explícitamente y el aviso de éxito nombra a la persona y el curso.
- El logotipo de la barra superior llevaba al listado de cursos en vez de a la
  portada, y los botones «Explorar Cursos» y «Pase VIP» apuntaban a anclas
  (`#courses`, `#vip`) que no existen en la portada.

### Security

- El plan que vuelve del navegador se revalida entero antes de escribir nada
  (`sanitizeImportPlan`). Las URL de reproducción y de descarga **se reconstruyen
  en el servidor** a partir del identificador de Drive: aceptar la `embedUrl` del
  cuerpo habría convertido el importador en un inyector de iframes arbitrarios
  dentro del reproductor del curso.
- DocentOS nunca descarga la URL que se pega: extrae el identificador de carpeta
  con una expresión estricta y reconstruye la dirección, de modo que el campo no
  puede usarse para alcanzar servicios internos.
- Al proveedor de IA solo se le envían títulos con identificadores opacos
  (`m0`, `l3_2`); ni identificadores de Drive, ni URL, ni el contenido de los
  archivos.
- La propuesta de la IA se acepta solo si cada lección aparece exactamente una
  vez y ninguna es inventada. Si el modelo resume, repite o pierde una clase, se
  descarta entera y se conserva el plan determinista.
- Las rutas de importación quedan reservadas a `ADMIN` y comparten un límite de
  20 peticiones cada 15 minutos, para que una cuenta comprometida no convierta
  la instancia en un amplificador de tráfico hacia Google.
- La imagen de producción ya no arrastra el instrumental de compilación. Vite se
  importaba de forma estática en `server.ts`, aunque solo se usa en desarrollo,
  así que tenía que declararse como dependencia de producción y entraba en el
  contenedor con Rollup, esbuild y Babel detrás. Ahora la importación es
  diferida y esas herramientas viven en `devDependencies`.
- npm sale de la imagen de ejecución: la aplicación arranca con `node` y las
  migraciones invocan el binario de Prisma, de modo que las dependencias que npm
  empaqueta consigo ya no viajan al servidor.
- Base actualizada a `node:22.23.2-alpine3.24`, con el OpenSSL corregido.
- Entre las tres cosas, el escaneo Trivy de la imagen pasa de cuatro
  vulnerabilidades críticas a ninguna.

## 0.4.0-beta.2 - 2026-09-02

### Security

- La pre-renderización para rastreadores (`server/seo.ts`) escapa el contenido
  almacenado. Antes, el texto de la portada y los títulos y descripciones de los
  cursos se interpolaban sin escapar, así que un guion guardado desde el panel se
  ejecutaba en el navegador de cualquier visitante que enviara un `User-Agent` de
  bot. Las URL de imagen se limitan además a `http(s)`.
- `TRUST_PROXY` sustituye la confianza incondicional en `X-Forwarded-For`, ahora
  desactivada por defecto. Antes, un cliente directo podía rotar esa cabecera en
  cada petición y esquivar por completo el límite de intentos de inicio de sesión
  y de recuperación de contraseña. Detrás de un proxy debe indicarse el número de
  saltos o la lista de IP de confianza.
- Un `MENTOR` ya no puede convertir en mentee una cuenta con otro rol. Antes,
  `/api/mentor/assign-mentee` cambiaba el rol y el nombre de cualquier cuenta no
  administrativa, de forma que un mentor podía degradar a un miembro VIP y
  retirarle el acceso a los cursos. La conversión queda reservada a
  administración y se registra en el historial de auditoría.
- `X-XSS-Protection` pasa a `0`: el filtro heredado introduce vectores propios y
  los navegadores actuales lo ignoran.
- `body-parser` actualizado a 1.20.6 (`npm audit fix`).

### Changed

- El catálogo (`GET /api/courses`) resuelve los permisos por lotes: pasa de unas
  cinco consultas por curso listado a cuatro consultas en total.
- `lastUsedAt` de la sesión se refresca como máximo cada cinco minutos en lugar
  de en cada llamada a la API, que provocaba una escritura por petición.
- La imagen de producción ya no incluye el directorio `tests`.

### Added

- Índices para las consultas de mentoría (`MentorshipComment` por vídeo y por
  comentario padre, `MenteeAssignment` por mentor), que hasta ahora recorrían la
  tabla completa.
- `tests/security-regressions.test.ts` con 21 pruebas que fijan las regresiones
  anteriores; la suite pasa de 29 a 50 pruebas.

## 0.4.0-beta.1 - 2026-09-02

### Added

- Stripe Checkout real con pagos en estado `PENDING`, confirmación por webhook
  firmado, idempotencia por evento y registro de reembolsos y pagos fallidos.
- Control de acceso a contenido en el backend (`server/courseAccess.ts`) con
  enlaces virtuales `/api/content/...` en lugar de URLs privadas.
- Progreso calculado desde actividad real y certificados verificables
  públicamente.
- `docker-compose.community.yml` y `docker-compose.internal.yml`.
- Workflows `ci.yml` (lint, migraciones, seed, pruebas, auditoría, build y
  escaneo Trivy de la imagen) y `release.yml` (imágenes multi-arquitectura en
  GHCR, SBOM, provenance, firma Cosign y GitHub Release).
- Logs estructurados con redacción de datos sensibles, `X-Request-ID`, métricas
  y sondas `/api/live`, `/api/health` y `/api/ready`.
- Suite automatizada de 29 pruebas sobre PostgreSQL real.
- Documentación de operación e incidentes y de privacidad y telemetría.

### Security

- `/api/payments/dev-simulate` ya no puede conceder acceso indebido: queda
  deshabilitado en producción, bloqueado cuando hay credenciales Stripe activas
  y restringido al propietario del pago. Antes, cualquier usuario autenticado
  podía completar su propio pago pendiente y obtener un curso de pago gratis.
- Los webhooks de Stripe sin firma verificada se rechazan en producción. Antes,
  si faltaba `STRIPE_WEBHOOK_SECRET`, un atacante no autenticado podía falsificar
  `checkout.session.completed` y concederse una matrícula.
- El arranque falla si en producción se define `STRIPE_SECRET_KEY` sin
  `STRIPE_WEBHOOK_SECRET`.
- Activación VIP gratuita deshabilitada (`/api/vip/activate` responde 501).

### Fixed

- El workflow de CI no cargaba los datos de demostración, por lo que la suite de
  pruebas fallaba siempre; ahora ejecuta el seed y también las pruebas de
  autenticación.

## 0.3.0-alpha.1 - 2026-09-02

### Added

- Historial formal de migraciones Prisma para instalaciones nuevas y heredadas.
- Configuración institucional persistente y frontend configurado en tiempo de ejecución.
- Instalador transaccional de un solo uso para crear el primer administrador.
- Backups programados con `pg_dump`, cifrado AES-256, checksum SHA-256 y volumen separado.
- Retención local diaria, semanal y mensual, subida opcional a S3 y webhook de fallos.
- Espera de disponibilidad de PostgreSQL y reintento controlado para evitar falsas alarmas durante el arranque del host.
- Restaurador protegido por confirmación explícita, verificación de integridad y transacción única.
- Generador idempotente de secretos locales aleatorios mediante `npm run secrets:init`.

### Changed

- El arranque usa `prisma migrate deploy` y se detiene antes de Node.js si una migración falla.
- El seed de demostración requiere `SEED_DEMO_DATA=true` y está prohibido en producción.
- PostgreSQL dejó de publicar el puerto `5432` y recibe su contraseña mediante Docker Secrets.
- El nombre, lema, logotipo, atribución, idioma y asistente dejaron de depender del bundle de Vite.
- `ALLOWED_ORIGIN`, URLs, sesiones y variables críticas se validan al iniciar.

### Security

- Se eliminaron las contraseñas predeterminadas de Docker Compose.
- La telemetría quedó desactivada por defecto y requiere consentimiento además de un webhook explícito.
- Una instalación de producción limpia no crea usuarios con credenciales conocidas.
- La restauración se niega a sobrescribir una base con tablas salvo autorización consciente.

### Verification

- Se actualizó una instalación `v0.2.0-alpha.1` conservando sus 7 usuarios y 1 curso.
- Se restauró un backup cifrado real en una base vacía y se verificaron datos y 3 migraciones.
- Se comprobó que una conexión de migración inválida impide iniciar la aplicación.

### Known limitations

- El almacenamiento S3 y el webhook de alertas requieren servicios y credenciales del operador.
- Los pagos verificables, la cobertura automatizada completa y la publicación de imágenes corresponden a fases posteriores.

## 0.2.0-alpha.1 - 2026-09-01

### Added

- Contraseñas cifradas con bcrypt y validación real durante el inicio de sesión.
- Sesiones individuales persistentes en PostgreSQL mediante cookies HttpOnly y SameSite.
- Expiración, revocación, cierre de sesión y metadatos mínimos por sesión.
- Recuperación de contraseña con tokens opacos, de un solo uso y con caducidad.
- Cambio de contraseña con revocación automática de todas las sesiones activas.
- Historial de auditoría para accesos y cambios sensibles, visible solo por administradores.
- Restauración de cuenta y ruta autorizada después de recargar el navegador.

### Changed

- El registro público crea únicamente usuarios `PUBLIC_USER`; los roles privilegiados se administran desde RBAC.
- Los endpoints de administración, mentoría, Drive, progreso, notas, comentarios y TTS validan sesión y permisos.
- El catálogo oculta los enlaces de video cuando la cuenta no tiene acceso al curso.
- Las cuentas de demostración reciben contraseñas cifradas durante el seed idempotente.

### Security

- Se eliminó el usuario global compartido y el endpoint público que permitía cambiar de identidad o rol.
- El login ya no crea cuentas automáticamente ni acepta contraseñas ficticias.
- Los tokens de sesión y recuperación se almacenan únicamente como hashes SHA-256.
- Las operaciones mutables con cookies aplican validación de origen contra CSRF.
- La activación VIP directa quedó deshabilitada hasta integrar pagos verificables.

### Known limitations

- Los pagos siguen simulados y no conceden privilegios hasta la Fase 3.
- El arranque aún usa `prisma db push`; el ciclo formal de migraciones y backups corresponde a la Fase 2.
- La entrega de correos de recuperación requiere configurar `PASSWORD_RESET_WEBHOOK_URL`; Docker local usa un token visible solo para desarrollo.
- No existe todavía un workflow de publicación en GitHub Container Registry.

## 0.1.0-alpha.1 - 2026-09-01

### Added

- PostgreSQL como fuente persistente de datos mediante Prisma.
- Contenedores separados para DocentOS y PostgreSQL.
- Volumen Docker persistente para el entorno local.
- Inicialización idempotente de datos de demostración.
- Endpoint público GET /api/version con versión, canal, edición y revisión.
- Versión visible en el pie de página.
- Plan de implementación funcional por fases.
- Estrategia documentada para ediciones Community e Internal.

### Changed

- El servidor dejó de depender de colecciones en memoria para los datos del LMS.
- Se actualizó la imagen base a Node.js 22.
- Se corrigió el modal de autenticación para renderizarse respecto al viewport.
- Se agregó información veraz de estado alpha en la documentación.

### Known limitations

- La autenticación y el token continúan siendo demostrativos.
- La sesión actual no es individual ni persistente.
- Los pagos y la activación VIP son simulados.
- No existen todavía migraciones Prisma versionadas.
- No existe todavía un proceso automático de backup.
- No existe todavía un workflow de publicación en GitHub Container Registry.

[0.1.0-alpha.1]: https://github.com/giantucchi-org/Docentos/releases/tag/v0.1.0-alpha.1
[0.2.0-alpha.1]: https://github.com/giantucchi-org/Docentos/releases/tag/v0.2.0-alpha.1
[0.3.0-alpha.1]: https://github.com/giantucchi-org/Docentos/releases/tag/v0.3.0-alpha.1
