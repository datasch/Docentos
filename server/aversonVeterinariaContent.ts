/**
 * Contenido real de estudio (26 guías completas en Markdown estructurado) y
 * 6 exámenes por fase (30 preguntas tipo admisión UNMSM Área C / UNFV) para
 * el curso privado de Medicina Veterinaria de Averson.
 */
import type { QuizQuestion } from './quizService.js';

export const AVERSON_LESSON_GUIDES: Record<string, string> = {
  'vet-phase-1-lesson-1': `## Objetivo
Comprender la arquitectura real del examen de admisión de **UNMSM (Área C — Ciencias de la Salud)** y **UNFV (Medicina Veterinaria)** para distribuir tu tiempo y esfuerzo en los cursos que más puntos definen tu ingreso.

## Conceptos clave
- **UNMSM (Área C):** Examen DECO (destrezas cognitivas) de **100 preguntas en 3 horas** (180 min → 1,8 min por pregunta). Evalúa Habilidad Verbal (incluye lectura breve en inglés), Habilidad Lógico-Matemática, Matemática, Física, Química, Biología y Humanidades.
- **UNFV (Medicina Veterinaria):** Evalúa razonamiento verbal y matemático más conocimientos de ciencias (Biología, Química, Física, Matemática) y letras/cultura general, premiando rapidez y precisión conceptual.
- **Principio 80/20 para Veterinaria:** En Área C, **Biología y Química** no solo tienen el mayor peso estratégico frente a otros cursos de ciencias, sino que son la base directa de tu futura carrera (bioquímica, farmacología, microbiología y anatomía).

## Esquema de distribución de tiempo sugerido (UNMSM 180 min)
- **Bloque 1 (0–45 min):** Biología + Química (aseguras tus puntos fuertes con la mente fresca).
- **Bloque 2 (45–90 min):** Habilidad Verbal + texto en inglés (lectura activa, sin releer tres veces).
- **Bloque 3 (90–130 min):** Habilidad Lógico-Matemática + Matemática + Física.
- **Bloque 4 (130–165 min):** Lenguaje, Historia, Geografía, Psicología, Filosofía, Economía y Cívica.
- **Bloque 5 (165–180 min):** Revisión de marcas en hoja óptica y resolución de dudas finales.

## Ejemplo tipo DECO UNMSM/UNFV
Si una pregunta te toma más de **2,5 minutos** y sigues sin encontrar el planteamiento, márcala con un círculo, avanza y regresa al final. Perder 6 minutos en una sola pregunta difícil puede costarte 3 preguntas fáciles que sí sabías.

## Errores frecuentes
- Estudiar todos los cursos por igual sin dar prioridad extra a Biología, Química y Habilidades.
- No practicar el llenado de hoja óptica bajo cronómetro real.
- Resolver preguntas difíciles al inicio y quedarte sin tiempo en el tramo final.`,

  'vet-phase-1-lesson-2': `## Objetivo
Dominar las preguntas de **Comprensión Lectora tipo DECO**, identificando jerarquía textual, inferencias válidas, extrapolaciones y lectura funcional de textos científicos cortos en inglés.

## Conceptos clave
- **Tema central:** Responde a *¿de qué trata el texto?* (frase nominal, sin verbo conjugado).
- **Idea principal:** Responde a *¿qué se afirma concretamente sobre el tema?* (oración con verbo).
- **Compatibilidad / Incompatibilidad:** Una afirmación compatible coincide directa o implícitamente con el texto; la incompatible contradice una premisa o introduce falsedades.
- **Inferencia:** Conclusión **necesaria** derivada de las premisas del texto (no es opinión ni suposición extrema).
- **Extrapolación:** Pregunta de escenario hipotético (*«si X cambiara, entonces…»*) que evalúa proyección lógica de la tesis del autor.
- **Inglés científico básico:** Identifica cognados (*vaccine, pathology, host, cell, enzyme*), conectores (*however, therefore, although, because*) y la idea global sin traducir palabra por palabra.

## Esquema de lectura activa en 3 pasos
1. **Escaneo estructural:** Subraya la tesis o afirmación repetida en el primer y último párrafo.
2. **Mapa mental por párrafo:** Escribe al margen una palabra clave de cada párrafo (*causa, mecanismo, caso, conclusión*).
3. **Filtro de alternativas:** Descarta opciones que exageren (*siempre, nunca, todos, únicamente*) cuando el texto usa matices (*frecuentemente, puede, en ciertos casos*).

## Ejemplo tipo DECO UNMSM/UNFV
*Texto:* «En la medicina veterinaria moderna, la resistencia antimicrobiana surge principalmente por el uso indiscriminado de antibióticos en producción animal; no obstante, las medidas de bioseguridad y vacunación reducen esta presión selectiva».
*Pregunta:* Se colige que una estrategia preventiva efectiva contra la resistencia bacteriana consiste en:
*Clave:* **fortalecer la vacunación y la bioseguridad para disminuir la dependencia de antibióticos.**

## Errores frecuentes
- Responder con conocimientos previos en lugar de lo que **realmente sostiene el texto**.
- Confundir el tema (sustantivo) con la idea principal (afirmación completa).
- Elegir inferencias demasiado amplias que no se justifican con las líneas del pasaje.`,

  'vet-phase-1-lesson-3': `## Objetivo
Consolidar precisión léxica, manejo de conectores lógicos, coherencia textual (plan de redacción y oración eliminada) y analogías clásicas, altamente evaluadas tanto en UNMSM como en UNFV.

## Conceptos clave
- **Sinonimia y antonimia contextual:** La palabra correcta depende del contexto de la oración, no solo del primer significado del diccionario.
- **Conectores lógicos esenciales:**
  - *Causa:* porque, pues, ya que, dado que.
  - *Consecuencia:* por lo tanto, por consiguiente, en consecuencia, así que.
  - *Oposición / Concesión:* pero, sin embargo, no obstante, aunque, a pesar de que.
  - *Adición / Énfasis:* además, asimismo, incluso, sobre todo.
- **Oración eliminada:** Se suprime por **impertinencia** (se sale del tema o enfoque) o **redundancia** (repite información ya contenida con mayor detalle en otra oración).
- **Plan de redacción (orden lógico):** Definición / etimología → origen / antecedentes → características / clasificación → ejemplos / aplicación → conclusión o proyección.
- **Analogías:** Formula una oración puente clara (*«A sirve para B»*, *«A es parte de B»*, *«A es agente de B»*) y exige el **mismo orden** y relación exacta.

## Ejemplo tipo DECO UNMSM/UNFV
*Analogía:* **ESTETOSCOPIO : AUSCULTAR ::**
Puente: «El estetoscopio es el instrumento utilizado para auscultar».
*Clave:* **MICROSCOPIO : OBSERVAR** (instrumento : función principal).

## Errores frecuentes
- Invertir el orden de los términos en una analogía (*OBSERVAR : MICROSCOPIO* no es equivalente).
- Eliminar una oración correcta solo porque es corta, sin verificar redundancia o impertinencia.
- Elegir conectores que suenan formales pero rompen la relación causa-efecto.`,

  'vet-phase-1-lesson-4': `## Objetivo
Resolver con seguridad los problemas clásicos de **Habilidad Lógico-Matemática**: ordenamiento, verdad y mentira, certezas, máximos/mínimos, cronometría, parentescos y razonamiento inductivo.

## Conceptos clave
- **Ordenamiento lineal y circular:** Fija primero los datos absolutos (*«Ana está frente a Luis»*, *«Pedro no está junto a Marta»*) y deja los relativos para el final.
- **Tablas de decisiones:** Usa matriz de filas (personas) × columnas (carreras/mascotas/distritos) marcando ✓ y ✗; al completar un ✓, tacha su fila y columna.
- **Verdad y mentira:** Detecta **contradicciones** (*A acusa a B, B dice que A miente* → uno dice verdad y uno miente) y **suposiciones** evaluando cada caso sin contradecir el enunciado.
- **Principio de Certezas (Peor de los Casos):** Para garantizar un evento, imagina que tienes la «peor suerte posible» agotando todos los casos desfavorables y suma **+1**.
- **Razonamiento inductivo:** Evalúa casos pequeños (\`n = 1, 2, 3\`), halla la ley de formación y verifica antes de generalizar a \`n\` grande.

## Fórmulas rápidas
- Conteo de segmentos en línea con \`n\` puntos: \`n(n - 1) / 2\`.
- Ángulo entre manecillas del reloj: \`θ = |30H - 11M/2|\`.
- Suma de los \`n\` primeros naturales: \`n(n + 1) / 2\`.

## Ejemplo tipo DECO UNMSM/UNFV
En un botiquín hay **5 jeringas rojas, 4 azules y 3 verdes** (idénticas al tacto). ¿Cuántas debes extraer como mínimo sin mirar para tener la certeza de obtener **1 de cada color**?
*Peor caso:* sacas todas las del grupo mayor (5 rojas), luego todas las del segundo mayor (4 azules) y finalmente 1 verde → \`5 + 4 + 1 = 10\` extracciones.

## Errores frecuentes
- Olvidar sumar el **+1** final en problemas de certezas.
- No revisar si la respuesta cumple *todas* las restricciones del enunciado.
- Intentar calcular casos enormes a mano en vez de inducir desde \`n = 1, 2, 3\`.`,

  'vet-phase-2-lesson-1': `## Objetivo
Aplicar con fluidez **razones, proporciones, porcentajes, regla de tres y mezclas**, herramientas matemáticas que además usarás toda la carrera veterinaria para calcular **dosis, diluciones y concentraciones**.

## Conceptos clave
- **Razón geométrica:** \`a / b = k\`. **Proporción:** igualdad de dos razones.
- **Magnitudes DP e IP:**
  - *Directamente proporcional (DP):* cociente constante (\`A / B = k\`). Más peso animal → más mg de fármaco.
  - *Inversamente proporcional (IP):* producto constante (\`A × B = k\`). Más velocidad → menos tiempo.
- **Porcentajes y aumentos/descuentos sucesivos:**
  - Descuento único equivalente a \`d1%\` y \`d2%\`: \`DU = d1 + d2 - (d1 × d2) / 100\`.
  - Aumento único equivalente a \`a1%\` y \`a2%\`: \`AU = a1 + a2 + (a1 × a2) / 100\`.
- **MCD y MCM:** Útiles para sincronización de vacunas, turnos, reparto exacto en envases y periodicidad.
- **Mezclas:** \`C_m = (C1×V1 + C2×V2) / (V1 + V2)\`.

## Ejemplo tipo DECO UNMSM/UNFV
Un antibiótico veterinario se indica a **10 mg/kg** para un perro de **12 kg**. El frasco tiene una concentración de **40 mg/mL**. ¿Cuántos mL debes administrar?
1. Dosis total: \`10 mg/kg × 12 kg = 120 mg\`.
2. Volumen: \`120 mg / (40 mg/mL) = 3 mL\`.

## Errores frecuentes
- Sumar directamente dos descuentos porcentuales (\`20% + 10% ≠ 30%\`; es \`28%\`).
- Confundir una relación IP con una DP en regla de tres compuesta.
- Descuidar unidades (\`mg\` vs \`g\`, \`mL\` vs \`L\`, \`kg\` vs \`g\`).`,

  'vet-phase-2-lesson-2': `## Objetivo
Resolver ecuaciones, inecuaciones, funciones y logaritmos con precisión algebraica, priorizando lo que alimenta directamente a **Química (pH y equilibrio)** y **Física**.

## Conceptos clave
- **Productos notables clave:**
  - \`(a ± b)² = a² ± 2ab + b²\`
  - \`a² - b² = (a - b)(a + b)\`
  - \`a³ ± b³ = (a ± b)(a² ∓ ab + b²)\`
- **Ecuación cuadrática \`ax² + bx + c = 0\`:**
  - Discriminante: \`Δ = b² - 4ac\` (\`Δ > 0\`: 2 raíces reales distintas; \`Δ = 0\`: raíz doble; \`Δ < 0\`: sin raíces reales).
  - Propiedades de raíces (Cardano): \`x1 + x2 = -b/a\`, \`x1·x2 = c/a\`.
- **Funciones:** Determina **dominio** (valores válidos de \`x\`: evitar división entre cero y raíces pares negativas) y **rango** (valores posibles de \`y\`).
- **Logaritmos (indispensables para pH):**
  - \`log_b(x) = y ⇔ b^y = x\` (con \`x > 0\`, \`b > 0\`, \`b ≠ 1\`).
  - \`log(A·B) = log A + log B\`; \`log(A/B) = log A - log B\`; \`log(A^n) = n·log A\`.

## Ejemplo tipo DECO UNMSM/UNFV
Si una solución gástrica tiene \`[H+] = 10^-3 M\`, ¿cuál es su pH?
Sabiendo que \`pH = -log[H+]\`: \`pH = -log(10^-3) = -(-3) = 3\`.

## Errores frecuentes
- Olvidar invertir el signo de desigualdad al multiplicar o dividir una inecuación por un número negativo.
- Aceptar soluciones que hacen cero el denominador o violan \`x > 0\` en un logaritmo.
- Confundir \`(a + b)²\` con \`a² + b²\`.`,

  'vet-phase-2-lesson-3': `## Objetivo
Manejar teoremas fundamentales de **geometría plana y del espacio** para calcular ángulos, longitudes, áreas y volúmenes (clave en diseño de recintos, tanques y problemas gráficos de admisión).

## Conceptos clave
- **Triángulos:** Suma de ángulos internos = \`180°\`; ángulo exterior = suma de los dos interiores no adyacentes.
- **Triángulos rectángulos notables:** \`(30°, 60°): k, k√3, 2k\`; \`(45°, 45°): k, k, k√2\`; \`(37°, 53°): 3k, 4k, 5k\`.
- **Relaciones métricas y Pitágoras:** \`a² + b² = c²\`; altura relativa a la hipotenusa \`h² = m·n\`.
- **Áreas clave:**
  - Triángulo: \`b·h / 2\` | Círculo: \`π·r²\` | Trapecio: \`(B + b)·h / 2\` | Sector circular: \`(θ·r²) / 2\` (\`θ\` en rad).
- **Volúmenes clave (geometría del espacio):**
  - Prisma / Cilindro: \`V = A_base × h\` (\`Cilindro: π·r²·h\`).
  - Pirámide / Cono: \`V = (A_base × h) / 3\`.
  - Esfera: \`V = (4/3)·π·r³\`.

## Ejemplo tipo DECO UNMSM/UNFV
Un corral triangular rectángulo tiene catetos de **6 m** y **8 m**. ¿Cuál es la longitud de la cerca en la hipotenusa?
Reconociendo el triángulo notable \`3-4-5\` multiplicado por \`2\`: \`c = 5 × 2 = 10 m\`. (Verificación: \`6² + 8² = 36 + 64 = 100 = 10²\`).

## Errores frecuentes
- Usar \`π·r²·h\` para un cono olvidando dividir entre **3**.
- Confundir diámetro con radio en fórmulas de círculo, cilindro o esfera.
- No trazar líneas auxiliares (altura o paralela) en figuras compuestas.`,

  'vet-phase-2-lesson-4': `## Objetivo
Consolidar **razones trigonométricas, ángulos notables, reducción al primer cuadrante e identidades fundamentales** para descomponer vectores en Física y resolver problemas de altura y distancia.

## Conceptos clave
- **Sistemas de medición angular:** \`180° = π rad = 200^g\`.
- **Razones en triángulo rectángulo (SOH-CAH-TOA):**
  - \`sen = CO/H\`, \`cos = CA/H\`, \`tan = CO/CA\`.
- **Valores notables:**
  - \`30°\`: \`sen = 1/2\`, \`cos = √3/2\`, \`tan = √3/3\`.
  - \`45°\`: \`sen = √2/2\`, \`cos = √2/2\`, \`tan = 1\`.
  - \`60°\`: \`sen = √3/2\`, \`cos = 1/2\`, \`tan = √3\`.
  - \`37°\`: \`sen = 3/5\`, \`cos = 4/5\`; \`53°\`: \`sen = 4/5\`, \`cos = 3/5\`.
- **Identidades pitagóricas:** \`sen²θ + cos²θ = 1\`; \`1 + tan²θ = sec²θ\`; \`1 + cot²θ = csc²θ\`.
- **Signos por cuadrante (CT):** I: todas (+); II: sen/csc (+); III: tan/cot (+); IV: cos/sec (+).

## Ejemplo tipo DECO UNMSM/UNFV
Calcula \`E = sen 30° + cos 60°\`.
Sustituyendo valores notables: \`E = 1/2 + 1/2 = 1\`.

## Errores frecuentes
- Intercambiar \`sen 37°\` (\`3/5\`) y \`cos 37°\` (\`4/5\`).
- Olvidar el signo negativo al reducir ángulos del II, III o IV cuadrante.
- Descomponer mal una fuerza: el cateto opuesto al ángulo siempre lleva \`sen\` y el adyacente lleva \`cos\`.`,

  'vet-phase-3-lesson-1': `## Objetivo
Dominar la estructura y función de las **biomoléculas inorgánicas y orgánicas** (agua, sales, carbohidratos, lípidos, proteínas y ácidos nucleicos), base de la bioquímica animal.

## Conceptos clave
- **Agua:** Dipolo eléctrico con puentes de hidrógeno → alto calor específico (termorregulación), cohesión/adhesión y solvente universal.
- **Carbohidratos (C, H, O):** Energía inmediata y estructural.
  - Monosacáridos: glucosa, fructosa, galactosa, ribosa, desoxirribosa.
  - Disacáridos (enlace glucosídico): maltosa, lactosa (glu+gal), sacarosa (glu+fru).
  - Polisacáridos: **almidón** (reserva vegetal), **glucógeno** (reserva animal en hígado y músculo), **celulosa** (pared vegetal), **quitina** (exoesqueleto y hongos).
- **Lípidos (enlace éster):** Reserva energética (9 kcal/g), aislamiento térmico, hormonas esteroides (colesterol) y **fosfolípidos** (bicapa de membrana).
- **Proteínas (C, H, O, N, S; enlace peptídico):** Polímeros de aminoácidos. Funciones: enzimática (aceleran reacciones bajando la energía de activación), estructural (colágeno, queratina), defensa (anticuerpos), transporte (hemoglobina).
- **Ácidos nucleicos (enlace fosfodiéster):**
  - **ADN:** Doble hélice, **desoxirribosa**, bases \`A, T, C, G\` (Chargaff: \`A=T\`, \`C=G\`).
  - **ARN:** Monocatenario, **ribosa**, bases \`A, U, C, G\`.

## Ejemplo tipo DECO UNMSM/UNFV
Si una muestra de ácido nucleico presenta **uracilo** ausente, **timina** en un 22 % y azúcar pentosa sin oxígeno en el carbono 2', se trata de **ADN** (y por regla de Chargaff tendrá 22 % de A, 28 % de C y 28 % de G).

## Errores frecuentes
- Confundir **glucógeno** (reserva animal) con **almidón** (reserva vegetal).
- Asignar timina al ARN o uracilo al ADN.
- Creer que las enzimas se consumen en la reacción (actúan como catalizadores reutilizables).`,

  'vet-phase-3-lesson-2': `## Objetivo
Diferenciar célula procariota y eucariota, asociar cada organela con su función fisiológica y dominar **transporte celular, fotosíntesis y respiración celular**.

## Conceptos clave
- **Procariotas (bacterias/arqueas):** Sin núcleo ni organelas membranosas; ribosomas **70S**, ADN circular en nucleoide.
- **Eucariotas (animales/vegetales/hongos/protozoos):** Núcleo verdadero, organelas membranosas, ribosomas **80S**. *Animal vs Vegetal:* la vegetal tiene pared celular de celulosa, cloroplastos y gran vacuola central; la animal tiene lisosomas y centriolos.
- **Organelas clave:**
  - *Mitocondria:* Respiración aeróbica (síntesis de ATP).
  - *RER:* Síntesis de proteínas de exportación. *REL:* Síntesis de lípidos y detoxificación hepática.
  - *Aparato de Golgi:* Empaquetamiento, glicosilación y secreción.
  - *Lisosomas:* Digestión intracelular (enzimas hidrolíticas).
- **Transporte de membrana:** Pasivo (sin ATP, a favor de gradiente: difusión simple, facilitada y ósmosis) vs Activo (con ATP, en contra de gradiente: bomba \`Na+/K+\`, endocitosis/exocitosis).
- **Respiración celular aeróbica (\`C6H12O6 + 6O2 → 6CO2 + 6H2O + 36–38 ATP\`):**
  1. *Glucólisis* (citosol): 2 ATP netos + 2 piruvatos + 2 NADH.
  2. *Ciclo de Krebs* (matriz mitocondrial): 2 ATP + NADH + FADH2 + CO2.
  3. *Fosforilación oxidativa / cadena respiratoria* (crestas mitocondriales): **~32–34 ATP** (la mayor producción de ATP); el \`O2\` es el aceptor final de electrones.

## Ejemplo tipo DECO UNMSM/UNFV
Un glóbulo rojo colocado en una solución **hipertónica** (más salina que su interior) pierde agua por ósmosis y se encoge (**crenación**). En una **hipotónica**, se hincha y puede estallar (**hemólisis**).

## Errores frecuentes
- Ubicar la glucólisis dentro de la mitocondria (ocurre en el **citosol**).
- Confundir crenación (medio hipertónico) con hemólisis (medio hipotónico).
- Pensar que los vegetales solo hacen fotosíntesis (también hacen respiración celular en sus mitocondrias).`,

  'vet-phase-3-lesson-3': `## Objetivo
Resolver ejercicios de **mitosis/meiosis, leyes de Mendel, grupos sanguíneos y dogma central de la biología molecular** sin errores de conteo ni terminología.

## Conceptos clave
- **Mitosis (células somáticas):** \`2n → 2\` células hijas \`2n\` idénticas (crecimiento y reparación). Fases: *Profase, Metafase (ecuador), Anafase (separación de cromátidas hermanas), Telofase*.
- **Meiosis (células germinales):** \`2n → 4\` células haploides \`n\` genéticamente distintas (gametos). En *Profase I (Paquiteno)* ocurre el **crossing-over** (variabilidad).
- **Genética Mendeliana:**
  - Homocigoto dominante \`AA\`, heterocigoto \`Aa\`, homocigoto recesivo \`aa\`.
  - Cruce monohíbrido \`Aa × Aa\` → Genotipo \`1 AA : 2 Aa : 1 aa\` | Fenotipo **\`3 dominante : 1 recesivo\`**.
  - Cruce dihíbrido \`AaBb × AaBb\` → Fenotipo \`9:3:3:1\`.
  - **Codominancia:** Grupo sanguíneo \`AB\` (ambos alelos \`I^A\` e \`I^B\` se expresan a la vez).
- **Dogma central:** \`ADN —(replicación)→ ADN —(transcripción)→ ARNm —(traducción en ribosomas)→ Proteína\`. Cada triplete de bases en ARNm es un **codón** (\`AUG\` inicia).

## Ejemplo tipo DECO UNMSM/UNFV
Si se cruzan dos perros heterocigotos para pelaje negro dominante (\`Nn × Nn\`), ¿qué porcentaje fenotípico tendrá pelaje blanco recesivo (\`nn\`)?
De los 4 casos (\`NN, Nn, Nn, nn\`), solo **1 de 4 = 25 %** será blanco (\`nn\`).

## Errores frecuentes
- Confundir proporción **genotípica** (\`1:2:1\`) con **fenotípica** (\`3:1\`).
- Olvidar que el crossing-over ocurre en **Profase I**, no en mitosis ni en meiosis II.
- Emparejar \`A-T\` en lugar de \`A-U\` al transcribir ADN a ARNm.`,

  'vet-phase-3-lesson-4': `## Objetivo
Reconocer diferencias estructurales entre **virus, bacterias, protozoarios, hongos y helmintos**, y comprender los mecanismos de **inmunidad, vacunación y zoonosis** esenciales para Medicina Veterinaria.

## Conceptos clave
- **Virus:** Entidades acelulares (cápside proteica + ADN o ARN). Son parásitos intracelulares obligados; **los antibióticos no los destruyen**. Ej. rabia, parvovirus, moquillo.
- **Bacterias:** Procariotas unicelulares con pared de peptidoglucano. Se tratan con antibióticos específicos. Ej. *Leptospira*, *Brucella*, *Salmonella*, *Mycobacterium bovis*.
- **Protozoarios y helmintos de interés veterinario:** *Toxoplasma gondii* (felinos → zoonosis), *Giardia*, *Taenia solium* (cisticercosis), *Echinococcus granulosus* (hidatidosis en perros/ovinos), *Fasciola hepatica* (caracol huésped intermediario).
- **Inmunidad:**
  - *Innata (inespecífica):* piel, mucosas, macrófagos, neutrófilos, inflamación.
  - *Adaptativa (específica, con memoria):* linfocitos **B** (anticuerpos / humoral) y linfocitos **T** (celular).
  - *Vacunación:* Inmunidad artificial **activa** (induce memoria propia). *Suero con anticuerpos:* artificial **pasiva**.

## Ejemplo tipo DECO UNMSM/UNFV
La **leptospirosis** es una zoonosis **bacteriana** (*Leptospira interrogans*) frecuente en épocas de inundaciones, transmitida por agua o suelo contaminados con **orina de roedores** infectados.

## Errores frecuentes
- Pensar que una vacuna es inmunidad pasiva (es **activa artificial** porque el organismo fabrica sus propios anticuerpos).
- Confundir enfermedades virales (rabia) con bacterianas (brucelosis, leptospirosis).
- Olvidar los hospedadores intermediarios en parasitología básica (*Fasciola*, *Taenia*, *Echinococcus*).`,

  'vet-phase-3-lesson-5': `## Objetivo
Comparar la anatomía y fisiología de los grandes grupos del **Reino Animalia** (énfasis en vertebrados) y los sistemas digestivo, circulatorio, respiratorio, excretor, nervioso y endocrino.

## Conceptos clave
- **Taxonomía y evolución:** Categorías (*Dominio → Reino → Filo → Clase → Orden → Familia → Género → Especie*). Selección natural (Darwin): supervivencia y reproducción diferencial de variantes favorables.
- **Circulación en vertebrados:**
  - *Peces:* corazón con **2 cavidades** (1A, 1V) → simple y completa.
  - *Anfibios y reptiles (excepto cocodrilos):* **3 cavidades** (2A, 1V) → doble e incompleta.
  - *Aves y mamíferos (y cocodrilos):* **4 cavidades** (2A, 2V) → **doble y completa** (sin mezcla de sangre venosa y arterial).
- **Digestión animal:** Rumiantes (bovinos, ovinos, camélidos) poseen estómago pluricavitario (rumen, retículo, omaso, abomaso) con simbiosis bacteriana para degradar celulosa. Aves tienen buche (almacenamiento) y molleja (trituración mecánica).
- **Respiración:** Branquial (peces), cutánea/pulmonar (anfibios), traqueal (insectos), pulmonar con sacos aéreos (aves), pulmonar con alvéolos (mamíferos).
- **Sistema endocrino clave:** Insulina (baja glucosa), glucagón (sube glucosa), adrenalina (respuesta de huida), TSH/T3/T4 (metabolismo).

## Ejemplo tipo DECO UNMSM/UNFV
Las **aves y los mamíferos** comparten un corazón tetracavitario (**2 aurículas y 2 ventrículos**), lo que permite una circulación **doble y completa** ideal para sostener su alta tasa metabólica endotérmica.

## Errores frecuentes
- Atribuir corazón de 3 cavidades a las aves (tienen **4**).
- Confundir el estómago verdadero glandular de un rumiante (**abomaso**) con el rumen.
- Olvidar que la mayoría de insectos respira por **tráqueas**, no por pulmones.`,

  'vet-phase-3-lesson-6': `## Objetivo
Integrar conceptos de **ecología, ciclos biogeoquímicos, ecorregiones del Perú, áreas naturales protegidas y el enfoque Una Salud (One Health)**.

## Conceptos clave
- **Niveles tróficos y regla del 10 %:** Productores → consumidores primarios → secundarios → terciarios; descomponedores (hongos y bacterias) reciclan la materia. Solo ~**10 %** de la energía pasa al siguiente nivel trófico.
- **Relaciones interespecíficas:** Mutualismo (+/+), comensalismo (+/0), parasitismo (+/-), depredación (+/-), competencia (-/-).
- **Ciclos biogeoquímicos:** En el **ciclo del nitrógeno**, bacterias fijadoras (*Rhizobium*) convierten \`N2\` atmosférico en compuestos asimilables (\`NH4+\`, \`NO3-\`).
- **Ecorregiones (Brack Egg):** Perú tiene **11 ecorregiones** (Mar frío de la corriente peruana, Mar tropical, Desierto del Pacífico, Bosque seco ecuatorial, Bosque tropical del Pacífico, Serranía esteparia, Puna, Páramo, Selva alta, Selva baja y Sabana de palmeras).
- **Enfoque Una Salud (One Health):** Reconoce que la **salud animal, la salud humana y la salud ambiental** están estrechamente conectadas (control de zoonosis, inocuidad alimentaria y conservación de ecosistemas).

## Ejemplo tipo DECO UNMSM/UNFV
Si los productores de una pradera almacenan \`10 000 kcal\`, los consumidores primarios (herbívoros) aprovechan aproximadamente \`1 000 kcal\` y los consumidores secundarios cerca de \`100 kcal\` (regla del diezmo ecológico).

## Errores frecuentes
- Confundir comensalismo (+/0) con mutualismo (+/+).
- Olvidar el papel esencial de bacterias y hongos descomponedores para cerrar el ciclo de la materia.
- No diferenciar Puna (alta y fría del centro-sur) de Páramo (frío y muy húmedo del norte).`,

  'vet-phase-4-lesson-1': `## Objetivo
Dominar estructura atómica, números cuánticos, configuración electrónica y propiedades periódicas para predecir cómo reaccionan los elementos químicos.

## Conceptos clave
- **Partículas subatómicas:** \`Z\` (número atómico = protones), \`A\` (número de masa = \`Z + n\`), carga en ion (\`e- = Z - q\`).
- **Números cuánticos \`(n, l, ml, ms)\`:**
  - \`n\` (nivel): \`1, 2, 3…\`
  - \`l\` (subnivel): \`s=0, p=1, d=2, f=3\`.
  - \`ml\`: de \`-l\` a \`+l\`.
  - \`ms\`: \`+1/2\` o \`-1/2\`.
- **Configuración electrónica (Regla de Möller):** \`1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶…\`
  - El mayor nivel \`n\` da el **periodo**.
  - Los electrones de valencia definen el **grupo** representativo (A).
- **Tendencias periódicas (aumentan hacia → y ↑ en general):**
  - *Electronegatividad, energía de ionización y afinidad electrónica:* aumentan de izquierda a derecha y de abajo hacia arriba (el **Flúor** es el más electronegativo).
  - *Radio atómico y carácter metálico:* aumentan en sentido opuesto (← y ↓).

## Ejemplo tipo DECO UNMSM/UNFV
Para el **cloro (\`Z = 17\`)**: \`1s² 2s² 2p⁶ 3s² 3p⁵\` = \`[Ne] 3s² 3p⁵\`.
Mayor nivel = \`3\` (periodo 3); electrones de valencia = \`2 + 5 = 7\` (**grupo VIIA**, halógenos).

## Errores frecuentes
- Olvidar que el subnivel \`4s\` se llena **antes** que \`3d\`, pero al formar cationes se pierden primero electrones del mayor nivel (\`4s\`).
- Invertir la tendencia del radio atómico (crece hacia abajo y a la **izquierda**).`,

  'vet-phase-4-lesson-2': `## Objetivo
Distinguir tipos de enlace químico, geometría/polaridad molecular y formular correctamente **compuestos inorgánicos** (óxidos, hidróxidos, ácidos y sales).

## Conceptos clave
- **Enlaces interatómicos:**
  - *Iónico:* transferencia de electrones (**metal + no metal**, p. ej., \`NaCl\`, \`CaCl2\`). Sólidos cristalinos, altos puntos de fusión, conducen electricidad fundidos o en agua.
  - *Covalente:* compartición de electrones (**no metal + no metal**, p. ej., \`H2O\`, \`CO2\`, \`O2\`). Puede ser polar (diferente electronegatividad) o apolar (igual electronegatividad).
  - *Metálico:* «mar de electrones» deslocalizados (conductividad térmica y eléctrica).
- **Fuerzas intermoleculares (de mayor a menor intensidad típica):** **Puente de hidrógeno** (\`H\` unido a \`F, O, N\`) > dipolo-dipolo > fuerzas de London (dispersión).
- **Funciones inorgánicas:**
  - Metal + \`O2\` → Óxido básico + \`H2O\` → **Hidróxido** (\`-OH\`).
  - No metal + \`O2\` → Óxido ácido (anhídrido) + \`H2O\` → **Ácido oxácido**.
  - Ácido + Hidróxido → **Sal + Agua** (neutralización).

## Ejemplo tipo DECO UNMSM/UNFV
El **agua (\`H2O\`)** tiene enlace covalente polar y forma **puentes de hidrógeno**, lo que explica su elevado punto de ebullición (\`100 °C\`) frente a moléculas similares como \`H2S\` (\`-60 °C\`).

## Errores frecuentes
- Clasificar un compuesto de dos no metales como iónico (error frecuente con \`HCl\` o \`CO2\`).
- Equivocar el estado de oxidación del oxígeno (\`-2\`, salvo peróxidos \`-1\`) o hidrógeno (\`+1\`, salvo hidruros metálicos \`-1\`).`,

  'vet-phase-4-lesson-3': `## Objetivo
Resolver cálculos cuantitativos de **estequiometría, gases ideales, molaridad, diluciones y pH** sin errores de unidades ni de reactivo limitante.

## Conceptos clave
- **Mol y masa molar:** \`n = m / M\` (\`1 mol = 6,022 × 10²³\` partículas).
- **Estequiometría:** Balancea siempre la ecuación **primero** (conservación de masa). Identifica el **reactivo limitante** comparando \`moles disponibles / coeficiente estequiométrico\` (el menor valor es el limitante).
- **Gases ideales (\`P·V = n·R·T\`):** Con \`T\` **obligatoriamente en Kelvin** (\`K = °C + 273\`). En condiciones normales (CN: \`1 atm\`, \`0 °C\`), \`1 mol\` ocupa **\`22,4 L\`**.
- **Soluciones y dilución:**
  - *Molaridad:* \`M = n_soluto / V_solución(L)\`.
  - *Dilución:* \`C1 · V1 = C2 · V2\`.
- **Ácidos, bases y pH:** \`pH = -log[H+]\`, \`pOH = -log[OH-]\`, **\`pH + pOH = 14\`** (a 25 °C). \`pH < 7\` ácido; \`7\` neutro; \`> 7\` básico.

## Ejemplo tipo DECO UNMSM/UNFV
¿Cuál es la molaridad de una solución preparada disolviendo **2 moles de \`NaCl\`** en **500 mL** de solución?
Convierte el volumen a litros: \`500 mL = 0,5 L\`. Luego \`M = 2 / 0,5 = 4 M\`.

## Errores frecuentes
- Dejar el volumen en **mL** en vez de litros al calcular molaridad.
- Usar temperatura en **°C** en la ecuación de gases ideales.
- Calcular el producto a partir del reactivo en exceso en vez del limitante.`,

  'vet-phase-4-lesson-4': `## Objetivo
Reconocer la hibridación del carbono y las principales **funciones orgánicas**, esenciales para entender carbohidratos, lípidos, proteínas y fármacos veterinarios.

## Conceptos clave
- **Propiedades del carbono:** Tetravalencia y autosaturación.
- **Hibridación:**
  - \`sp³\`: enlaces simples (tetraédrico, \`109,5°\`) → alcanos.
  - \`sp²\`: un enlace doble (trigonal plano, \`120°\`) → alquenos y aromáticos.
  - \`sp\`: un enlace triple (lineal, \`180°\`) → alquinos.
- **Funciones orgánicas principales (identificación rápida):**
  - *Alcohol:* \`R-OH\` (*etanol*).
  - *Éter:* \`R-O-R'\`.
  - *Aldehído:* \`R-CHO\` (grupo carbonilo en extremo).
  - *Cetona:* \`R-CO-R'\` (carbonilo interno).
  - *Ácido carboxílico:* **\`R-COOH\`** (*ácido acético, aminoácidos*).
  - *Éster:* \`R-COO-R'\` (aromas y triglicéridos).
  - *Amina:* \`R-NH2\` (*bases orgánicas, alcaloides*).
  - *Amida:* \`R-CONH2\` (*enlace peptídico entre aminoácidos*).

## Ejemplo tipo DECO UNMSM/UNFV
En un aminoácido típico (\`H2N-CHR-COOH\`), los dos grupos funcionales característicos son el grupo **amino (\`-NH2\`)** y el grupo **ácido carboxílico (\`-COOH\`)**.

## Errores frecuentes
- Confundir **aldehído (\`-CHO\`)** con **cetona (\`-CO-\`)** o **alcohol (\`-OH\`)**.
- Contar mal el número de enlaces pi (\`π\`): simple = \`1σ\`, doble = \`1σ + 1π\`, triple = \`1σ + 2π\`.`,

  'vet-phase-5-lesson-1': `## Objetivo
Dominar cinemática, dinámica, trabajo/energía e hidrostática para resolver problemas numéricos rápidos de Física en admisión.

## Conceptos clave
- **Análisis dimensional:** \`[v] = LT⁻¹\`, \`[a] = LT⁻²\`, \`[F] = MLT⁻²\`, \`[E] = ML²T⁻²\`.
- **MRU y MRUV:**
  - MRU: \`d = v·t\`.
  - MRUV: \`v_f = v_0 ± a·t\` | \`d = v_0·t ± ½·a·t²\` | \`v_f² = v_0² ± 2·a·d\`.
- **Dinámica (Newton):** \`ΣF = m·a\`; peso \`W = m·g\` (\`g ≈ 10 m/s²\`); rozamiento \`f_r = μ·N\`.
- **Trabajo y energía:** \`W = F·d·cos θ\`; \`E_c = ½·m·v²\`; \`E_p = m·g·h\`. Sin fricción, la energía mecánica se conserva (\`E_mi = E_mf\`).
- **Hidrostática:** Presión \`P = F / A\`; presión hidrostática \`P_h = ρ·g·h\`; **empuje de Arquímedes** \`E = ρ_líq · g · V_sumergido\`.

## Ejemplo tipo DECO UNMSM/UNFV
Un móvil parte del reposo (\`v_0 = 0\`) con aceleración constante **\`a = 2 m/s²\`** durante **\`4 s\`**. Su velocidad final es:
\`v_f = 0 + 2 × 4 = 8 m/s\`. (Distancia recorrida: \`½ × 2 × 4² = 16 m\`).

## Errores frecuentes
- Usar \`g = 9,8\` cuando el problema indica explícitamente \`g = 10 m/s²\`.
- Olvidar convertir \`km/h\` a \`m/s\` (se divide entre **\`3,6\`**).
- Creer que en un lanzamiento vertical la aceleración es cero en la altura máxima (la *velocidad* es cero; la gravedad sigue siendo \`g\`).`,

  'vet-phase-5-lesson-2': `## Objetivo
Comprender **calorimetría, termodinámica, electrostática, circuitos (Ley de Ohm), ondas y óptica básica**.

## Conceptos clave
- **Calorimetría:** Calor sensible \`Q = m·c_e·ΔT\`; calor latente (cambio de fase) \`Q = m·L\`. En mezclas aisladas: \`ΣQ = 0\` (\`Q_ganado + Q_perdido = 0\`).
- **Electrostática y corriente eléctrica:**
  - Ley de Ohm: **\`V = I · R\`**.
  - Potencia eléctrica: \`P = V·I = I²·R = V²/R\`.
  - Resistencias en **serie:** \`R_eq = R1 + R2\` (misma corriente \`I\`).
  - Resistencias en **paralelo:** \`1/R_eq = 1/R1 + 1/R2\` (mismo voltaje \`V\`).
- **Ondas:** \`v = λ · f\` (\`λ\`: longitud de onda, \`f\`: frecuencia en Hz).
- **Óptica geométrica:** Reflexión (\`θ_i = θ_r\`) y refracción (Ley de Snell: \`n1·sen θ1 = n2·sen θ2\`).

## Ejemplo tipo DECO UNMSM/UNFV
Por una resistencia de **\`10 Ω\`** circula una corriente de **\`2 A\`**. ¿Cuál es la diferencia de potencial entre sus extremos?
Por Ley de Ohm: \`V = I · R = 2 × 10 = 20 V\`.

## Errores frecuentes
- Sumar resistencias en **paralelo** como si estuvieran en serie.
- Mezclar unidades (\`mA\` en vez de \`A\`, \`cm\` en vez de \`m\`).
- Confundir calor sensible (cambia \`T\`) con calor latente (cambia de fase a \`T\` constante).`,

  'vet-phase-5-lesson-3': `## Objetivo
Asegurar puntos rápidos en **Lenguaje (ortografía, sintaxis, gramática) y Literatura** (clásica, española, hispanoamericana y peruana).

## Conceptos clave
- **Acentuación general:** Agudas (terminan en \`n, s\` o vocal), graves (no terminan en \`n, s\` ni vocal), esdrújulas y sobresdrújulas (siempre llevan tilde).
- **Tilde diacrítica imprescindible:** \`tú\` (pronombre) vs \`tu\` (posesivo); \`él\` vs \`el\`; \`mí\` vs \`mi\`; \`sí\` (afirmación/pronombre) vs \`si\` (condicional); \`té\` (infusión) vs \`te\` (pronombre); \`dé\` (verbo dar) vs \`de\`; \`sé\` (saber/ser) vs \`se\`; \`más\` (cantidad) vs \`mas\` (pero).
- **Sintaxis de la oración simple:** Sujeto (concuerda en número y persona con el verbo) + Predicado (OD, OI, CC).
- **Literatura peruana clave:** Inca Garcilaso (*Comentarios reales*), Ricardo Palma (*Tradiciones peruanas*), César Vallejo (*Los heraldos negros, Trilce*), José María Arguedas (*Los ríos profundos*), Mario Vargas Llosa (*La ciudad y los perros*).

## Ejemplo tipo DECO UNMSM/UNFV
Marca la opción con uso correcto de tilde diacrítica:
«**Tú** sabes que **tu** perro necesita su vacuna anual» → primer *tú* es pronombre personal (con tilde), segundo *tu* es determinante posesivo (sin tilde).

## Errores frecuentes
- Tildar monosílabos que no llevan tilde (*fue, dio, vio, fe, ti, di*).
- Confundir *mas* (sin tilde = «pero») con *más* (con tilde = cantidad).`,

  'vet-phase-5-lesson-4': `## Objetivo
Dominar los hitos fundamentales de **Historia del Perú, Historia Universal y Geografía del Perú** que aparecen con mayor frecuencia en UNMSM y UNFV.

## Conceptos clave
- **Perú prehispánico:**
  - *Caral:* civilización más antigua de América.
  - *Chavín (Horizonte Temprano):* arquitectura religiosa y cerámica monocroma.
  - *Nazca:* geoglifos y **puquios** (acueductos subterráneos en el desierto). *Moche:* metalurgia (Señor de Sipán) y huacos retrato.
  - *Wari:* primer gran imperio andino y red de caminos. *Tahuantinsuyo (Incas):* mita, ayni, minca, quipus y andenes.
- **Virreinato, Independencia y República:** Reformas borbónicas, rebelión de Túpac Amaru II (1780), San Martín (1821) y Bolívar (1824); prosperidad falaz (guano), Guerra del Pacífico (1879–1883).
- **Historia Universal:** Revolución Industrial, Primera Guerra Mundial (1914–1918), Segunda Guerra Mundial (1939–1945) y Guerra Fría.
- **Geografía del Perú:** **8 regiones naturales** (Pulgar Vidal: Chala, Yunga, Quechua, Suni, Puna, Janca, Rupa Rupa, Omagua) y **3 vertientes hidrográficas** (Pacífico, Atlántico/Amazonas y Titicaca).

## Ejemplo tipo DECO UNMSM/UNFV
La cultura preinca reconocida por construir una ingeniosa red de acueductos subterráneos denominados **puquios** para irrigar el árido desierto de la costa sur peruana fue **Nazca**.

## Errores frecuentes
- Confundir el *ayni* (reciprocidad entre miembros del ayllu) con la *mita* (trabajo obligatorio por turnos para el Estado).
- Invertir *Rupa Rupa* (selva alta) y *Omagua* (selva baja).`,

  'vet-phase-5-lesson-5': `## Objetivo
Fijar los conceptos esenciales de **Psicología, Filosofía, Economía y Educación Cívica** para sumar puntos de cierre con rapidez.

## Conceptos clave
- **Psicología:** Procesos cognitivos (sensación, percepción, atención, memoria, pensamiento) y afectivos (emociones, sentimientos, pasiones). Condicionamiento clásico (Pávlov: estímulo–respuesta) vs operante (Skinner: refuerzos y castigos).
- **Filosofía:** Epistemología (teoría del conocimiento científico), gnoseología (origen del conocimiento: racionalismo vs empirismo), ética y axiología (valores).
- **Economía:** Ley de demanda (a mayor precio, menor cantidad demandada, *ceteris paribus*) y ley de oferta (a mayor precio, mayor cantidad ofrecida). Inflación = subida sostenida del nivel general de precios. BCRP preserva la estabilidad monetaria.
- **Educación Cívica:** Tres poderes del Estado peruano (**Ejecutivo, Legislativo y Judicial**). Organismos autónomos clave: TC, JNE, ONPE, RENIEC, Defensoría del Pueblo, Contraloría y BCRP.

## Ejemplo tipo DECO UNMSM/UNFV
Según la Constitución Política del Perú, la separación de poderes garantiza el equilibrio democrático entre los tres poderes del Estado: **Ejecutivo, Legislativo y Judicial**.

## Errores frecuentes
- Confundir las funciones de **ONPE** (organiza elecciones), **JNE** (administra justicia electoral) y **RENIEC** (padrón e identidad).
- Confundir desplazamiento *a lo largo* de la curva de demanda (cambio de precio) con desplazamiento *de toda* la curva (ingresos, gustos).`,

  'vet-phase-6-lesson-1': `## Objetivo
Ejecutar un **Simulacro Integral #1 formato UNMSM (Área C — 100 preguntas / 3 h)** bajo condiciones reales de examen para medir resistencia, precisión y ritmo.

## Protocolo de ejecución estricta
- **Ambiente:** Mesa despejada, solo lápiz, borrador, cronómetro de 180 minutos (sin celular, sin internet ni calculadora).
- **Orden estratégico recomendado:** Biología y Química → Habilidades (Verbal + Lógico) → Matemática y Física → Humanidades.
- **Marcado seguro:** No dejes la hoja óptica para el último minuto; traslada respuestas al terminar cada bloque de 20–25 preguntas.
- **Regla de los 150 segundos:** Si una pregunta se traba pasados 2,5 minutos, márcala para segunda vuelta y continúa.

## Plantilla de análisis post-simulacro
1. Cuenta aciertos, errores y preguntas en blanco **por cada curso**.
2. Clasifica cada fallo en: **(a) Concepto olvidado**, **(b) Mala lectura del enunciado**, **(c) Error de cálculo/signo**, o **(d) Falta de tiempo**.
3. Anota únicamente los fallos tipo *(a)* en tu cuaderno de errores y repásalos en las próximas 48 horas.

## Ejemplo tipo DECO UNMSM/UNFV
En un simulacro de 100 preguntas, subir 8 respuestas seguras en **Biología y Química** suele darte un salto real mucho más estable que forzar 2 problemas complejos de geometría del espacio.

## Errores frecuentes
- Pausar el cronómetro durante el simulacro (distorsiona tu resistencia real).
- Solo mirar el puntaje total sin analizar *qué tipo de error* te restó puntos.`,

  'vet-phase-6-lesson-2': `## Objetivo
Realizar el **Simulacro Integral #2 orientado al formato UNFV (Medicina Veterinaria)** priorizando agilidad mental, verbal, razonamiento matemático y ciencias básicas.

## Conceptos clave y diferencias frente a UNMSM
- **Ritmo:** Suele presentar enunciados más directos que demandan respuesta veloz y dominio de definiciones precisas (analogías, sinónimos/antónimos, fórmulas base de química/física y clasificación biológica).
- **Control de riesgo:** Revisa siempre la regla vigente de puntos en contra en el reglamento de admisión de ese año antes de adivinar preguntas dudosas.
- **Prioridad temática:** Biología (célula, genética, zoología, salud), Química (nomenclatura, soluciones, orgánica), Verbal y RM.

## Checklist de comparación Diagnóstico vs Simulacro #2
- Variación de puntaje total (meta: mejora progresiva ≥ +25 % frente a tu diagnóstico de Fase 1).
- Reducción de errores por lectura apresurada a menos del 10 %.
- Tiempo sobrante mínimo de **10–15 minutos** para verificar hoja óptica.

## Ejemplo tipo DECO UNMSM/UNFV
En preguntas de léxico o anatomía comparada, lee **las cuatro/cinco opciones** antes de marcar: a menudo el distractor usa una palabra muy parecida a la correcta.

## Errores frecuentes
- Confiarte por haber practicado solo formato largo y perder precisión en preguntas directas.
- Dejar en blanco preguntas que sí sabías por no gestionar bien el tiempo final.`,

  'vet-phase-6-lesson-3': `## Objetivo
Aplicar un **cierre inteligente** las 48 horas previas al examen de admisión para rendir al máximo nivel cognitivo y emocional.

## Conceptos clave
- **Regla de las 48 horas:** NO aprendas temas completamente nuevos dos días antes; solo consolida tu **cuaderno de errores**, formularios de 2 páginas y cuadros comparativos de Biología/Química.
- **Sueño y fisiología:** Dormir **7–8 horas** la noche previa potencia la memoria de trabajo y evita errores tontos de signo o lectura; trasnochar «repasando todo» reduce tu puntaje.
- **Documentos obligatorios:** Ten listo desde la noche anterior tu **DNI vigente**, **ficha/carné de postulante impreso**, lápiz, borrador, tajador y ropa cómoda según lo que permita el prospecto oficial.
- **Gestión de ansiedad:** Respiración 4–4–4 (inhala 4 s, mantén 4 s, exhala 4 s) antes de abrir el cuadernillo.

## Checklist del día del examen
- Desayuno ligero conocido (no probar comidas nuevas ese día).
- Llegada al local con **al menos 45–60 minutos** de anticipación.
- Verificación final de que tu código/tema en la hoja óptica coincida exactamente con tu cuadernillo.

## Ejemplo tipo DECO UNMSM/UNFV
Recordar el **enfoque Una Salud (One Health)** y tu meta profesional te ayuda a mantener foco y calma durante las 3 horas: no necesitas responder el 100 % perfecto, sino rendir de manera consistente en todo lo que preparaste.

## Errores frecuentes
- Estudiar hasta la madrugada del día anterior.
- Olvidar verificar qué objetos están prohibidos (relojes inteligentes, celulares, mochilas) en el prospecto oficial.`,
};

export const AVERSON_QUIZZES_BY_PHASE: Record<number, QuizQuestion[]> = {
  1: [
    {
      id: 'vet-q1-1',
      topic: 'Estructura del examen UNMSM (Área C)',
      lessonOrder: 1,
      text: 'En el examen de admisión de la UNMSM (Área C — Ciencias de la Salud), ¿cuál es la estructura clásica de preguntas y tiempo?',
      options: [
        '60 preguntas en 2 horas',
        '100 preguntas en 3 horas',
        '120 preguntas en 4 horas',
        '80 preguntas en 1,5 horas',
      ],
      correctIndex: 1,
      explanation: 'El examen general de UNMSM consta de 100 preguntas tipo DECO para resolverse en 3 horas (180 minutos).',
    },
    {
      id: 'vet-q1-2',
      topic: 'Comprensión lectora DECO e inferencias',
      lessonOrder: 2,
      text: '¿Qué caracteriza correctamente a una pregunta de INFERENCIA en comprensión lectora?',
      options: [
        'Pide repetir literalmente la primera oración del texto',
        'Exige una opinión personal del postulante sobre el tema',
        'Obliga a deducir una conclusión implícita derivada de las premisas del texto',
        'Solicita buscar el significado etimológico de una palabra fuera de contexto',
      ],
      correctIndex: 2,
      explanation: 'Una inferencia válida es una conclusión implícita respaldada lógicamente por las premisas del propio pasaje.',
    },
    {
      id: 'vet-q1-3',
      topic: 'Analogías y relaciones semánticas',
      lessonOrder: 3,
      text: 'Identifica la pareja análoga exacta para: ESTETOSCOPIO : AUSCULTAR ::',
      options: [
        'MICROSCOPIO : OBSERVAR',
        'MEDICAMENTO : ENFERMEDAD',
        'OPERAR : BISTURÍ',
        'VETERINARIO : CLÍNICA',
      ],
      correctIndex: 0,
      explanation: 'La relación es instrumento : función principal en ese mismo orden (el estetoscopio sirve para auscultar; el microscopio, para observar).',
    },
    {
      id: 'vet-q1-4',
      topic: 'Principio de certezas (Peor de los casos)',
      lessonOrder: 4,
      text: 'En una caja hay 5 esferas rojas, 4 azules y 3 verdes. ¿Cuántas debes extraer al azar como mínimo para tener la certeza de obtener 1 de cada color?',
      options: ['3', '8', '10', '12'],
      correctIndex: 2,
      explanation: 'En el peor de los casos extraes primero las 5 rojas, luego las 4 azules y recién una verde: 5 + 4 + 1 = 10.',
    },
    {
      id: 'vet-q1-5',
      topic: 'Conectores lógicos y coherencia textual',
      lessonOrder: 3,
      text: 'Completa con el conector lógico adecuado: «Estudió Biología y Química de forma constante; __________, obtuvo el primer puesto en el simulacro».',
      options: ['sin embargo', 'por consiguiente', 'a pesar de que', 'aunque'],
      correctIndex: 1,
      explanation: '«Por consiguiente» expresa una relación de consecuencia lógica entre el estudio constante y el buen resultado.',
    },
    {
      id: 'vet-q1-6',
      topic: 'Estructura del examen UNMSM (Área C)',
      lessonOrder: 1,
      text: 'En el Área C de UNMSM (Ciencias de la Salud / Medicina Veterinaria), ¿cuál es el promedio aproximado de tiempo disponible por pregunta en el examen de 100 preguntas en 3 horas?',
      options: ['0,8 minutos', '1,8 minutos', '3,0 minutos', '4,5 minutos'],
      correctIndex: 1,
      explanation: '180 minutos divididos entre 100 preguntas equivalen exactamente a 1,8 minutos (108 segundos) por pregunta.',
    },
    {
      id: 'vet-q1-7',
      topic: 'Priorización estratégica en admisión',
      lessonOrder: 1,
      text: 'Al distribuir el estudio semanal para Medicina Veterinaria, ¿por qué conviene priorizar Biología y Química bajo el principio 80/20?',
      options: [
        'Porque no existen preguntas de Habilidad Verbal en Área C',
        'Porque tienen alto peso competitivo y son base directa de la carrera veterinaria',
        'Porque garantizan ingreso automático sin responder las demás áreas',
        'Porque el prospecto oficial prohíbe estudiar Física o Matemática',
      ],
      correctIndex: 1,
      explanation: 'Biología y Química aportan ventaja real en el Área C y constituyen los pilares de cursos como bioquímica, farmacología y microbiología.',
    },
    {
      id: 'vet-q1-8',
      topic: 'Tema central vs idea principal',
      lessonOrder: 2,
      text: '¿Cuál es la diferencia fundamental entre el TEMA CENTRAL y la IDEA PRINCIPAL de un texto científico?',
      options: [
        'El tema siempre es una oración con verbo y la idea principal es un solo sustantivo',
        'El tema se expresa como frase nominal sin verbo conjugado; la idea principal afirma algo concreto con verbo',
        'El tema solo aparece en el título y la idea principal solo en la bibliografía',
        'No existe diferencia: ambos responden a la misma pregunta literal',
      ],
      correctIndex: 1,
      explanation: 'El tema responde a «¿de qué trata?» (frase nominal) y la idea principal responde a «¿qué se afirma concretamente?» (oración con verbo).',
    },
    {
      id: 'vet-q1-9',
      topic: 'Extrapolación en comprensión lectora',
      lessonOrder: 2,
      text: 'En comprensión lectora tipo DECO, una pregunta de EXTRAPOLACIÓN evalúa principalmente:',
      options: [
        'La memorización de fechas secundarias mencionadas al pie de página',
        'La traducción literal de un párrafo completo del español al inglés',
        'La proyección lógica de la tesis del autor ante un escenario hipotético modificado',
        'La corrección ortográfica de las tildes empleadas por el autor',
      ],
      correctIndex: 2,
      explanation: 'Extrapolar consiste en plantear un supuesto («si X cambiara…») y deducir qué ocurriría respetando la lógica del texto.',
    },
    {
      id: 'vet-q1-10',
      topic: 'Lectura científica básica en inglés',
      lessonOrder: 2,
      text: 'En un breve texto biomédico en inglés, ¿qué función cumple el conector «HOWEVER»?',
      options: ['Causa', 'Consecuencia', 'Contraste u oposición', 'Adición'],
      correctIndex: 2,
      explanation: '«However» significa «sin embargo» e introduce un giro, matiz u oposición respecto a la idea anterior.',
    },
    {
      id: 'vet-q1-11',
      topic: 'Oración eliminada (criterios)',
      lessonOrder: 3,
      text: 'En un ejercicio de oraciones eliminadas, ¿cuáles son los dos criterios clásicos para suprimir una oración?',
      options: [
        'Longitud y dificultad léxica',
        'Impertinencia (se sale del tema) y redundancia (repite información)',
        'Uso de coma y tiempo verbal',
        'Presencia de cifras y nombres propios',
      ],
      correctIndex: 1,
      explanation: 'Una oración se elimina cuando aporta un tema ajeno (impertinencia) o repite innecesariamente lo ya dicho con mayor detalle (redundancia).',
    },
    {
      id: 'vet-q1-12',
      topic: 'Plan de redacción y orden lógico',
      lessonOrder: 3,
      text: '¿Cuál es el orden deductivo más frecuente en un ejercicio de Plan de Redacción científico?',
      options: [
        'Conclusión → ejemplos → definición → antecedentes',
        'Definición → antecedentes → características → aplicaciones → conclusión',
        'Ejemplos → anécdota → bibliografía → definición',
        'Aplicaciones → conclusión → preguntas → origen',
      ],
      correctIndex: 1,
      explanation: 'El orden lógico deductivo avanza desde la definición general y origen hacia sus características, ejemplos/aplicaciones y cierre.',
    },
    {
      id: 'vet-q1-13',
      topic: 'Conteo de segmentos',
      lessonOrder: 4,
      text: 'Sobre una línea recta se ubican 6 puntos consecutivos. ¿Cuántos segmentos en total se pueden contar?',
      options: ['6', '10', '15', '30'],
      correctIndex: 2,
      explanation: 'Con n puntos colineales se forman n(n − 1) / 2 segmentos: 6 × 5 / 2 = 15 segmentos.',
    },
    {
      id: 'vet-q1-14',
      topic: 'Cronometría (ángulo de manecillas)',
      lessonOrder: 4,
      text: '¿Qué ángulo menor forman las manecillas de un reloj cuando marca exactamente las 3:00?',
      options: ['45°', '60°', '90°', '120°'],
      correctIndex: 2,
      explanation: 'Con θ = |30H − 11M/2| para H = 3 y M = 0: θ = |90 − 0| = 90°.',
    },
    {
      id: 'vet-q1-15',
      topic: 'Verdad y mentira (contradicción)',
      lessonOrder: 4,
      text: 'Ana dice: «Betto rompió el microscopio». Betto afirma: «Ana miente». Si se sabe que exactamente uno dice la verdad, ¿qué conclusión es obligatoria?',
      options: [
        'Ambos dicen la verdad',
        'Ambos mienten',
        'Uno dice la verdad y el otro miente por tratarse de afirmaciones contradictorias',
        'El dato es insuficiente para determinar si hay contradicción',
      ],
      correctIndex: 2,
      explanation: 'Como Betto niega directamente la afirmación de Ana, forman una contradicción lógica: necesariamente tienen valores de verdad opuestos.',
    },
  ],
  2: [
    {
      id: 'vet-q2-1',
      topic: 'Regla de tres y cálculo de dosis',
      lessonOrder: 1,
      text: 'Un medicamento veterinario se dosifica a 10 mg/kg para un perro de 12 kg. Si el frasco tiene 40 mg/mL, ¿cuántos mL corresponden?',
      options: ['1,5 mL', '3 mL', '4 mL', '12 mL'],
      correctIndex: 1,
      explanation: 'Dosis total = 10 × 12 = 120 mg. Volumen = 120 / 40 = 3 mL.',
    },
    {
      id: 'vet-q2-2',
      topic: 'Porcentajes y diluciones',
      lessonOrder: 1,
      text: '¿Cuántos mililitros de soluto puro hay en 250 mL de una solución al 20 % v/v?',
      options: ['20 mL', '25 mL', '50 mL', '100 mL'],
      correctIndex: 2,
      explanation: 'El 20 % de 250 mL es (20 / 100) × 250 = 50 mL.',
    },
    {
      id: 'vet-q2-3',
      topic: 'Logaritmos y cálculo de pH',
      lessonOrder: 2,
      text: 'Si una solución presenta una concentración de [H+] = 10^-3 M, ¿cuál es su pH?',
      options: ['3', '7', '11', '14'],
      correctIndex: 0,
      explanation: 'Por definición, pH = -log[H+] = -log(10^-3) = 3 (solución ácida).',
    },
    {
      id: 'vet-q2-4',
      topic: 'Triángulos rectángulos y Pitágoras',
      lessonOrder: 3,
      text: 'En un triángulo rectángulo cuyos catetos miden 6 m y 8 m, ¿cuánto mide la hipotenusa?',
      options: ['7 m', '9 m', '10 m', '14 m'],
      correctIndex: 2,
      explanation: 'Por Pitágoras (o triángulo notable 3-4-5 multiplicado por 2): √(6² + 8²) = √100 = 10 m.',
    },
    {
      id: 'vet-q2-5',
      topic: 'Razones trigonométricas de ángulos notables',
      lessonOrder: 4,
      text: 'Calcula el valor exacto de: sen(30°) + cos(60°)',
      options: ['0,5', '1', '√3', '2'],
      correctIndex: 1,
      explanation: 'Tanto sen(30°) como cos(60°) valen 1/2; al sumarlos se obtiene 1.',
    },
    {
      id: 'vet-q2-6',
      topic: 'Descuentos sucesivos',
      lessonOrder: 1,
      text: 'Una clínica veterinaria aplica dos descuentos sucesivos del 20 % y 10 % en vacunas. ¿A qué descuento único equivalen?',
      options: ['30 %', '28 %', '25 %', '18 %'],
      correctIndex: 1,
      explanation: 'DU = d1 + d2 − (d1 × d2)/100 = 20 + 10 − (200)/100 = 28 %.',
    },
    {
      id: 'vet-q2-7',
      topic: 'MCM y sincronización de turnos',
      lessonOrder: 1,
      text: 'Un medicamento se aplica cada 6 horas y otro cada 8 horas. Si ambos se administran juntos a las 08:00, ¿después de cuántas horas volverán a coincidir?',
      options: ['12 h', '14 h', '24 h', '48 h'],
      correctIndex: 2,
      explanation: 'El mínimo común múltiplo de 6 y 8 es 24, por lo que vuelven a coincidir cada 24 horas.',
    },
    {
      id: 'vet-q2-8',
      topic: 'Magnitudes inversamente proporcionales',
      lessonOrder: 1,
      text: 'Si 4 técnicos completan el inventario de un bioterio en 9 días, ¿cuántos días tardarán 6 técnicos trabajando al mismo ritmo?',
      options: ['4 días', '6 días', '12 días', '13,5 días'],
      correctIndex: 1,
      explanation: 'Son magnitudes IP (producto constante): 4 × 9 = 6 × x → x = 36 / 6 = 6 días.',
    },
    {
      id: 'vet-q2-9',
      topic: 'Productos notables y factorización',
      lessonOrder: 2,
      text: 'Al factorizar completamente x² − 9, ¿qué expresión se obtiene?',
      options: ['(x − 3)²', '(x + 3)²', '(x − 3)(x + 3)', 'x(x − 9)'],
      correctIndex: 2,
      explanation: 'Por diferencia de cuadrados: a² − b² = (a − b)(a + b), así que x² − 9 = (x − 3)(x + 3).',
    },
    {
      id: 'vet-q2-10',
      topic: 'Ecuaciones lineales',
      lessonOrder: 2,
      text: 'Resuelve la ecuación: 3x − 7 = 2x + 5. ¿Cuál es el valor de x?',
      options: ['2', '6', '12', '−2'],
      correctIndex: 2,
      explanation: 'Restando 2x y sumando 7 en ambos miembros: x = 12.',
    },
    {
      id: 'vet-q2-11',
      topic: 'Propiedades de logaritmos',
      lessonOrder: 2,
      text: '¿Cuál es el valor de log₂(32)?',
      options: ['4', '5', '6', '8'],
      correctIndex: 1,
      explanation: 'Como 2⁵ = 32, se cumple directamente que log₂(32) = 5.',
    },
    {
      id: 'vet-q2-12',
      topic: 'Ángulos internos de un triángulo',
      lessonOrder: 3,
      text: 'Dos ángulos internos de un triángulo miden 48° y 72°. ¿Cuánto mide el tercer ángulo interno?',
      options: ['50°', '60°', '70°', '80°'],
      correctIndex: 1,
      explanation: 'La suma de ángulos internos es 180°: 180° − (48° + 72°) = 60°.',
    },
    {
      id: 'vet-q2-13',
      topic: 'Área del círculo',
      lessonOrder: 3,
      text: 'Si un corral circular tiene radio r = 5 m, ¿cuál es su área exacta en función de π?',
      options: ['10π m²', '20π m²', '25π m²', '50π m²'],
      correctIndex: 2,
      explanation: 'El área de un círculo es A = πr² = π(5)² = 25π m².',
    },
    {
      id: 'vet-q2-14',
      topic: 'Identidad pitagórica trigonométrica',
      lessonOrder: 4,
      text: 'Para cualquier ángulo agudo α, ¿a qué es igual sen²(α) + cos²(α)?',
      options: ['0', '1', '2', 'tan(α)'],
      correctIndex: 1,
      explanation: 'La identidad trigonométrica pitagórica fundamental establece que sen²(α) + cos²(α) = 1.',
    },
    {
      id: 'vet-q2-15',
      topic: 'Razones trigonométricas (45°)',
      lessonOrder: 4,
      text: '¿Cuál es el valor exacto de tan(45°) + cot(45°)?',
      options: ['1', '√2', '2', '4'],
      correctIndex: 2,
      explanation: 'Tanto tan(45°) como cot(45°) valen 1; por tanto 1 + 1 = 2.',
    },
  ],
  3: [
    {
      id: 'vet-q3-1',
      topic: 'Bioquímica y ácidos nucleicos (ADN/ARN)',
      lessonOrder: 1,
      text: '¿Qué par de componentes es exclusivo del ADN frente al ARN?',
      options: [
        'Desoxirribosa y timina',
        'Ribosa y uracilo',
        'Ribosa y guanina',
        'Glucosa y citosina',
      ],
      correctIndex: 0,
      explanation: 'El ADN contiene el azúcar desoxirribosa y la base nitrogenada timina; el ARN contiene ribosa y uracilo.',
    },
    {
      id: 'vet-q3-2',
      topic: 'Respiración celular aeróbica y ATP',
      lessonOrder: 2,
      text: '¿En qué etapa de la respiración celular aeróbica se produce la mayor cantidad de ATP?',
      options: [
        'Glucólisis en el citosol',
        'Fermentación láctica',
        'Ciclo de Krebs',
        'Fosforilación oxidativa (cadena respiratoria)',
      ],
      correctIndex: 3,
      explanation: 'La cadena respiratoria y fosforilación oxidativa en las crestas mitocondriales generan aproximadamente 32–34 ATP por glucosa.',
    },
    {
      id: 'vet-q3-3',
      topic: 'Genética Mendeliana (cruces monohíbridos)',
      lessonOrder: 3,
      text: 'En un cruce monohíbrido entre dos individuos heterocigotos (Aa × Aa) con dominancia completa, ¿cuál es la proporción fenotípica esperada?',
      options: ['1 : 1', '3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1'],
      correctIndex: 1,
      explanation: 'El genotipo resulta 1 AA : 2 Aa : 1 aa, pero fenotípicamente hay 3 dominantes por cada 1 recesivo (3 : 1).',
    },
    {
      id: 'vet-q3-4',
      topic: 'Microbiología, zoonosis e inmunidad',
      lessonOrder: 4,
      text: '¿Qué zoonosis bacteriana se transmite frecuentemente por contacto con agua contaminada con orina de roedores infectados?',
      options: ['Parvovirus', 'Rabia', 'Leptospirosis', 'Fasciolasis'],
      correctIndex: 2,
      explanation: 'La leptospirosis es producida por la bacteria Leptospira interrogans, eliminada en la orina de reservorios como roedores.',
    },
    {
      id: 'vet-q3-5',
      topic: 'Anatomía y circulación en vertebrados',
      lessonOrder: 5,
      text: '¿Cómo es el corazón y la circulación en aves y mamíferos?',
      options: [
        '2 cavidades; circulación simple y completa',
        '3 cavidades; circulación doble e incompleta',
        '3 cavidades; circulación simple e incompleta',
        '4 cavidades; circulación doble y completa',
      ],
      correctIndex: 3,
      explanation: 'Aves y mamíferos tienen 2 aurículas y 2 ventrículos (4 cavidades), evitando la mezcla de sangre oxigenada y desoxigenada.',
    },
    {
      id: 'vet-q3-6',
      topic: 'Carbohidratos de reserva animal',
      lessonOrder: 1,
      text: '¿Cuál es el polisacárido de reserva energética más abundante en hígado y músculo de mamíferos?',
      options: ['Almidón', 'Celulosa', 'Glucógeno', 'Quitina'],
      correctIndex: 2,
      explanation: 'El glucógeno almacena glucosa en animales (hígado y músculo esquelético); el almidón cumple esa función en plantas.',
    },
    {
      id: 'vet-q3-7',
      topic: 'Proteínas y enlace peptídico',
      lessonOrder: 1,
      text: '¿Qué tipo de enlace une a los aminoácidos para formar una cadena polipeptídica?',
      options: ['Enlace glucosídico', 'Enlace éster', 'Enlace peptídico', 'Puente disulfuro'],
      correctIndex: 2,
      explanation: 'El enlace peptídico (covalente tipo amida) une el grupo carboxilo de un aminoácido con el grupo amino del siguiente.',
    },
    {
      id: 'vet-q3-8',
      topic: 'Organelas celulares y digestión intracelular',
      lessonOrder: 2,
      text: '¿Qué organela membranosa contiene enzimas hidrolíticas encargadas de la digestión intracelular?',
      options: ['Ribosoma', 'Lisosoma', 'Centriolo', 'Nucleolo'],
      correctIndex: 1,
      explanation: 'Los lisosomas almacenan hidrolasas ácidas que degradan macromoléculas, partículas fagocitadas y organelas envejecidas.',
    },
    {
      id: 'vet-q3-9',
      topic: 'Fotosíntesis (fase luminosa)',
      lessonOrder: 2,
      text: '¿Cuál es la fuente de electrones que permite liberar oxígeno molecular (O₂) durante la fase luminosa de la fotosíntesis?',
      options: ['El dióxido de carbono (CO₂)', 'El agua (H₂O)', 'La glucosa', 'El ATP'],
      correctIndex: 1,
      explanation: 'Durante la fotólisis del agua en el tilacoide se rompen moléculas de H₂O liberando O₂, protones y electrones.',
    },
    {
      id: 'vet-q3-10',
      topic: 'Meiosis y variabilidad genética',
      lessonOrder: 3,
      text: '¿En qué proceso se generan 4 células hijas haploides genéticamente distintas a partir de una célula diploide?',
      options: ['Mitosis', 'Fisión binaria', 'Meiosis', 'Gemación'],
      correctIndex: 2,
      explanation: 'La meiosis reduce la ploidía de 2n a n e introduce variabilidad mediante el entrecruzamiento (crossing-over) en profase I.',
    },
    {
      id: 'vet-q3-11',
      topic: 'Dogma central (transcripción)',
      lessonOrder: 3,
      text: '¿Cómo se denomina el proceso mediante el cual se sintetiza ARN mensajero a partir de un molde de ADN?',
      options: ['Replicación', 'Transcripción', 'Traducción', 'Transducción'],
      correctIndex: 1,
      explanation: 'La transcripción copia una secuencia de ADN a ARNm gracias a la enzima ARN polimerasa.',
    },
    {
      id: 'vet-q3-12',
      topic: 'Inmunidad adaptativa y vacunas',
      lessonOrder: 4,
      text: '¿Qué tipo de inmunidad adquiere un animal al recibir una vacuna con antígenos atenuados o inactivados?',
      options: [
        'Inmunidad pasiva natural',
        'Inmunidad pasiva artificial',
        'Inmunidad activa artificial',
        'Inmunidad innata física',
      ],
      correctIndex: 2,
      explanation: 'La vacuna induce al propio sistema inmune a producir anticuerpos y células de memoria (inmunidad activa artificial).',
    },
    {
      id: 'vet-q3-13',
      topic: 'Clasificación del Reino Animalia',
      lessonOrder: 5,
      text: '¿Qué filo de invertebrados reúne a los insectos, arácnidos y crustáceos, caracterizados por exoesqueleto de quitina y apéndices articulados?',
      options: ['Anélidos', 'Moluscos', 'Artrópodos', 'Equinodermos'],
      correctIndex: 2,
      explanation: 'Los artrópodos poseen cuerpo segmentado, apéndices articulados y exoesqueleto quitinoso (incluyen vectores de importancia veterinaria).',
    },
    {
      id: 'vet-q3-14',
      topic: 'Fisiología respiratoria en aves',
      lessonOrder: 5,
      text: '¿Qué estructuras accesorias del aparato respiratorio de las aves hacen posible un flujo continuo de aire durante el vuelo?',
      options: ['Opérculos', 'Sacos aéreos', 'Branquias internas', 'Tráqueas cutáneas'],
      correctIndex: 1,
      explanation: 'Los sacos aéreos ventilan los pulmones rígidos de las aves de manera unidireccional y eficiente.',
    },
    {
      id: 'vet-q3-15',
      topic: 'Ciclos biogeoquímicos (nitrógeno)',
      lessonOrder: 6,
      text: 'En el ciclo del nitrógeno, ¿qué organismos convierten principalmente el nitrógeno atmosférico (N₂) en amonio aprovechable por las plantas?',
      options: ['Bacterias fijadoras de nitrógeno', 'Herbívoros rumiantes', 'Algas pardas', 'Consumidores terciarios'],
      correctIndex: 0,
      explanation: 'Bacterias como Rhizobium y Azotobacter fijan N₂ atmosférico transformándolo en compuestos nitrogenados asimilables.',
    },
  ],
  4: [
    {
      id: 'vet-q4-1',
      topic: 'Configuración electrónica y tabla periódica',
      lessonOrder: 1,
      text: 'Un átomo neutro tiene número atómico Z = 17 (Cloro). ¿Cuántos electrones de valencia posee y a qué grupo pertenece?',
      options: [
        '5 electrones — grupo VA',
        '7 electrones — grupo VIIA',
        '2 electrones — grupo IIA',
        '8 electrones — grupo VIIIA',
      ],
      correctIndex: 1,
      explanation: 'Su configuración es [Ne] 3s² 3p⁵: suma 2 + 5 = 7 electrones en su capa externa (grupo VIIA, halógenos).',
    },
    {
      id: 'vet-q4-2',
      topic: 'Enlace químico (iónico vs covalente)',
      lessonOrder: 2,
      text: '¿Qué tipo de enlace predomina cuando un metal cede electrones a un no metal con alta electronegatividad (ej. NaCl)?',
      options: ['Enlace iónico', 'Enlace covalente apolar', 'Enlace metálico', 'Puente de hidrógeno'],
      correctIndex: 0,
      explanation: 'La transferencia de electrones de un metal a un no metal forma iones opuestos unidos por atracción electrostática (enlace iónico).',
    },
    {
      id: 'vet-q4-3',
      topic: 'Soluciones y molaridad',
      lessonOrder: 3,
      text: 'Si se disuelven 2 moles de NaCl en agua hasta completar 500 mL de solución, ¿cuál es su molaridad?',
      options: ['1 M', '2 M', '4 M', '0,5 M'],
      correctIndex: 2,
      explanation: '500 mL equivalen a 0,5 L. M = n / V(L) = 2 / 0,5 = 4 M.',
    },
    {
      id: 'vet-q4-4',
      topic: 'Funciones orgánicas (-COOH)',
      lessonOrder: 4,
      text: '¿A qué función orgánica corresponde el grupo funcional -COOH?',
      options: ['Alcohol', 'Aldehído', 'Cetona', 'Ácido carboxílico'],
      correctIndex: 3,
      explanation: 'El grupo carboxilo (-COOH) identifica a los ácidos carboxílicos, presentes también en todos los aminoácidos.',
    },
    {
      id: 'vet-q4-5',
      topic: 'Estequiometría y relación molar',
      lessonOrder: 3,
      text: 'Según la ecuación balanceada 2 H2 + O2 → 2 H2O, ¿cuántos moles de H2O se forman a partir de 4 moles de H2 con oxígeno en exceso?',
      options: ['2 moles', '4 moles', '6 moles', '8 moles'],
      correctIndex: 1,
      explanation: 'La relación molar H2 : H2O es 2 : 2 (1 : 1), por lo que 4 moles de H2 producen exactamente 4 moles de H2O.',
    },
    {
      id: 'vet-q4-6',
      topic: 'Propiedades periódicas (electronegatividad)',
      lessonOrder: 1,
      text: '¿Cuál de los siguientes elementos es el más electronegativo de la tabla periódica?',
      options: ['Sodio (Na)', 'Carbono (C)', 'Flúor (F)', 'Cloro (Cl)'],
      correctIndex: 2,
      explanation: 'El flúor ocupa la esquina superior derecha (sin gases nobles) y tiene la mayor electronegatividad (4,0 en la escala de Pauling).',
    },
    {
      id: 'vet-q4-7',
      topic: 'Isótopos y número atómico',
      lessonOrder: 1,
      text: 'Dos átomos son ISÓTOPOS cuando comparten el mismo número de:',
      options: ['Neutrones', 'Protones (Z)', 'Nucleones (A)', 'Niveles de energía únicamente'],
      correctIndex: 1,
      explanation: 'Los isótopos pertenecen al mismo elemento (igual Z), diferenciándose únicamente en su cantidad de neutrones y masa (A).',
    },
    {
      id: 'vet-q4-8',
      topic: 'Enlace covalente y compartición electrónica',
      lessonOrder: 2,
      text: 'En una molécula de agua (H₂O), ¿qué tipo de enlace intramolecular mantiene unidos al oxígeno y los hidrógenos?',
      options: ['Enlace iónico', 'Enlace covalente polar', 'Enlace metálico', 'Fuerza de London'],
      correctIndex: 1,
      explanation: 'Oxígeno e hidrógeno son no metales que comparten electrones de forma desigual por diferencia de electronegatividad (enlace covalente polar).',
    },
    {
      id: 'vet-q4-9',
      topic: 'Nomenclatura inorgánica (óxidos básicos)',
      lessonOrder: 2,
      text: 'Al reaccionar un óxido básico (metal + oxígeno) con agua, ¿qué función inorgánica se obtiene?',
      options: ['Ácido oxácido', 'Hidróxido (base)', 'Sal haloidea', 'Hidruro metálico'],
      correctIndex: 1,
      explanation: 'Óxido básico + agua → hidróxido (por ejemplo: Na₂O + H₂O → 2 NaOH).',
    },
    {
      id: 'vet-q4-10',
      topic: 'Fórmula de dilución de soluciones',
      lessonOrder: 3,
      text: 'Se tiene 1 L de solución 6 M de HCl y se añade agua hasta obtener 3 L. ¿Cuál es la nueva molaridad?',
      options: ['1 M', '2 M', '3 M', '18 M'],
      correctIndex: 1,
      explanation: 'En una dilución C₁·V₁ = C₂·V₂ → 6 × 1 = C₂ × 3 → C₂ = 2 M.',
    },
    {
      id: 'vet-q4-11',
      topic: 'Gases ideales (ecuación universal)',
      lessonOrder: 3,
      text: 'En la ecuación de los gases ideales PV = nRT, si la temperatura aumenta manteniendo V y n constantes, la presión P:',
      options: ['Disminuye proporcionalmente', 'Permanece constante', 'Aumenta proporcionalmente', 'Se reduce a la mitad'],
      correctIndex: 2,
      explanation: 'Por la ley de Gay-Lussac, a volumen constante la presión es directamente proporcional a la temperatura absoluta (K).',
    },
    {
      id: 'vet-q4-12',
      topic: 'Hibridación del carbono',
      lessonOrder: 4,
      text: '¿Qué tipo de hibridación presenta un átomo de carbono unido exclusivamente por enlaces simples (como en el metano CH₄)?',
      options: ['sp', 'sp²', 'sp³', 'sp³d'],
      correctIndex: 2,
      explanation: 'Con cuatro enlaces sigma simples y geometría tetraédrica (109,5°), el carbono presenta hibridación sp³.',
    },
    {
      id: 'vet-q4-13',
      topic: 'Grupos funcionales (alcoholes)',
      lessonOrder: 4,
      text: '¿Qué grupo funcional caracteriza a los alcoholes?',
      options: ['Hidroxilo (−OH)', 'Carbonilo terminal (−CHO)', 'Amino (−NH₂)', 'Éter (−O−)'],
      correctIndex: 0,
      explanation: 'Los alcoholes presentan el grupo hidroxilo (−OH) unido a un carbono saturado (ej. etanol CH₃CH₂OH).',
    },
    {
      id: 'vet-q4-14',
      topic: 'Hidrocarburos insaturados (alquenos)',
      lessonOrder: 4,
      text: 'Un hidrocarburo de cadena abierta que presenta un doble enlace carbono-carbono pertenece a la familia de los:',
      options: ['Alcanos', 'Alquenos', 'Alquinos', 'Aromáticos'],
      correctIndex: 1,
      explanation: 'Los alquenos presentan al menos un doble enlace C=C y responden a la fórmula general CₙH₂ₙ.',
    },
    {
      id: 'vet-q4-15',
      topic: 'Balanceo y conservación de masa',
      lessonOrder: 3,
      text: '¿Qué ley ponderal exige que el número de átomos de cada elemento sea igual en reactantes y productos al balancear una ecuación?',
      options: [
        'Ley de conservación de la masa (Lavoisier)',
        'Ley de Boyle-Mariotte',
        'Ley de Coulomb',
        'Ley de Charles',
      ],
      correctIndex: 0,
      explanation: 'Lavoisier estableció que la materia no se crea ni se destruye en una reacción química ordinaria, solo se transforma.',
    },
  ],
  5: [
    {
      id: 'vet-q5-1',
      topic: 'Cinemática y MRUV',
      lessonOrder: 1,
      text: 'Un cuerpo parte del reposo con aceleración constante a = 2 m/s². ¿Qué velocidad tendrá después de 4 segundos?',
      options: ['4 m/s', '8 m/s', '12 m/s', '16 m/s'],
      correctIndex: 1,
      explanation: 'En MRUV: vf = v0 + a·t = 0 + (2)(4) = 8 m/s.',
    },
    {
      id: 'vet-q5-2',
      topic: 'Circuitos eléctricos y Ley de Ohm',
      lessonOrder: 2,
      text: 'Si una corriente de 2 A circula por una resistencia eléctrica de 10 Ω, ¿cuál es la diferencia de potencial aplicada?',
      options: ['5 V', '12 V', '20 V', '40 V'],
      correctIndex: 2,
      explanation: 'Por la Ley de Ohm: V = I · R = 2 A × 10 Ω = 20 V.',
    },
    {
      id: 'vet-q5-3',
      topic: 'Tilde diacrítica y normativa del español',
      lessonOrder: 3,
      text: 'Completa correctamente usando tilde diacrítica: «___ sabes que ___ perro necesita su vacuna anual».',
      options: ['Tú — tu', 'Tu — tú', 'Tú — tú', 'Tu — tu'],
      correctIndex: 0,
      explanation: '«Tú» (pronombre personal) lleva tilde; «tu» (determinante posesivo antes de «perro») no lleva tilde.',
    },
    {
      id: 'vet-q5-4',
      topic: 'Culturas preincas e ingeniería hidráulica',
      lessonOrder: 4,
      text: '¿Qué cultura preincaica de la costa sur destacó por construir acueductos subterráneos llamados puquios?',
      options: ['Chavín', 'Moche', 'Nazca', 'Tiahuanaco'],
      correctIndex: 2,
      explanation: 'La cultura Nazca desarrolló la ingeniería hidráulica de los puquios para aprovechar aguas subterráneas en zonas áridas.',
    },
    {
      id: 'vet-q5-5',
      topic: 'Educación cívica y poderes del Estado',
      lessonOrder: 5,
      text: '¿Cuáles son los tres poderes del Estado según la Constitución Política del Perú?',
      options: [
        'Judicial, Electoral y Militar',
        'Ejecutivo, Municipal y Fiscal',
        'Legislativo, Constitucional y Regional',
        'Ejecutivo, Legislativo y Judicial',
      ],
      correctIndex: 3,
      explanation: 'El Estado peruano se organiza bajo la separación de poderes Ejecutivo, Legislativo y Judicial.',
    },
    {
      id: 'vet-q5-6',
      topic: 'Segunda Ley de Newton',
      lessonOrder: 1,
      text: 'Sobre un bloque de 5 kg actúa una fuerza neta de 20 N. ¿Qué aceleración adquiere el bloque?',
      options: ['2 m/s²', '4 m/s²', '15 m/s²', '100 m/s²'],
      correctIndex: 1,
      explanation: 'Por la Segunda Ley de Newton: F = m · a → a = 20 / 5 = 4 m/s².',
    },
    {
      id: 'vet-q5-7',
      topic: 'Energía cinética',
      lessonOrder: 1,
      text: 'Calcula la energía cinética de un objeto de 2 kg que se mueve con rapidez constante de 6 m/s.',
      options: ['6 J', '12 J', '36 J', '72 J'],
      correctIndex: 2,
      explanation: 'Ec = (1/2) · m · v² = 0,5 × 2 × 36 = 36 J.',
    },
    {
      id: 'vet-q5-8',
      topic: 'Primera Ley de la Termodinámica',
      lessonOrder: 2,
      text: '¿Qué principio físico fundamental expresa la Primera Ley de la Termodinámica?',
      options: [
        'El calor siempre fluye del cuerpo frío al caliente',
        'La conservación de la energía en procesos térmicos',
        'La imposibilidad de acelerar partículas con masa',
        'Que toda resistencia tiene voltaje constante',
      ],
      correctIndex: 1,
      explanation: 'La Primera Ley establece que la energía no se crea ni se destruye: Q = ΔU + W.',
    },
    {
      id: 'vet-q5-9',
      topic: 'Resistencias en serie',
      lessonOrder: 2,
      text: 'Si dos resistencias de 6 Ω y 4 Ω se conectan en serie, ¿cuál es su resistencia equivalente?',
      options: ['2,4 Ω', '5 Ω', '10 Ω', '24 Ω'],
      correctIndex: 2,
      explanation: 'En serie las resistencias se suman directamente: Req = 6 + 4 = 10 Ω.',
    },
    {
      id: 'vet-q5-10',
      topic: 'Acentuación general (esdrújulas)',
      lessonOrder: 3,
      text: '¿Cuál de las siguientes palabras es ESDRÚJULA y, por tanto, lleva tilde siempre?',
      options: ['Examen', 'Microscopio', 'Médico', 'Salud'],
      correctIndex: 2,
      explanation: '«Médico» tiene la mayor fuerza de voz en la antepenúltima sílaba (mé-di-co); todas las esdrújulas se tildan.',
    },
    {
      id: 'vet-q5-11',
      topic: 'Historia del Perú (Chavín)',
      lessonOrder: 4,
      text: '¿En qué actual región del Perú se ubica el centro ceremonial de Chavín de Huántar?',
      options: ['Cusco', 'Áncash', 'Ica', 'Arequipa'],
      correctIndex: 1,
      explanation: 'Chavín de Huántar está situado en la provincia de Huari, región Áncash, durante el Horizonte Temprano.',
    },
    {
      id: 'vet-q5-12',
      topic: 'Organización incaica (ayni vs mita)',
      lessonOrder: 4,
      text: '¿Qué forma de trabajo incaico se basaba en la reciprocidad mutua entre miembros del mismo ayllu?',
      options: ['Mita', 'Ayni', 'Tributo colonial', 'Encomienda'],
      correctIndex: 1,
      explanation: 'El ayni era ayuda mutua entre familias del ayllu; la mita era trabajo obligatorio por turnos para el Estado inca.',
    },
    {
      id: 'vet-q5-13',
      topic: 'Geografía del Perú (regiones naturales)',
      lessonOrder: 4,
      text: 'Según las ocho regiones naturales de Javier Pulgar Vidal, ¿cómo se denomina la región de la Selva Baja?',
      options: ['Rupa Rupa', 'Omagua', 'Yunga', 'Puna'],
      correctIndex: 1,
      explanation: 'Omagua corresponde a la selva baja (80–400 m s. n. m.), mientras Rupa Rupa corresponde a la selva alta.',
    },
    {
      id: 'vet-q5-14',
      topic: 'Economía básica (ley de demanda)',
      lessonOrder: 5,
      text: 'Según la ley de demanda (ceteris paribus), cuando aumenta el precio de un bien, ¿qué ocurre con su cantidad demandada?',
      options: ['Aumenta', 'Disminuye', 'No varía jamás', 'Se vuelve infinita'],
      correctIndex: 1,
      explanation: 'Existe relación inversa entre precio y cantidad demandada, manteniendo los demás factores constantes.',
    },
    {
      id: 'vet-q5-15',
      topic: 'Organismos autónomos electorales',
      lessonOrder: 5,
      text: 'En el Perú, ¿qué organismo autónomo se encarga específicamente de organizar y ejecutar los procesos electorales?',
      options: ['BCRP', 'ONPE', 'Contraloría General', 'Defensoría del Pueblo'],
      correctIndex: 1,
      explanation: 'La ONPE organiza elecciones, el JNE imparte justicia electoral y el RENIEC gestiona el padrón e identidad.',
    },
  ],
  6: [
    {
      id: 'vet-q6-1',
      topic: 'Estrategia de tiempo en simulacro UNMSM',
      lessonOrder: 1,
      text: 'Durante un simulacro real de 3 horas, ¿cuál es la mejor estrategia cuando una pregunta te bloquea más de 2,5 minutos?',
      options: [
        'Insistir 10 minutos más hasta resolverla sin avanzar',
        'Marcarla para segunda vuelta, continuar con tus áreas fuertes y regresar al final',
        'Salir del examen y volver a estudiar todo el curso',
        'Dejar en blanco las siguientes diez preguntas por nervios',
      ],
      correctIndex: 1,
      explanation: 'Gestionar el tiempo asegura primero los puntos accesibles y evita perder preguntas fáciles por atascarse en una sola.',
    },
    {
      id: 'vet-q6-2',
      topic: 'Cuaderno de errores y mejora cíclica',
      lessonOrder: 1,
      text: '¿Para qué sirve principalmente el cuaderno de errores después de cada simulacro?',
      options: [
        'Registrar el concepto fallado y volver a resolver el problema días después',
        'Copiar las preguntas correctas para inflar la confianza',
        'Reemplazar por completo los libros y apuntes del curso',
        'Contar cuántas horas dormiste durante la semana',
      ],
      correctIndex: 0,
      explanation: 'El cuaderno de errores convierte tus fallos en aprendizaje dirigido y evita repetir la misma trampa el día del examen.',
    },
    {
      id: 'vet-q6-3',
      topic: 'Descanso y preparación las 48 h previas',
      lessonOrder: 3,
      text: '¿Cuál es la recomendación más efectiva durante las 48 horas previas al examen de admisión?',
      options: [
        'Intentar aprender desde cero todos los temas que no estudiaste en el año',
        'Trasnochar haciendo tres simulacros seguidos la noche anterior',
        'Dormir 7–8 horas y repasar ligeramente solo formularios y tu cuaderno de errores',
        'Hacer un ayuno estricto para entrar más despierto',
      ],
      correctIndex: 2,
      explanation: 'El descanso consolidado y el repaso ligero preservan tu concentración, velocidad y memoria de trabajo el día de la prueba.',
    },
    {
      id: 'vet-q6-4',
      topic: 'Enfoque Una Salud (One Health)',
      lessonOrder: 2,
      text: '¿Qué resume correctamente el enfoque Una Salud (One Health) clave en Medicina Veterinaria?',
      options: [
        'Tratar solo enfermedades de perros y gatos domésticos',
        'Integrar la interdependencia entre salud animal, salud humana y salud ambiental',
        'Eliminar todo contacto entre ganadería y agricultura',
        'Reemplazar la vacunación por antibióticos preventivos diarios',
      ],
      correctIndex: 1,
      explanation: 'One Health entiende la salud de personas, animales y ecosistemas como un sistema interconectado (clave frente a zoonosis).',
    },
    {
      id: 'vet-q6-5',
      topic: 'Protocolo logístico del día del examen',
      lessonOrder: 3,
      text: '¿Qué elementos básicos debes preparar desde la noche anterior al examen de admisión?',
      options: [
        'Solo una mochila con libros pesados para repasar en el aula',
        'Únicamente el celular con el prospecto guardado',
        'Una calculadora científica y audífonos inalámbricos',
        'DNI vigente, carné/ficha de postulante impresa, útiles permitidos y horario de llegada anticipado',
      ],
      correctIndex: 3,
      explanation: 'Llevar la documentación vigente y solo útiles autorizados evitando objetos prohibidos previene contratiempos en el ingreso.',
    },
    {
      id: 'vet-q6-6',
      topic: 'Manejo de hoja óptica',
      lessonOrder: 1,
      text: '¿Cuál es la práctica más segura para trasladar tus respuestas a la hoja óptica en un examen de admisión?',
      options: [
        'Esperar al último minuto antes del timbre para marcar las 100 preguntas',
        'Trasladar respuestas por bloques de 20–25 preguntas verificando el número de ítem',
        'Marcar dos opciones en las preguntas dudosas para aumentar probabilidad',
        'Doblar la hoja óptica para ahorrar espacio en la carpeta',
      ],
      correctIndex: 1,
      explanation: 'Pasar respuestas por bloques reduce el riesgo de desfasar números y evita quedarse sin tiempo al final.',
    },
    {
      id: 'vet-q6-7',
      topic: 'Clasificación de errores post-simulacro',
      lessonOrder: 1,
      text: 'Tras un simulacro, ¿cuál de los siguientes fallos debe pasar PRIORITARIAMENTE a tu cuaderno de errores?',
      options: [
        'Un concepto olvidado o confundido que te impidió plantear la pregunta',
        'Una pregunta que sí acertaste por intuición',
        'El color del lapicero con que escribiste',
        'La marca de la silla del salón',
      ],
      correctIndex: 0,
      explanation: 'Clasificar los fallos conceptuales permite reforzar exactamente los vacíos temáticos que más puntaje te devuelven.',
    },
    {
      id: 'vet-q6-8',
      topic: 'Orden recomendado de resolución UNMSM',
      lessonOrder: 1,
      text: 'En el Área C, ¿por qué se sugiere iniciar el examen con Biología y Química antes de pasar a problemas largos?',
      options: [
        'Porque el cuadernillo no permite retroceder de página',
        'Para asegurar con la mente fresca tus cursos de mayor fortaleza y retorno rápido',
        'Porque Biología y Química no requieren lectura',
        'Para terminar el examen en 20 minutos y retirarse',
      ],
      correctIndex: 1,
      explanation: 'Asegurar tus puntos fuertes al inicio estabiliza la confianza y maximiza el rendimiento por minuto.',
    },
    {
      id: 'vet-q6-9',
      topic: 'Comparativo UNMSM vs UNFV',
      lessonOrder: 2,
      text: 'Antes de marcar al azar en una pregunta dudosa del examen UNFV o UNMSM, ¿qué debes revisar previamente en el reglamento vigente?',
      options: [
        'La política actual de puntaje en contra (penalidad por error) de ese proceso',
        'El nombre del fotógrafo del prospecto',
        'Si el edificio tiene ascensor',
        'El pronóstico de mareas',
      ],
      correctIndex: 0,
      explanation: 'Cada universidad puede variar la penalización por respuesta errada; conocer la regla evita perder puntos innecesarios.',
    },
    {
      id: 'vet-q6-10',
      topic: 'Evolución Diagnóstico vs Simulacro',
      lessonOrder: 2,
      text: 'Si en tu diagnóstico inicial obtuviste 40 % y en tu simulacro final logras 72 %, ¿qué refleja principalmente ese avance?',
      options: [
        'Que el examen inicial no sirve para nada',
        'Una mejora sostenida de +32 puntos porcentuales mediante estudio y refuerzo cíclico',
        'Que debes dejar de estudiar hasta el día del examen',
        'Un retroceso en tus áreas fuertes',
      ],
      correctIndex: 1,
      explanation: 'Medir la evolución entre diagnóstico y simulacros confirma si el ciclo de refuerzo está cerrando tus brechas reales.',
    },
    {
      id: 'vet-q6-11',
      topic: 'Tiempo de revisión final',
      lessonOrder: 2,
      text: '¿Cuántos minutos conviene reservar al final del simulacro para verificar marcas y segunda vuelta?',
      options: ['0 minutos', '1 minuto', '10 a 15 minutos', '90 minutos'],
      correctIndex: 2,
      explanation: 'Reservar 10–15 minutos finales permite comprobar el código, detectar casillas vacías y revisar preguntas marcadas.',
    },
    {
      id: 'vet-q6-12',
      topic: 'Regulación de ansiedad (respiración 4-4-4)',
      lessonOrder: 3,
      text: 'Si sientes bloqueo o ansiedad antes de abrir el cuadernillo, ¿qué técnica rápida ayuda a recuperar foco?',
      options: [
        'Respiración controlada 4–4–4 (inhala 4 s, mantén 4 s, exhala 4 s)',
        'Comparar tu ritmo con el compañero de al lado',
        'Leer diez preguntas seguidas sin terminar ninguna',
        'Tomar bebidas energizantes en exceso',
      ],
      correctIndex: 0,
      explanation: 'La respiración pausada disminuye la activación fisiológica del estrés y mejora la claridad de lectura.',
    },
    {
      id: 'vet-q6-13',
      topic: 'Anticipación de llegada al local',
      lessonOrder: 3,
      text: '¿Con cuánta anticipación mínima se recomienda llegar al local de evaluación el día del examen?',
      options: ['5 minutos antes del cierre', '45 a 60 minutos antes', 'Justo al sonar el timbre', '3 minutos después'],
      correctIndex: 1,
      explanation: 'Llegar 45–60 minutos antes evita colas imprevistas, estrés y riesgo de perder la puerta de ingreso.',
    },
    {
      id: 'vet-q6-14',
      topic: 'Objetos prohibidos en admisión',
      lessonOrder: 3,
      text: '¿Qué actitud es la más segura respecto a celulares, relojes inteligentes y mochilas el día del examen?',
      options: [
        'Llevarlos escondidos por si acaso',
        'Revisar el prospecto oficial y no llevar ningún objeto prohibido al local',
        'Preguntar en la puerta después de ingresar',
        'Prestarle el celular al vigilante dentro del aula',
      ],
      correctIndex: 1,
      explanation: 'Portar objetos restringidos puede causar anulación del examen o impedir el ingreso.',
    },
    {
      id: 'vet-q6-15',
      topic: 'Consistencia y mentalidad de ingreso',
      lessonOrder: 3,
      text: '¿Cuál es el hábito que mejor predice el éxito en un examen universitario competitivo como Medicina Veterinaria?',
      options: [
        'Estudiar 14 horas únicamente el día previo',
        'Rendirse al reprobar el primer simulacro',
        'Practicar cíclicamente con simulacros, diagnosticar errores y reforzar temas débiles con constancia',
        'Memorizar únicamente respuestas sin entender los conceptos',
      ],
      correctIndex: 2,
      explanation: 'El ciclo constante de evaluación, diagnóstico, refuerzo y descanso consolida dominio real el día de la prueba.',
    },
  ],
};

export interface AversonYouTubeVideo {
  videoId: string;
  duration: string;
  durationSeconds: number;
  videoTitle: string;
  channel: string;
}

export const AVERSON_YOUTUBE_VIDEOS: Record<string, AversonYouTubeVideo> = {
  "vet-phase-1-lesson-1": {
    videoId: "mgpYdaI5y1k",
    duration: "6:47",
    durationSeconds: 407,
    videoTitle: "EL MEJOR CONSEJO PARA INGRESAR A LA UNIVERSIDAD UNMSM UNI PUCP UNALM UNFV 99.9% EFECTIVO",
    channel: "Trinotrix",
  },
  "vet-phase-1-lesson-2": {
    videoId: "2tHAApKqumc",
    duration: "18:59",
    durationSeconds: 1139,
    videoTitle: "📚 𝑹𝑨𝒁𝑶𝑵𝑨𝑴𝑰𝑬𝑵𝑻𝑶 𝑽𝑬𝑹𝑩𝑨𝑳 🔹 𝑪𝒐𝒎𝒑𝒓𝒆𝒔𝒊ó𝒏 𝒅𝒆 𝑳𝒆𝒄𝒕𝒖𝒓𝒂: 𝑷𝒓𝒐𝒑𝒊𝒆𝒅𝒂𝒅𝒆𝒔 𝒚 𝒋𝒆𝒓𝒂𝒓𝒒𝒖í𝒂 𝒕𝒆𝒙𝒕𝒖𝒂𝒍 🔸",
    channel: "Academia Vonex",
  },
  "vet-phase-1-lesson-3": {
    videoId: "Q_AU0o_D4Ug",
    duration: "35:43",
    durationSeconds: 2143,
    videoTitle: "📚 𝑹𝑨𝒁𝑶𝑵𝑨𝑴𝑰𝑬𝑵𝑻𝑶 𝑽𝑬𝑹𝑩𝑨𝑳 🔹 𝑷𝒍𝒂𝒏 𝒅𝒆 𝒓𝒆𝒅𝒂𝒄𝒄𝒊ó𝒏 🔸",
    channel: "Academia Vonex",
  },
  "vet-phase-1-lesson-4": {
    videoId: "UyntygVLvfg",
    duration: "4:04",
    durationSeconds: 244,
    videoTitle: "VERDADES Y MENTIRAS | RAZONAMIENTO MATEMÁTICO",
    channel: "Juan Meneses - RM",
  },
  "vet-phase-2-lesson-1": {
    videoId: "3eYwW4sDlxM",
    duration: "4:57",
    durationSeconds: 297,
    videoTitle: "RAZONES Y PROPORCIONES Ejercicio 1 Super facil - Para principiantes",
    channel: "Daniel Carreón",
  },
  "vet-phase-2-lesson-2": {
    videoId: "qqrpD7-TtYA",
    duration: "15:02",
    durationSeconds: 902,
    videoTitle: "LOGARITMOS | TEORÍA COMPLETA | ÁLGEBRA CON LALO",
    channel: "Álgebra con LALO",
  },
  "vet-phase-2-lesson-3": {
    videoId: "a8HM8KRm5bc",
    duration: "35:53",
    durationSeconds: 2153,
    videoTitle: "TRIANGULOS GEOMETRÍA (EJERCICIOS RESUELTOS-TEMA 3) Parte 1 (NIVEL INTERMEDIO-AVANZADO)",
    channel: "Trinotrix",
  },
  "vet-phase-2-lesson-4": {
    videoId: "Bejsscaz4Eg",
    duration: "13:15",
    durationSeconds: 795,
    videoTitle: "Razones Trigonométricas de Ángulos Notables I",
    channel: "Mundo Math",
  },
  "vet-phase-3-lesson-1": {
    videoId: "I_LYJXrjtVI",
    duration: "12:19",
    durationSeconds: 739,
    videoTitle: "Biomoléculas Carbohidratos, Lípidos y Proteínas",
    channel: "Es Ciencia",
  },
  "vet-phase-3-lesson-2": {
    videoId: "8BvKQPoZs5M",
    duration: "41:51",
    durationSeconds: 2511,
    videoTitle: "SEMANA 7 CEPRE- UNSCH Respiración celular",
    channel: "Biolocuras",
  },
  "vet-phase-3-lesson-3": {
    videoId: "mYcznTcpKdU",
    duration: "15:49",
    durationSeconds: 949,
    videoTitle: "Leyes de Mendel",
    channel: "Es Ciencia",
  },
  "vet-phase-3-lesson-4": {
    videoId: "8t84ETH_tk8",
    duration: "9:53",
    durationSeconds: 593,
    videoTitle: "Cómo funciona DE VERDAD el sistema inmunitario",
    channel: "En Pocas Palabras – Kurzgesagt",
  },
  "vet-phase-3-lesson-5": {
    videoId: "ujcAIJYqSmI",
    duration: "25:38",
    durationSeconds: 1538,
    videoTitle: "EL REINO ANIMAL, COMO SE CLASIFICAN, VETEBRADOS, INVERTEBRADOS, PORIFEROS, ANELIDOS, CNIDARIOS, ETC.",
    channel: "ARRIBA LA CIENCIA",
  },
  "vet-phase-3-lesson-6": {
    videoId: "ETle6KejZ0M",
    duration: "4:11",
    durationSeconds: 251,
    videoTitle: "Ciclos Biogeoquímicos: explicación fácil y ejemplos",
    channel: "Ciencia Divertida",
  },
  "vet-phase-4-lesson-1": {
    videoId: "nQLUulHuam0",
    duration: "17:22",
    durationSeconds: 1042,
    videoTitle: "✅CONFIGURACIÓN ELECTRÓNICA con NÚMEROS CUÁNTICOS [𝙈𝙚𝙟𝙤𝙧 𝙀𝙭𝙥𝙡𝙞𝙘𝙖𝙘𝙞ó𝙣 😎​🫵​💯​] Química",
    channel: "Profesor Particular Puebla",
  },
  "vet-phase-4-lesson-2": {
    videoId: "xfvuQSJD2HM",
    duration: "4:04",
    durationSeconds: 244,
    videoTitle: "🧪 Tipos de Enlaces Químicos. Iónico, Covalente y Metálico",
    channel: "Lallett",
  },
  "vet-phase-4-lesson-3": {
    videoId: "CNLredb9KlY",
    duration: "5:54",
    durationSeconds: 354,
    videoTitle: "💥 Calcular Molaridad ⚗️ [Fácil y Rápido] | QUÍMICA |",
    channel: "A Cierta Ciencia",
  },
  "vet-phase-4-lesson-4": {
    videoId: "qkPVakX3Kto",
    duration: "5:41",
    durationSeconds: 341,
    videoTitle: "¿Qué es y por qué ocurre la hibridación?",
    channel: "Al fin entendí",
  },
  "vet-phase-5-lesson-1": {
    videoId: "ioDvRKsjy8o",
    duration: "33:52",
    durationSeconds: 2032,
    videoTitle: "Leyes de Newton-Diagrama de Fuerzas (Semana 5-Pre San Marcos)",
    channel: "Física PRE",
  },
  "vet-phase-5-lesson-2": {
    videoId: "Bvfn6eUhUAc",
    duration: "5:05",
    durationSeconds: 305,
    videoTitle: "Las Leyes de la Termodinámica en 5 Minutos",
    channel: "QuantumFracture",
  },
  "vet-phase-5-lesson-3": {
    videoId: "H_O1TOAVNVI",
    duration: "1:16:42",
    durationSeconds: 4602,
    videoTitle: "LENGUAJE 📚 Acentuación general 📢[CICLO FREE]",
    channel: "Academia Grupo Ciencias",
  },
  "vet-phase-5-lesson-4": {
    videoId: "r2Si8FHs_2s",
    duration: "4:54",
    durationSeconds: 294,
    videoTitle: "La Cultura Chavín en 5 minutos | Culturas Peruanas | Culturas Preincas | Historia del Perú",
    channel: "PROYECTO PANACA",
  },
  "vet-phase-5-lesson-5": {
    videoId: "TevQMMRbtZs",
    duration: "13:07",
    durationSeconds: 787,
    videoTitle: "✅ EXAMEN ADMISION REPASO PRE SAN MARCOS 2020-2: ECONOMÍA Y CÍVICA #DECO #ADMISION #SANMARCOS #UNMSM",
    channel: "REPASO SAN MARCOS",
  },
  "vet-phase-6-lesson-1": {
    videoId: "JZPBJlxudwM",
    duration: "37:57",
    durationSeconds: 2277,
    videoTitle: "Solucionario admisión San Marcos- Ciencias e Ingeniería ( 2026-II)",
    channel: "Física PRE",
  },
  "vet-phase-6-lesson-2": {
    videoId: "-CZoMtVHa8w",
    duration: "9:54",
    durationSeconds: 594,
    videoTitle: "EXAMEN DE ADMISIÓN UNFV 2021 - II 🧐  |  SERIES ESPECIALES 🔥",
    channel: "INFINITY MATH",
  },
  "vet-phase-6-lesson-3": {
    videoId: "Y0MKNAAAv9M",
    duration: "4:03",
    durationSeconds: 243,
    videoTitle: "Cómo REDUCIR la ANSIEDAD y el ESTRÉS antes de un examen",
    channel: "educalive",
  },
};
