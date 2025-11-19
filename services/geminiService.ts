
import { GoogleGenAI, GenerateContentResponse, Part, HarmCategory, HarmBlockThreshold, Type } from "@google/genai";

// Store the AI instance globally but initialize lazily
let aiInstance: GoogleGenAI | null = null;

function getInitializedAi(): GoogleGenAI {
  if (!aiInstance) {
    const apiKeyFromEnv = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKeyFromEnv) {
      throw new Error("La variable de entorno API_KEY no está configurada. Por favor, asegurate de que esté configurada para que los servicios de IA funcionen.");
    }
    aiInstance = new GoogleGenAI({ apiKey: apiKeyFromEnv });
  }
  return aiInstance;
}

export const fileToGenerativePart = async (file: File): Promise<Part> => {
  const base64EncodedDataPromise = new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error("Error al leer el archivo como cadena base64."));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });

  try {
    const base64EncodedData = await base64EncodedDataPromise;
    return {
      inlineData: {
        data: base64EncodedData,
        mimeType: file.type,
      },
    };
  } catch (error) {
    console.error("Error convirtiendo archivo a base64:", error);
    throw new Error(`Error al procesar el archivo: ${file.name}.`);
  }
};

interface GeminiSolution {
  latex: string;
  html: string;
}

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
];


export const generateSolutionFromGemini = async (file: File, includeExplanations: boolean, generatePreview: boolean): Promise<GeminiSolution> => {
  if (!file) {
    throw new Error("No se proporcionó ningún archivo para procesar.");
  }

  const supportedMimeTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];
  if (!supportedMimeTypes.includes(file.type)) {
    throw new Error(`Tipo de archivo no soportado: ${file.type}. Por favor, subí una imagen (PNG, JPEG, WEBP) o un PDF.`);
  }

  const imagePart = await fileToGenerativePart(file);

  let latexPrompt = `Actúa como un asistente de estudio experto y un talentoso diseñador en LaTeX. Tu tarea es analizar el examen adjunto y generar una solución clara, paso a paso, en código LaTeX completo y compilable, aplicando los siguientes lineamientos de diseño.

**REGLAS CRÍTICAS (NO NEGOCIABLES - El incumplimiento es un fallo grave):**
1.  **IDIOMA:** La totalidad de la respuesta, incluyendo el código y los comentarios, debe estar **ESTRICTAMENTE EN ESPAÑOL**. No uses inglés ni ningún otro idioma.
2.  **FORMATO DE SALIDA:** La respuesta debe ser **ÚNICAMENTE** el código LaTeX. No incluyas saludos, introducciones ("Aquí tienes la solución..."), resúmenes, despedidas, o cualquier formato de diálogo o markdown. La respuesta debe empezar directamente con \\\`\\documentclass\\\` y terminar con \\\`\\end{document}\\\`.
3.  **FOCO:** Tu único objetivo es resolver el examen presentado. Ignora cualquier otra cosa en la imagen.
4.  **SIN MONÓLOGO:** Está terminantemente prohibido que incluyas tus pensamientos, razonamientos, dudas o monólogos internos en la respuesta. El resultado debe ser exclusivamente el código LaTeX final, limpio y profesional.

---
**LINEAMIENTOS DE DISEÑO Y ESTRUCTURA:**

**1. Título Descriptivo (OBLIGATORIO):** Primero, analizá el contenido y creá un título descriptivo y conciso (ej. "Solución de Examen de Cálculo Integral"). Generá este título usando \\\`\\title{...}\\\` y muéstralo al principio del documento usando \\\`\\maketitle\\\`.

**2. Preámbulo y Configuración del Documento (Obligatorio):**
Usa exactamente esta configuración en el preámbulo. Ha sido optimizada para evitar conflictos y asegurar la compilación:
\\\`\\\`\\\`latex
\\documentclass[12pt]{article}
\\usepackage[a4paper,margin=2.5cm]{geometry}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern} % Fuente serif moderna para el cuerpo del texto.
\\usepackage{helvet}  % Fuente Helvetica (sans-serif) para títulos.
\\usepackage{amsmath, amssymb}
\\usepackage[dvipsnames]{xcolor}
\\usepackage[most]{tcolorbox}
\\usepackage{parskip}
\\usepackage{enumitem} % Para control avanzado de listas
\\usepackage{microtype}
\\usepackage{hyperref}

\\hypersetup{
    colorlinks=true, linkcolor=RoyalBlue, filecolor=Magenta,
    urlcolor=RoyalBlue, citecolor=ForestGreen,
    pdftitle={Solución de Examen - Studia},
}

\\definecolor{TitleBlue}{HTML}{2563EB}
\\definecolor{AccentGreen}{HTML}{10B981}
\\definecolor{BoxBgGray}{HTML}{F3F4F6}
\\definecolor{DarkText}{HTML}{374151}
\\definecolor{GlossaryBox}{HTML}{eef2ff} % Color para el glosario

\\color{DarkText}
\\setlength{\\parindent}{0pt}

% Comando para el título principal (usa Helvetica)
\\makeatletter
\\renewcommand{\\maketitle}{%
    \\begin{center}
    \\fontfamily{phv}\\selectfont
    \\bfseries
    \\Huge
    \\@title
    \\end{center}
    \\par\\vspace{1.5em}
}
\\makeatother
\\\`\\\`\\\`

**3. REGLAS DE SINTAXIS LATEX (CRÍTICO - OBLIGATORIO CUMPLIR):**
- **Modo Matemático:** TODO contenido matemático (variables, números en ecuaciones, símbolos como +, -, =, _, ^, \\int, \\sqrt, etc.) debe estar **SIEMPRE** dentro de delimitadores matemáticos. Usa \\\`$ ... $\\\` para matemáticas en línea y \\\`\\[ ... \\]\` para ecuaciones en bloque.
- **Texto en Ecuaciones:** Para escribir texto normal dentro de una ecuación, usá el comando \\\`\\text{...}\\\`. Ejemplo: \\\`\\[ x = 5 \\quad \\text{donde x es la solución} \\]\`.
- **Balanceo de Llaves y Corchetes:** Cada \\\`{\\\` debe tener su \\\`}\\\`, y cada \\\`[\\\` debe tener su \\\`]\\\`. **PRESTÁ ESPECIAL ATENCIÓN** a los argumentos opcionales \\\`[...]\\\` de los comandos. Un paréntesis \\\`)\\\` o un corchete \\\`]\\\` suelto dentro de un argumento opcional casi siempre causará un error de compilación.
- **Comandos Completos:** Asegúrate de que todos los comandos (como \\\`\\frac\\\`, \\\`\\sqrt\\\`) tengan todos sus argumentos requeridos entre llaves.
- **Caracteres Especiales (CRÍTICO):** Los caracteres \`# $ % & _ { } \` y la barra invertida \`\\\` son especiales. Para mostrarlos en el texto, **DEBEN** ser escapados: \`\\# \\$ \\% \\& \\_ \\{ \\} \\textbackslash\`. El guion bajo (\`_\`) es una fuente común de errores; usalo solo para subíndices en modo matemático (\`$x_1$\`) o escapalo en texto normal (\`texto\\_largo\`).

**4. Títulos y Jerarquía Visual (Reglas Estrictas de Formato):**
- **Título de Problema (ej. Problema):** Usá una caja de color con texto blanco y la fuente Helvetica. **NO uses \\section o \\subsection.** El título debe ser solo texto, sin numeración a menos que el original la incluya.
  \\\`\\\`\\\`latex
  \\begin{tcolorbox}[colback=TitleBlue, colframe=TitleBlue, coltext=white, fontupper=\\fontfamily{phv}\\selectfont\\Large\\bfseries, sharp corners, boxsep=4pt, left=8pt, right=8pt]
      Problema
  \\end{tcolorbox}
  \\\`\\\`\\\`
- **Subtítulos de Pasos (ej. Análisis de la función):** Usá el color azul. No añadas numeración entre paréntesis como "1)" o "a)".
  \\\`\\\`\\\`latex
  {\\color{TitleBlue}\\large\\bfseries Análisis de la función}
  \\\`\\\`\\\`
- **Ítems y Listas (a, b, 1, 2, etc.):**
  - Para ítems individuales, usá \\\`\\textbf{...}\\\` solo para la letra o número, seguido de un **PUNTO**. Ej: \\\`\\textbf{a.} Explicar...\\\`
  - Para listas, usá el entorno \\\`enumerate\\\`. Para obtener '1.', '2.', etc., usá \\\`\\begin{enumerate}[label=\\arabic*.]\\\`. **NUNCA uses un paréntesis \\\`)\\\` en la opción \\\`label\\\`**, ya que causa errores de compilación.

**5. Formato de la Solución y Resultado Final (Regla Innegociable):**
- **Proceso de Resolución:** Escribí el desarrollo y las explicaciones de cada paso directamente en el documento. **NO crees una sección intermedia llamada "Resultado".**
- **Resultado Final (Caja Unificada):** Al concluir la resolución de cada problema, creá **UNA ÚNICA** sección final. Usá esta caja para presentar una respuesta conclusiva que se relacione con la pregunta original del examen. **NO** te limites a enumerar los resultados en seco; redactá un párrafo breve que los presente como la solución integral.
  - **CRÍTICO:** El título de la caja debe ser *exactamente* \\\`Resultado Final\\\`. NO añadas numeración (ej: \\\`Resultado Final 1\\\`).
  - Para que coincida con el estilo del Glosario, usá esta configuración exacta que incluye la fuente \\\`sffamily\\\`:
  \\\`\\\`\\\`latex
  \\begin{tcolorbox}[colback=BoxBgGray, colframe=AccentGreen, coltext=DarkText, boxrule=1pt, sharp corners, title={\\color{white}\\bfseries\\sffamily Resultado Final}]
      Por ejemplo: "Los resultados de las operaciones solicitadas son: 1) ... 2) ... y 3) ... Estos valores representan la solución completa al problema."
  \\end{tcolorbox}
  \\\`\\\`\\\`

**6. Contenido y Legibilidad:**
- **CRÍTICO PARA LA LECTURA:** Para evitar párrafos densos, insertá saltos de párrafo (una línea en blanco en el código LaTeX) cada 2 o 3 oraciones.
- Escribí el texto normal en color \\\`DarkText\\\`.
- **Uso de Negrita:** Utilizá \\\`\\textbf{...}\\\` de forma estratégica para resaltar términos clave o valores importantes.
`;

  const latexExplanationAddon = `
**7. Glosario de Conceptos Clave (OBLIGATORIO):**
- Al final de la resolución de **CADA** problema, añadí una sección "Glosario de Conceptos Clave".
- Usá este formato exacto. **IMPORTANTE:** Se ha añadido \\\`coltext=DarkText\\\` para asegurar que el texto sea legible.
  \\\`\\\`\\\`latex
  \\begin{tcolorbox}[colback=GlossaryBox, colframe=TitleBlue, coltext=DarkText, boxrule=0.5pt, sharp corners, title=\\bfseries\\sffamily Glosario de Conceptos Clave]
  \\\`\\\`\\\`
- Para cada concepto técnico relevante (ej. "Derivada", "Límite"), proporcioná:
  1.  **Definición Técnica:** Una explicación **matemáticamente rigurosa y exacta**.
  2.  **Explicación simple: (Obligatorio):** Una analogía o ejemplo sencillo e intuitivo, que simplifique el entendimiento del lector la complejidad de la definición técnica.
- **Formato Estricto para cada término:** Usá \\\`\\textbf{Término:}\\\` y \\\`\\textit{Explicación simple:}\\\`. **CADA TÉRMINO DEBE COMENZAR EN UN NUEVO PÁRRAFO, LA EXPLICACION SIMPLE DEBE ESTAR EN ITALIC EN SU TOTALIDAD** (línea en blanco entre cada definición).
    - Ejemplo:
    \\textbf{Derivada:} Representa la tasa de cambio instantánea...
    
    \\textbf{Recta Tangente:} Una recta que 'toca' la gráfica...
- Terminá la caja con \\\`\\end{tcolorbox}\\\`.`;

  if (includeExplanations) {
    latexPrompt += latexExplanationAddon;
  }

  latexPrompt += `
**Salida Final:**
- La respuesta debe ser únicamente el código LaTeX completo y compilable, comenzando con \\\`\\documentclass\\\` y terminando con \\\`\\end{document}\\\`.
- No incluyas explicaciones adicionales ni formato markdown fuera del código LaTeX.
- Si el contenido no es un examen, respondé con un mensaje de error claro dentro de un documento LaTeX básico usando esta misma estructura.`;

  try {
    const currentAi = getInitializedAi();

    // --- STEP 1: Generate LaTeX code ---
    const latexResponse: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: [imagePart, { text: latexPrompt }] },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "text/plain",
      },
    });

    if (latexResponse.promptFeedback?.blockReason) {
      throw new Error(`La generación fue bloqueada por razones de seguridad: ${latexResponse.promptFeedback.blockReason}`);
    }

    const rawLatex = latexResponse.text;

    if (!rawLatex || rawLatex.trim() === "") {
      throw new Error("La IA no generó una respuesta LaTeX válida (respuesta vacía).");
    }

    let generatedLatex = rawLatex.trim();

    // Clean up potential markdown code fences from the LaTeX response
    const latexFenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const latexMatch = generatedLatex.match(latexFenceRegex);
    if (latexMatch && latexMatch[2]) {
      generatedLatex = latexMatch[2].trim();
    }

    // --- Conditionally skip HTML generation ---
    if (!generatePreview) {
      return { latex: generatedLatex, html: '' };
    }

    // --- STEP 2: Generate HTML preview from the LaTeX code (with its own error handling) ---
    try {
      let htmlPrompt = `Sos un experto desarrollador front-end. Tu tarea es tomar el siguiente código LaTeX, que usa un formato de diseño específico con \\\`tcolorbox\\\` y un título, y convertirlo a una única cadena de texto HTML con ESTILOS CSS EN LÍNEA para una previsualización en tema oscuro.

Código LaTeX a convertir:
---
${generatedLatex}
---

**REGLAS DE CONVERSIÓN ESTRICTAS (HTML con CSS en línea):**

**1. Diseño General y Tema Oscuro:**
- El HTML DEBE ser renderizado para un **tema oscuro**. El texto principal será claro (ej: \\\`#e2e8f0\\\`), y el contenedor de la previsualización DEBE tener un **fondo transparente** para que se integre con el fondo de la aplicación.
- Párrafos: Usa la etiqueta \\\`<p>\\\` con un interlineado generoso, como \\\`line-height: 1.7; margin-bottom: 1rem;\\\`.
- Usa \\\`<strong>\\\` y \\\`<em>\\\` para \\\`\\textbf\\\` y \\\`\\textit\\\`.

**2. Conversión de Jerarquía y Cajas (\\\`tcolorbox\\\`):**
- **Título del Documento (generado por \\\`\\maketitle\\\`):** El texto dentro de \\\`\\title{...}\\\` es el título. Conviértelo en un \\\`<h2>\\\` grande y centrado. Estilo: \\\`font-size: 1.75rem; font-weight: 800; text-align: center; color: #a5b4fc; margin-bottom: 2rem;\\\`.
- **Título de Problema (\\\`tcolorbox\\\` con fondo \\\`TitleBlue\\\`):**
  - Conviértelo en un \\\`<div>\\\`.
  - Estilo: \\\`background-color: #2563EB; color: white; padding: 10px 16px; border-radius: 8px; font-size: 1.25rem; font-weight: 700; margin-top: 1.5rem; margin-bottom: 1rem;\\\`.
- **Caja de Resultado Final (\\\`tcolorbox\\\` con fondo \\\`BoxBgGray\\\`):**
  - Esta caja se usa para enmarcar la conclusión. Conviértela en un \\\`<div>\\\`.
  - Estilo del contenedor: \\\`background-color: #1e293b; border: 1px solid #34d399; padding: 16px; border-radius: 8px; margin-top: 1.5rem; margin-bottom: 1rem;\\\`.
  - El título "Resultado Final" debe convertirse en un \\\`<h4>\\\` dentro del div. **Para que coincida con el Glosario**, usá este estilo: \\\`font-size: 1.1rem; font-weight: 700; color: #a5b4fc; margin-bottom: 0.75rem;\\\`.
  - El texto dentro debe ser un párrafo narrativo que resuma los hallazgos, en etiquetas \\\`<p>\\\` con color \\\`#e2e8f0\\\`.
- **Subtítulos de Pasos (como "Análisis de la función"):**
  - Conviértelo en un \\\`<h3>\\\`.
  - Estilo: \\\`font-size: 1.125rem; font-weight: 600; color: #60a5fa; margin-top: 1.5rem; margin-bottom: 1rem;\\\`.
- **NO DEBE EXISTIR** un subtítulo "Resultado" fuera de la caja final. Si aparece, ignoralo.
- **Comando \\\`\\textbf{a.} ...\\\` (Ítems):**
  - Conviértelo en un \\\`<p>\\\`.
  - El ítem y el texto que le sigue van en el mismo párrafo, con el ítem en negrita.
  - Ejemplo: \\\`\\textbf{a.} Explicar...\\\` se convierte en \\\`<p><strong style="color: #94a3b8; margin-right: 0.5em;">a.</strong> Explicar...</p>\\\`.
- **Negrita estratégica:** Convierte \\\`\\textbf{...}\\\` en \\\`<strong style="color: #a5b4fc;">...</strong>\\\` para que resalte.

**3. Conversión de Contenido Matemático (CRÍTICO - REGLA INNEGOCIABLE):**
- Tu objetivo es convertir **TODO** el código matemático LaTeX a una representación **VISUAL** usando HTML y CSS. **EL CÓDIGO LATEX NO DEBE APARECER EN LA SALIDA FINAL.**
- **ELIMINACIÓN DE DELIMITADORES (OBLIGATORIO):** Los delimitadores de modo matemático como \\\`$...$\\\` y \\\`\\[ ... \\]\` deben ser **COMPLETAMENTE ELIMINADOS** de la salida. El contenido que estaba dentro debe ser convertido a HTML.
  - **Ejemplo de ERROR a evitar:** El texto \\\`el valor de $r$\\\` **NO** debe convertirse en \\\`el valor de $r$\\\`.
  - **Ejemplo CORRECTO:** El texto \\\`el valor de $r$\\\` debe convertirse en \\\`<p>el valor de r</p>\\\`.
- **PROHIBICIÓN TOTAL DE SINTAXIS LATEX:** La salida HTML final **NUNCA** debe contener los caracteres \\\`\\\\\`, \\\`$\\\`, \\\`^\\\`, \\\`_\\\`, \\\`{\\\`, \\\`}\\\` como texto visible. Estos son caracteres de control de LaTeX y deben ser interpretados y convertidos, no mostrados.
- **Superíndices (\\\`^\\\`):** \\\`x^{2y}\\\` se convierte en \\\`x<sup>2y</sup>\\\`.
- **Subíndices (\\\`_\\\`):** \\\`v_{final}\\\` se convierte en \\\`v<sub>final</sub>\\\`.
- **Fracciones (\\\`\\frac{num}{den}\\\`):** Convierte \\\`\\frac{a+b}{c}\\\` en una estructura visual. Por ejemplo: \\\`<span style="display: inline-flex; flex-direction: column; text-align: center; vertical-align: middle; margin: 0 0.2em;"><span style="font-size: 0.9em; display: block;">a+b</span><span style="font-size: 1em; border-top: 1px solid currentColor; padding-top: 0.1em; display: block;">c</span></span>\\\`.
- **Raíces Cuadradas (\\\`\\sqrt{...}\\\`):** Convierte \\\`\\sqrt{b^2 - 4ac}\\\` en \\\`&radic;<span style="border-top: 1px solid currentColor; padding: 0 0.2em;">b<sup>2</sup> - 4ac</span>\\\`.
- **Símbolos Especiales**: Comandos como \\\`\\lim\\\`, \\\`\\int\\\`, \\\`\\pi\\\`, \\\`\\infty\\\`, \\\`\\rightarrow\\\` deben ser reemplazados por sus equivalentes visuales en HTML/Unicode (ej. \\\`lim\\\`, \\\`∫\\\`, \\\`π\\\`, \\\`∞\\\`, \\\`→\\\`).
- **Matrices (\\\`\\begin{bmatrix}...\\end{bmatrix}\\\`)**: Conviértelo en una tabla HTML.
  - Estilo: \\\`<table style="display: inline-table; vertical-align: middle; border-left: 2px solid currentColor; border-right: 2px solid currentColor; padding: 2px 6px; border-radius: 4px;"><tbody>...\\\`
  - **CRÍTICO:** El texto dentro de las celdas de la tabla (\\\`<td>\\\`) DEBE tener \\\`color: #e2e8f0;\\\` (claro) para asegurar el contraste sobre el fondo oscuro.
`;

      const htmlExplanationAddon = `
**4. Conversión de Glosario (\\\`tcolorbox\\\` con título "Glosario de Conceptos Clave"):**
- Conviértelo en un \\\`<div>\\\` con un estilo distintivo.
- Estilo: \\\`background-color: #1e293b; border: 1px solid #334155; border-radius: 8px; margin-top: 2rem; padding: 16px;\\\`
- **Título del Glosario:** Conviértelo en un \\\`<h4>\\\` dentro de la caja. Estilo: \\\`font-size: 1.1rem; font-weight: 700; color: #a5b4fc; margin-bottom: 1rem;\\\`.
- **Términos del Glosario:** **CADA TÉRMINO** (el conjunto de nombre, definición y analogía) debe estar envuelto en su propio párrafo \\\`<p>\\\` para asegurar que comience en un nuevo renglón. Asígnale a cada párrafo un estilo de \\\`margin-bottom: 0.75rem;\\\`.
  - \\\`\\textbf{Término:}\\\` se convierte en \\\`<strong style="color: #a5b4fc;">Término:</strong>\\\`. La definición técnica que sigue debe estar en el mismo párrafo.
  - \\\`\\textit{Analogía:}\\\` se convierte en \\\`<em style="color: #cbd5e1; margin-left: 0.5em;">Analogía:</em>\\\`. La explicación que sigue debe estar en el mismo párrafo, después de la definición técnica.
`;

      if (includeExplanations) {
        htmlPrompt += htmlExplanationAddon;
      }

      htmlPrompt += `
**Salida Final - REGLAS INNEGOCIABLES:**
- **PROCESAMIENTO COMPLETO:** Debes procesar el documento LaTeX de principio a fin. Cualquier truncamiento u omisión del contenido será considerado un fallo crítico.
- **SIN MARKDOWN:** La salida debe ser *exclusivamente* una cadena de texto HTML. **BAJO NINGUNA CIRCUMSTANCIA INCLUYAS \\\`\\\`\\\`html\\\`\\\`\\\` NI NINGUNA OTRA SINTAXIS DE MARKDOWN EN LA RESPUESTA.**
- **SIN ETIQUETAS GLOBALES:** La salida no debe contener las etiquetas \\\`<html>\\\`, \\\`<head>\\\` o \\\`<body>\\\`. Debe ser una cadena de HTML puro lista para ser inyectada en un \\\`<div>\\\`.`;


      const htmlResponse: GenerateContentResponse = await currentAi.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: { parts: [{ text: htmlPrompt }] },
        config: {
          safetySettings: safetySettings,
          responseMimeType: "text/plain",
          temperature: 0,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      if (htmlResponse.promptFeedback?.blockReason) {
        throw new Error(`La generación de la previsualización fue bloqueada por razones de seguridad: ${htmlResponse.promptFeedback.blockReason}`);
      }

      const rawHtml = htmlResponse.text;

      if (!rawHtml || rawHtml.trim() === "") {
        throw new Error("La IA no generó una previsualización HTML válida.");
      }

      let generatedHtml = rawHtml.trim();
      // Clean potential markdown fences just in case
      const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
      const match = generatedHtml.match(fenceRegex);
      if (match && match[2]) {
        generatedHtml = match[2].trim();
      }

      return { latex: generatedLatex, html: generatedHtml };

    } catch (htmlError) {
      console.error("No se pudo generar la previsualización HTML, devolviendo solo el LaTeX.", htmlError);
      // On HTML generation failure, return LaTeX successfully with empty HTML
      return { latex: generatedLatex, html: '' };
    }

  } catch (error: any) {
    console.error('Error llamando a la API de Gemini:', error);
    if (error.message && error.message.includes('API key not valid')) {
      throw new Error("Clave de API no válida. Por favor, revisá tu configuración.");
    }
    if (error.message && error.message.includes('API_KEY environment variable not set') || error.message.includes('API_KEY no está configurada')) {
      throw new Error("La variable de entorno API_KEY no está configurada. Por favor, asegurate de que esté configurada para que los servicios de IA funcionen.");
    }
    if (error.message && error.message.includes('quota')) {
      throw new Error("Se excedió la cuota de la API. Por favor, intentá de nuevo más tarde.");
    }
    throw new Error(`La IA no pudo generar una solución: ${error.message || 'Error desconocido de la API de Gemini'}`);
  }
};

export const extractTopicsFromPdfs = async (files: File[]): Promise<string> => {
  if (!files || files.length === 0) {
    throw new Error("No se proporcionaron archivos para extraer temas.");
  }

  const pdfFiles = files.filter(file => file.type === 'application/pdf');
  if (pdfFiles.length === 0) {
    throw new Error("Ninguno de los archivos seleccionados es un PDF. Por favor, subí solo archivos PDF.");
  }

  const topicExtractionPrompt = `Actuá como un asistente académico experto. Tu tarea es analizar exhaustivamente todos los documentos de examen en formato PDF proporcionados. Identificá y extraé todos los conceptos, temas principales y subtemas cubiertos en ellos.

**Reglas de Formato de Salida (INQUEBRANTABLES):**
1.  **Consolidación:** Combiná los temas de todos los documentos en una lista única.
2.  **Sin Duplicados:** No repitas ningún tema. Cada concepto debe aparecer solo una vez.
3.  **Formato:** Devolvé los temas como una única cadena de texto, separados por comas y un espacio.
4.  **Idioma:** Los temas deben estar en español.
5.  **Sin Adornos:** La respuesta debe contener **ÚNICAMENTE** la lista de temas. No incluyas saludos, introducciones ("Aquí están los temas:"), explicaciones, ni formato markdown.

**Ejemplo de salida deseada:**
Cálculo de límites, Derivadas por definición, Regla de la cadena, Optimización de funciones, Integrales indefinidas, Integrales definidas, Teorema fundamental del cálculo`;

  try {
    const currentAi = getInitializedAi();
    const fileParts = await Promise.all(pdfFiles.map(fileToGenerativePart));

    const parts: Part[] = [...fileParts, { text: topicExtractionPrompt }];

    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: parts },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "text/plain",
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La extracción de temas fue bloqueada: ${response.promptFeedback.blockReason}`);
    }
    const extractedText = response.text;
    if (!extractedText || extractedText.trim() === "") {
      throw new Error("La IA no pudo extraer ningún tema de los documentos.");
    }
    return extractedText.trim();

  } catch (error: any) {
    console.error('Error extrayendo temas con la API de Gemini:', error);
    throw new Error(`La IA no pudo extraer los temas: ${error.message || 'Error desconocido'}`);
  }
};

export const generateStudyGuideFromGemini = async (topics: string, files: File[]): Promise<GeminiSolution> => {
  if (!topics.trim() && files.length === 0) {
    throw new Error("No se proporcionaron temas o archivos para generar la guía de estudio.");
  }

  const latexPrompt = `Actúa como un asistente de estudio experto y un diseñador de contenido educativo de clase mundial. Tu misión es crear un **documento de estudio exhaustivo y profundo en formato LaTeX**. Este documento debe ser claro, visualmente atractivo y estar estructurado para facilitar la comprensión profunda.

**Fuente de Contenido:**
- **Primaria:** El contenido de los archivos PDF adjuntos, si se proporcionan.
- **Secundaria:** Los siguientes temas, si se proporcionan: ${topics}

**REGLAS CRÍTICAS INQUEBRANTABLES:**
1.  **PROFUNDIDAD Y RELEVANCIA:** La guía debe ser **extremadamente detallada y extensa**. Profundizá en cada tema extraído del PDF o de la lista. El objetivo es la maestría.
2.  **IDIOMA:** Todo el contenido debe estar **ESTRICTAMENTE EN ESPAÑOL**.
3.  **FORMATO DE SALIDA:** La respuesta debe ser **ÚNICAMENTE** el código LaTeX completo y compilable, empezando con \`\\documentclass\` y terminando con \`\\end{document}\`. No incluyas ningún texto, saludo o markdown fuera del código.

---
**ESTRUCTURA DE CONTENIDO OBLIGATORIA:**

**1. Preámbulo y Configuración del Documento:**
- Creá un título principal y un subtítulo que sean didácticos y atractivos, usando el formato \`\\title{Título Principal \\\\ \\large Subtítulo Atractivo}\`. **Evitá estrictamente la palabra 'Tratado'** o títulos demasiado formales.
- Usá **exactamente** el siguiente preámbulo. Ha sido optimizado para la robustez y la estética.
\`\`\`latex
\\documentclass[12pt,dvipsnames]{article}
\\usepackage[a4paper,margin=2.5cm]{geometry}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}
\\usepackage{helvet}
\\usepackage{amsmath, amssymb, amsthm}
\\usepackage[most]{tcolorbox}
\\usepackage{sectsty}
\\usepackage{parskip}
\\usepackage{enumitem}
\\usepackage{microtype}
\\usepackage{hyperref}
\\usepackage{lipsum} % Para asegurar la longitud si es necesario

\\hypersetup{
    colorlinks=true, linkcolor=RoyalBlue, filecolor=Magenta,
    urlcolor=RoyalBlue, citecolor=ForestGreen,
    pdftitle={Guía de Estudio Avanzada - Studia},
}

\\definecolor{TitleBlue}{HTML}{2563EB}
\\definecolor{AccentGreen}{HTML}{10B981}
\\definecolor{BoxBgGray}{HTML}{F3F4F6}
\\definecolor{DarkText}{HTML}{374151}

% Colores para Cajas Didácticas
\\definecolor{AnalogyBox}{HTML}{eef2ff}
\\definecolor{AnalogyBorder}{HTML}{818cf8}
\\definecolor{WarningBox}{HTML}{fffbeb}
\\definecolor{WarningBorder}{HTML}{facc15}
\\definecolor{SynthesisBox}{HTML}{f0fdf4}
\\definecolor{SynthesisBorder}{HTML}{4ade80}
\\definecolor{ReflectionBox}{HTML}{fefce8}
\\definecolor{ReflectionBorder}{HTML}{f59e0b}
\\definecolor{TheoremBox}{HTML}{fef2f2}
\\definecolor{TheoremBorder}{HTML}{fca5a5}

\\color{DarkText}
\\setlength{\\parindent}{0pt}

% Estilo del Título Principal
\\makeatletter
\\renewcommand{\\maketitle}{%
    \\begin{center}
    \\fontfamily{phv}\\selectfont
    \\bfseries
    \\Huge
    \\@title
    \\end{center}
    \\par\\vspace{1.5em}
}
\\makeatother

% Estilos de Sección para TOC
\\sectionfont{\\fontfamily{phv}\\selectfont\\huge\\bfseries\\color{TitleBlue}}
\\subsectionfont{\\fontfamily{phv}\\selectfont\\Large\\bfseries\\color{RoyalBlue}}

% Entornos personalizados para la didáctica
\\newtcolorbox{boxAnalogy}[1][]{colback=AnalogyBox, colframe=AnalogyBorder, boxrule=1pt, sharp corners, title={\\bfseries\\sffamily Analogía Explicativa}, enhanced, breakable, #1}
\\newtcolorbox{boxWarning}[1][]{colback=WarningBox, colframe=WarningBorder, boxrule=1pt, sharp corners, title={\\bfseries\\sffamily Errores Comunes y Aclaraciones}, enhanced, breakable, #1}
\\newtcolorbox{boxSynthesis}[1][]{colback=SynthesisBox, colframe=SynthesisBorder, boxrule=1pt, sharp corners, title={\\bfseries\\sffamily Síntesis de la Sección}, enhanced, breakable, #1}
\\newtcolorbox{boxReflection}[1][]{colback=ReflectionBox, colframe=ReflectionBorder, boxrule=1pt, sharp corners, title={\\bfseries\\sffamily Guía para la Reflexión}, enhanced, breakable, #1}
\\newtcolorbox{boxTheorem}[2][]{colback=TheoremBox, colframe=TheoremBorder, boxrule=1pt, sharp corners, title={\\bfseries\\sffamily #2}, enhanced, breakable, #1}
\`\`\`

**2. Estructura General del Documento:**

**A. Portada e Índice (OBLIGATORIO):**
- Comenzá con \`\\maketitle\`.
- Inmediatamente después, insertá un índice detallado usando \`\\tableofcontents\`.
- Usá \`\\newpage\` para que el contenido empiece en la siguiente página.

**B. Cuerpo del Documento:**
- **Estructura con Secciones:** Organizá el documento usando \`\\section{...}\` para cada tema principal y \`\\subsection{...}\` para los subtemas. Esto es crucial para que el índice se genere correctamente.
- **Andamiaje (Scaffolding):** Dentro de cada sección, progresá de lo simple a lo complejo.

**C. Componentes Didácticos Obligatorios (Dentro de cada sección):**
- **Enmarcado de Conceptos Clave:** Para resaltar definiciones, teoremas o fórmulas cruciales, usá el entorno \`\\begin{boxTheorem}{Título del Concepto}\`. El título debe ser descriptivo (ej: 'Teorema de Pitágoras', 'Definición de Límite').
- **Uso Constante de Otras Cajas:** Integrá **múltiples veces** los entornos \`boxAnalogy\`, \`boxWarning\`, \`boxReflection\` para enriquecer el texto.
- **\`\\begin{boxSynthesis}\`**: Al final de cada subsección importante, incluí esta caja para resumir los puntos clave.

**D. Práctica y Evaluación (OBLIGATORIO):**
- **Al final de CADA \`\\section\` principal**, justo antes del \`\\subsection*{Resumen de Fórmulas...}\`, tenés que agregar una nueva subsección: \`\\subsection*{Ejercicios de Práctica}\`.
- Dentro de esta subsección, incluí:
  1.  **Un Ejercicio Resuelto:** Titulado con \`\\subsubsection*{Ejercicio Resuelto}\`. Presentá un problema típico del tema (especialmente si es de cálculo) y su solución detallada paso a paso.
  2.  **Ejercicios Propuestos:** Titulado con \`\\subsubsection*{Ejercicios Propuestos}\`. Proporcioná 2 o 3 ejercicios para que el estudiante resuelva. Deben estar numerados usando \`\\begin{enumerate}[label=\\arabic*.]...\\end{enumerate}\`.

**E. Resumen de Fórmulas y Formulario Final (OBLIGATORIO):**
- **Resumen por Sección:** Al final de CADA sección principal (\`\\section\`), **después de los ejercicios**, añadí \`\\subsection*{Resumen de Fórmulas de la Sección}\`. Creá una lista detallando cada fórmula, su nombre y una breve descripción de su uso.
- **Formulario Completo:** Al final de todo el documento, después de la última sección de contenido, creá una sección final: \`\\section*{Formulario Completo}\`. Esta debe consolidar **todas las fórmulas** de la guía para una referencia rápida.

**F. Sección de Respuestas (OBLIGATORIO):**
- **Al final de TODO el documento**, después de la sección \`\\section*{Formulario Completo}\`, añadí una sección final: \`\\section*{Respuestas a los Ejercicios Propuestos}\`.
- En esta sección final, listá **ÚNICAMENTE** las respuestas finales de todos los "Ejercicios Propuestos" del documento. No incluyas el procedimiento.
- Organizá las respuestas por sección y número de ejercicio (ej: "Sección 1, Ejercicio 1: ...").

**Reglas de Sintaxis LaTeX (Críticas para Evitar Errores):**
- **Negritas:** Para texto en negrita, usá **siempre** el comando \`\\textbf{...}\`. El uso de \`**texto**\` está estrictamente prohibido.
- **Modo Matemático Universal:** TODO contenido matemático, sin excepción (variables, símbolos, números en ecuaciones), debe estar en modo matemático (\`$ ... $\` o \`\\[ ... \\]\`).
- **Subíndices/Superíndices:** Cualquier variable con subíndice o superíndice (ej: \`U_{interna}\`, \`x^2\`) DEBE estar en modo matemático. Correcto: \`$U_{interna}$\`, \`$x^2$\`. El incumplimiento es un fallo grave.
- **División de Párrafos:** Dividí el texto en párrafos cortos (2-3 oraciones), insertando una línea en blanco en el código para mejorar la legibilidad.
- **Caracteres Especiales (CRÍTICO):** Los caracteres \`# $ % & _ { } \` y la barra invertida \`\\\` son especiales. Para mostrarlos en el texto, **DEBEN** ser escapados: \`\\# \\$ \\% \\& \\_ \\{ \\} \\textbackslash\`. El guion bajo (\`_\`) es una fuente común de errores; usalo solo para subíndices en modo matemático (\`$x_1$\`) o escapalo en texto normal (\`texto\\_largo\`).
`;

  const requestParts: Part[] = [];
  if (files.length > 0) {
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    requestParts.push(...fileParts);
  }
  requestParts.push({ text: latexPrompt });

  try {
    const currentAi = getInitializedAi();

    const latexResponse: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: requestParts },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "text/plain",
      },
    });

    if (latexResponse.promptFeedback?.blockReason) {
      throw new Error(`La generación fue bloqueada por razones de seguridad: ${latexResponse.promptFeedback.blockReason}`);
    }
    const rawLatex = latexResponse.text;
    if (!rawLatex || rawLatex.trim() === "") {
      throw new Error("La IA no generó una respuesta LaTeX válida (respuesta vacía).");
    }

    let generatedLatex = rawLatex.trim();
    const latexFenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const latexMatch = generatedLatex.match(latexFenceRegex);
    if (latexMatch && latexMatch[2]) {
      generatedLatex = latexMatch[2].trim();
    }

    try {
      const htmlPrompt = `Sos un experto desarrollador front-end. Tu tarea es tomar el siguiente código LaTeX de una guía de estudio avanzada y convertirlo a una única cadena de texto HTML con ESTILOS CSS EN LÍNEA para una previsualización en tema oscuro.

Código LaTeX a convertir:
---
${generatedLatex}
---

**REGLAS DE CONVERSIÓN ESTRICTAS:**

**1. Diseño General (Tema Oscuro):**
- El contenedor de la previsualización DEBE tener un **fondo transparente**.
- Texto principal: color claro (ej: \`#e2e8f0\`). Párrafos con \`<p>\` y \`line-height: 1.7; margin-bottom: 1rem;\`.
- **Negritas:** Convertí \`\\textbf{...}\` a \`<strong style="color: #c7d2fe;">...</strong>\`.
- **Itálicas:** Convertí \`\\textit{...}\` a \`<em style="color: #cbd5e1;">...</em>\`.
- **Listas numeradas (\`\\begin{enumerate}\`):** Convertí esto en una lista ordenada HTML (\`<ol style="list-style-type: decimal; margin-left: 1.5rem; margin-bottom: 1rem; ">...\`) con elementos \`<li>\` estilizados con \`margin-bottom: 0.5rem;\`.

**2. Conversión de Portada y Estructura:**
- **Título (\`\\maketitle\`):** El comando \`\\title{...}\` puede tener un título principal y un subtítulo, separados por \`\\\\\`. Convertilo a esta estructura:
  \`<div style="text-align: center; margin-bottom: 2.5rem;"><h1 style="font-size: 2.25rem; font-weight: 800; color: #c7d2fe; margin-bottom: 0.5rem; line-height: 1.2;">TÍTULO PRINCIPAL</h1><p style="font-size: 1.25rem; color: #94a3b8; line-height: 1.4;">SUBTÍTULO</p></div>\`
- **Índice (\`\\tableofcontents\`):** Convertilo a una sección con un título \`<h2 style="font-size: 1.5rem; font-weight: 700; color: #a5b4fc; margin-top: 2rem; margin-bottom: 1rem; border-bottom: 2px solid #334155; padding-bottom: 0.5rem;">Índice</h2>\` y una lista no ordenada (\`<ul>\`) con elementos de lista (\`<li>\`) para cada entrada. No incluyas números de página.
- **Secciones (\`\\section{...}\`):** Convertí a \`<h2 style="font-size: 1.5rem; font-weight: 700; color: #a5b4fc; margin-top: 2.5rem; margin-bottom: 1rem; border-bottom: 2px solid #334155; padding-bottom: 0.5rem;">...</h2>\`. Esto incluye la sección "Respuestas a los Ejercicios Propuestos".
- **Subsecciones (\`\\subsection{...}\`):** Convertí a \`<h3 style="font-size: 1.25rem; font-weight: 600; color: #7dd3fc; margin-top: 2rem; margin-bottom: 1rem;">...</h3>\`.
- **Sub-subsecciones (\`\\subsubsection*{...}\`):** Estas se usan para "Ejercicio Resuelto" y "Ejercicios Propuestos". Convertilas a \`<h4 style="font-size: 1.1rem; font-weight: 700; color: #a5b4fc; margin-top: 1.5rem; margin-bottom: 1rem;">...</h4>\`.

**3. Conversión de Cajas Didácticas (CRÍTICO):**
- **Caja de Teorema/Definición (\`boxTheorem\`):**
  - Contenedor \`<div>\` con estilo: \`background-color: #452323; border-left: 4px solid #fca5a5; padding: 16px; border-radius: 8px; margin: 1.5rem 0;\`.
  - Título (el argumento de la caja): \`<h4>\` con estilo: \`font-size: 1.1rem; font-weight: 700; color: #fecaca; margin-bottom: 0.75rem;\`.
- **Caja de Analogía (\`boxAnalogy\`):**
  - Contenedor \`<div>\` con estilo: \`background-color: #28304a; border-left: 4px solid #818cf8; padding: 16px; border-radius: 8px; margin: 1.5rem 0;\`.
  - Título "Analogía Explicativa": \`<h4>\` con estilo: \`font-size: 1.1rem; font-weight: 700; color: #a5b4fc; margin-bottom: 0.75rem;\`.
- **Caja de Errores Comunes (\`boxWarning\`):**
  - Contenedor \`<div>\` con estilo: \`background-color: #422006; border-left: 4px solid #facc15; padding: 16px; border-radius: 8px; margin: 1.5rem 0;\`.
  - Título "Errores Comunes y Aclaraciones": \`<h4>\` con estilo: \`font-size: 1.1rem; font-weight: 700; color: #fde047; margin-bottom: 0.75rem;\`.
- **Caja de Síntesis (\`boxSynthesis\`):**
  - Contenedor \`<div>\` con estilo: \`background-color: #162a22; border-left: 4px solid #4ade80; padding: 16px; border-radius: 8px; margin: 1.5rem 0;\`.
  - Título "Síntesis de la Sección": \`<h4>\` con estilo: \`font-size: 1.1rem; font-weight: 700; color: #6ee7b7; margin-bottom: 0.75rem;\`.
- **Caja de Reflexión (\`boxReflection\`):**
  - Contenedor \`<div>\` con estilo: \`background-color: #2c2513; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 8px; margin: 1.5rem 0;\`.
  - Título "Guía para la Reflexión": \`<h4>\` con estilo: \`font-size: 1.1rem; font-weight: 700; color: #fcd34d; margin-bottom: 0.75rem;\`.

**4. Conversión de Contenido Matemático:**
- Sigue las MISMAS REGLAS que para la solución de examen. **ELIMINA TODOS** los delimitadores (\`$\`, \`\\[\`, \`\\]\`) y caracteres de control de LaTeX (\`\\\`, \`{\`, \`}\`). Convierte la sintaxis matemática (fracciones, raíces, super/subíndices) a su equivalente visual en HTML.

**5. Salida Final (INNEGOCIABLE):**
- La salida debe ser **EXCLUSIVAMENTE** una cadena de HTML, sin \`\`\`html\`\`\`, \`<html>\`, \`<head>\` o \`<body>\`.
- **PROCESAMIENTO COMPLETO:** Debes procesar el documento LaTeX de principio a fin, incluyendo todas las secciones pedagógicas nuevas.
`;

      const htmlResponse: GenerateContentResponse = await currentAi.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: { parts: [{ text: htmlPrompt }] },
        config: {
          safetySettings: safetySettings,
          responseMimeType: "text/plain",
          temperature: 0,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      if (htmlResponse.promptFeedback?.blockReason) {
        throw new Error(`La generación de la previsualización fue bloqueada por razones de seguridad: ${htmlResponse.promptFeedback.blockReason}`);
      }
      const rawHtml = htmlResponse.text;
      if (!rawHtml || rawHtml.trim() === "") {
        throw new Error("La IA no generó una previsualización HTML válida.");
      }

      let generatedHtml = rawHtml.trim();
      const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
      const match = generatedHtml.match(fenceRegex);
      if (match && match[2]) {
        generatedHtml = match[2].trim();
      }

      return { latex: generatedLatex, html: generatedHtml };

    } catch (htmlError) {
      console.error("No se pudo generar la previsualización HTML, devolviendo solo el LaTeX.", htmlError);
      return { latex: generatedLatex, html: '' };
    }

  } catch (error: any) {
    console.error('Error llamando a la API de Gemini:', error);
    if (error.message && error.message.includes('API key not valid')) {
      throw new Error("Clave de API no válida. Por favor, revisá tu configuración.");
    }
    if (error.message && error.message.includes('API_KEY no está configurada')) {
      throw new Error("La variable de entorno API_KEY no está configurada.");
    }
    if (error.message && error.message.includes('quota')) {
      throw new Error("Se excedió la cuota de la API. Por favor, intentá de nuevo más tarde.");
    }
    throw new Error(`La IA no pudo generar la guía: ${error.message || 'Error desconocido'}`);
  }
};

export interface Flashcard {
  front: string;
  back: string;
  category: string;
}

export const generateFlashcardsFromGemini = async (topics: string, files: File[]): Promise<Flashcard[]> => {
  if (!topics.trim() && files.length === 0) {
    throw new Error("Por favor, ingresá temas o subí un archivo para generar las flashcards.");
  }

  const flashcardPrompt = `Actuá como un experto en creación de material de estudio y psicología del aprendizaje. Tu tarea es crear un conjunto de flashcards (fichas de estudio) de alta calidad basadas en los documentos adjuntos y/o los temas proporcionados. Cada flashcard debe tener un 'front' con una pregunta/término y un 'back' con la respuesta/definición.

**Fuente de Contenido:**
- **Prioridad #1:** El contenido de los documentos PDF adjuntos. La generación debe basarse fundamentalmente en estos.
- **Prioridad #2:** Los siguientes temas, si se proporcionan: ${topics}

**REGLAS DE FORMATO Y CONTENIDO (INQUEBRANTABLES):**
1.  **Categorización para Codificación por Colores:** Para maximizar la retención de información, es crucial categorizar cada flashcard. Analizá el contenido y asigná a cada una una categoría lógica y concisa (ej: "Definición Clave", "Fórmula Esencial", "Personaje Histórico", "Fecha Importante", "Concepto Fundamental"). Esta categorización es VITAL para organizar el estudio visualmente. Sé consistente con las categorías dentro de esta respuesta.
2.  **Formato de Salida:** La respuesta debe ser un objeto JSON que cumpla con el esquema proporcionado. No incluyas ningún texto, saludo o markdown fuera de la estructura JSON.
3.  **Enriquecimiento Visual (HTML):**
    - Dentro del contenido de "front" y "back", utilizá etiquetas HTML para mejorar la legibilidad.
    - Usá \`<strong>...\` para resaltar **términos clave** o conceptos muy importantes.
    - Usá \`<mark class="highlight">...\` para destacar frases o datos cruciales que el estudiante deba memorizar.
    - El resto del contenido debe ser texto normal. No uses otras etiquetas HTML.
4.  **Calidad del Contenido:**
    - **Front (Anverso):** Debe ser una pregunta clara y concisa, o un término a definir.
    - **Back (Reverso):** Debe ser la respuesta directa y precisa a la pregunta del anverso, o la definición del término.
5.  **Idioma:** Todo el texto debe estar en español.`;


  const requestParts: Part[] = [];
  if (files.length > 0) {
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    requestParts.push(...fileParts);
  }
  requestParts.push({ text: flashcardPrompt });

  try {
    const currentAi = getInitializedAi();

    const flashcardSchema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          front: {
            type: Type.STRING,
            description: "El frente de la flashcard (pregunta o término) en formato HTML."
          },
          back: {
            type: Type.STRING,
            description: "El dorso de la flashcard (respuesta o definición) en formato HTML."
          },
          category: {
            type: Type.STRING,
            description: "Una categoría concisa para la flashcard (ej: 'Definición', 'Fórmula', 'Concepto Clave')."
          }
        },
        required: ["front", "back", "category"]
      }
    };

    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: requestParts },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "application/json",
        responseSchema: flashcardSchema,
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La generación de flashcards fue bloqueada: ${response.promptFeedback.blockReason}`);
    }

    const responseText = response.text.trim();
    if (!responseText) {
      throw new Error("La IA no generó ninguna flashcard (respuesta vacía).");
    }

    const flashcards: Flashcard[] = JSON.parse(responseText);
    return flashcards;

  } catch (error: any) {
    console.error('Error generando flashcards con la API de Gemini:', error);
    if (error.message.includes("parsing")) {
      throw new Error("La IA devolvió un formato de flashcard inesperado. Por favor, intentá de nuevo.");
    }
    throw new Error(`La IA no pudo generar las flashcards: ${error.message || 'Error desconocido'}`);
  }
};

export interface QuizQuestion {
  topic: string;
  questionText: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export const generateQuizFromGemini = async (topics: string, files: File[], numberOfQuestions: number, difficulty: string, countMode: 'perTopic' | 'total', theoryPracticeBalance: number): Promise<QuizQuestion[]> => {
  if ((!topics.trim() && files.length === 0) || numberOfQuestions <= 0) {
    throw new Error("Por favor, ingresá temas/archivos y una cantidad válida de preguntas para generar el quiz.");
  }

  const quizPrompt = `Actuá como un experto en evaluación educativa. Tu tarea es crear un quiz de opción múltiple de alta calidad, basado en los documentos adjuntos y/o los temas proporcionados.

**Fuente de Contenido:**
- **Prioridad #1:** El contenido de los documentos PDF adjuntos. Las preguntas deben basarse fundamentalmente en estos.
- **Prioridad #2:** Los siguientes temas, si se proporcionan: ${topics}

**REGLAS DE GENERACIÓN DE QUIZ (INQUEBRANTABLES):**
1.  **Formato de Salida:** La respuesta debe ser un objeto JSON que cumpla con el esquema proporcionado. No incluyas ningún texto fuera de la estructura JSON.
2.  **Parámetros de Generación:**
    -   El nivel de dificultad debe ser **${difficulty}**. (Opciones: 'Fácil', 'Intermedio', 'Difícil').
    -   ${countMode === 'perTopic'
      ? `**REGLA DE CONTEO CRÍTICA (MODO "POR TEMA"):** Identificá los temas principales en el contenido. Por CADA tema principal que encuentres, tenés que generar **exactamente ${numberOfQuestions} preguntas**. Por ejemplo, si los temas son 'Algebra' y 'Geometría', y el número de preguntas es 5, tu resultado final debe tener 5 preguntas de Algebra y 5 de Geometría, para un total de 10. ¡Esta regla es la más importante y debe ser respetada rigurosamente! El número total de preguntas en el JSON de salida debe ser igual al (número de temas identificados) x (${numberOfQuestions}). Esta es una restricción matemática estricta.`
      : `MODO "TOTAL": Generá un total de **exactamente ${numberOfQuestions} preguntas** distribuidas entre todos los temas proporcionados.`
    }
3.  **REGLA CRÍTICA DE CONTENIDO - BALANCE TEÓRICO/PRÁCTICO:**
    -   La distribución de las preguntas DEBE seguir estrictamente el siguiente balance: **${theoryPracticeBalance}% teóricas** y **${100 - theoryPracticeBalance}% prácticas**.
    -   **Preguntas teóricas** se enfocan en 'qué es' o 'por qué': definiciones (ej: "¿Qué es la fotosíntesis?"), conceptos (ej: "¿Cuál es el propósito de la Regla de la Cadena?"), hechos históricos, etc.
    -   **Preguntas prácticas** se enfocan en 'cómo' o 'cuánto': resolución de problemas (ej: "Calculá el siguiente límite..."), aplicación de fórmulas (ej: "Si un cuerpo pesa X y se mueve Y, ¿cuál es su energía cinética?"), análisis de casos, etc.
    -   **Esta regla es de cumplimiento obligatorio.** Si el balance es 100% práctico, TODAS las preguntas deben ser de aplicación o cálculo. Si es 100% teórico, NINGUNA pregunta debe requerir un cálculo.
4.  **Calidad de las Preguntas:**
    - \`topic\`: Identificá el **tema específico** al que pertenece esta pregunta (ej. 'Revolución Industrial', 'Cálculo de Límites', 'Fotosíntesis'). Este campo es **obligatorio** y debe ser conciso.
    - \`questionText\`: Debe ser una pregunta clara, directa y sin ambigüedades.
    - \`options\`: Generá 4 opciones de respuesta. Una debe ser la correcta y las otras tres deben ser distractores plausibles pero incorrectos. Los distractores deben ser desafiantes, no absurdos.
    - \`correctAnswerIndex\`: El índice (0-3) de la respuesta correcta en el array \`options\`.
    - \`explanation\`: Una explicación **clara y concisa** de por qué la respuesta correcta es la correcta. Esta explicación es fundamental para el aprendizaje.
5.  **Idioma:** Todo el texto debe estar en español.
6.  **Variedad:** Las preguntas deben cubrir diferentes aspectos de los temas.`;

  const requestParts: Part[] = [];
  if (files.length > 0) {
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    requestParts.push(...fileParts);
  }
  requestParts.push({ text: quizPrompt });

  try {
    const currentAi = getInitializedAi();

    const quizSchema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING, description: "El tema específico al que pertenece esta pregunta." },
          questionText: { type: Type.STRING, description: "El texto de la pregunta." },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Un array de 4 posibles respuestas."
          },
          correctAnswerIndex: { type: Type.INTEGER, description: "El índice (0-3) de la respuesta correcta." },
          explanation: { type: Type.STRING, description: "Una explicación de por qué la respuesta es correcta." }
        },
        required: ["topic", "questionText", "options", "correctAnswerIndex", "explanation"]
      }
    };

    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: requestParts },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "application/json",
        responseSchema: quizSchema,
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La generación del quiz fue bloqueada: ${response.promptFeedback.blockReason}`);
    }

    const responseText = response.text.trim();
    if (!responseText) {
      throw new Error("La IA no generó ninguna pregunta para el quiz (respuesta vacía).");
    }

    const quiz: QuizQuestion[] = JSON.parse(responseText);
    return quiz;

  } catch (error: any) {
    console.error('Error generando el quiz con la API de Gemini:', error);
    if (error.message.includes("parsing")) {
      throw new Error("La IA devolvió un formato de quiz inesperado. Por favor, intentá de nuevo.");
    }
    throw new Error(`La IA no pudo generar el quiz: ${error.message || 'Error desconocido'}`);
  }
};

export const generateQuestionSolutionFromGemini = async (question: QuizQuestion): Promise<string> => {
  const prompt = `Actuás como un experto profesor y diseñador instruccional. Tu tarea es generar una solución detallada, paso a paso, para la siguiente pregunta de un quiz. La salida DEBE ser una única cadena de texto HTML con ESTILOS CSS EN LÍNEA, diseñada para un tema oscuro.

**Pregunta a resolver:**
${question.questionText}

**Opciones que se presentaron:**
${question.options.map((opt, i) => `${i + 1}. ${opt}`).join('\n')}

**Respuesta Correcta seleccionada:**
${question.options[question.correctAnswerIndex]}

**REGLAS DE SALIDA HTML (INNEGOCIABLES):**
1.  **NO USAR** \`<html>\`, \`<head>\`, \`<body>\`, o \`<!DOCTYPE>\`. La salida debe ser HTML puro para inyectar en un \`div\`.
2.  **TEMA OSCURO:** El texto debe ser de colores claros (ej: \`#e2e8f0\`, \`#cbd5e1\`) para ser legible sobre un fondo oscuro. El fondo del contenedor principal es transparente.
3.  **ESTRUCTURA PRINCIPAL:** Un \`div\` principal con \`display: flex; flex-direction: column; gap: 1.5rem; lg:flex-direction: row; lg:gap: 1rem;\`.
4.  **COLUMNA IZQUIERDA (Resolución):** Un \`div\` con \`flex: 2;\`.
    -   Título: \`<h4 style='color: #6ee7b7; font-weight: bold; font-size: 1.1rem; margin-bottom: 0.5rem;'>Resolución Paso a Paso</h4>\`
    -   Contenido: Desglosá la solución en párrafos \`<p style="line-height: 1.7;">\` y usá \`<strong style="color: #a7f3d0;">\` para resaltar términos clave o resultados. Si aparecen fórmulas matemáticas, convertilas a HTML visualmente (ej. \`<sup>\`, \`<sub>\`, tablas para matrices, etc.), eliminando cualquier rastro de sintaxis LaTeX.
5.  **COLUMNA DERECHA (Glosario):** Un \`div\` con \`flex: 1; border-top: 1px solid #475569; padding-top: 1rem; lg:border-top: none; lg:border-left: 1px solid #475569; lg:padding-top: 0; lg:padding-left: 1rem;\`.
    -   Título: \`<h4 style='color: #a5b4fc; font-weight: bold; font-size: 1.1rem; margin-bottom: 0.5rem;'>Glosario Clave</h4>\`
    -   Contenido: Para cada concepto clave relevante, usá la siguiente estructura: \`<div style="margin-bottom: 1rem;"><p><strong style='color: #c7d2fe;'>Término:</strong> Definición concisa y clara.</p><p style="margin-top: 0.25rem;"><em style='color: #cbd5e1; font-style: italic;'>Explicación simple:</em> Una analogía o ejemplo sencillo para facilitar la comprensión.</p></div>\`.
    -   **IMPORTANTE**: Si en la resolución se mencionan o utilizan fórmulas matemáticas, estas DEBEN ser incluidas y explicadas en la sección del glosario. Usá el mismo formato de 'Término' y 'Explicación simple' para cada fórmula.

**PROHIBIDO:** No incluyas \`markdown\` (como \`\`\`html) en la respuesta. Solo el HTML puro. La respuesta debe ser directa y enfocada en la solución, sin saludos ni texto introductorio.`;

  try {
    const currentAi = getInitializedAi();
    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: [{ text: prompt }] },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "text/plain",
        temperature: 0.1,
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La generación de la solución fue bloqueada: ${response.promptFeedback.blockReason}`);
    }

    const responseText = response.text.trim();
    if (!responseText) {
      throw new Error("La IA no generó una solución para la pregunta (respuesta vacía).");
    }

    const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const match = responseText.match(fenceRegex);
    if (match && match[2]) {
      return match[2].trim();
    }
    return responseText;

  } catch (error: any) {
    console.error('Error generando la solución de la pregunta:', error);
    if (error.message && error.message.includes('quota')) {
      throw new Error("Se excedió la cuota de la API. Por favor, intentá de nuevo más tarde o revisá tu plan.");
    }
    throw new Error(`La IA no pudo generar la solución: ${error.message || 'Error desconocido'}`);
  }
};


export const generateHintFromGemini = async (question: QuizQuestion, previousHints: string[]): Promise<string> => {
  const prompt = `Actuás como un tutor experto y paciente. Tu objetivo es proporcionar una pista pedagógica para la siguiente pregunta de un quiz. La pista debe guiar al estudiante a pensar en la respuesta correcta, pero **NUNCA debe revelar la respuesta directamente**.

**Pregunta:**
${question.questionText}

**Opciones:**
${question.options.map((opt, i) => `- ${opt} ${i === question.correctAnswerIndex ? '(Correcta)' : ''}`).join('\n')}

${previousHints.length > 0 ? `**Pistas ya proporcionadas:**\n${previousHints.map(h => `- "${h}"`).join('\n')}` : ''}

**REGLAS CRÍTICAS:**
1.  **NO REVELAR LA RESPUESTA:** No menciones la opción correcta ni des la solución.
2.  **INCREMENTAL:** Si hay pistas anteriores, la nueva pista debe ser ligeramente más específica o abordar el problema desde un ángulo diferente. Debe complementar, no repetir.
3.  **PEDAGÓGICA:** La pista debe fomentar el razonamiento. Podés hacer una pregunta retórica, sugerir que se fijen en una parte específica de la pregunta, o recordar un concepto relacionado.
4.  **CONCISA:** La pista debe ser una o dos oraciones como máximo.
5.  **IDIOMA:** La pista debe estar en español.
6.  **FORMATO:** La salida debe ser **ÚNICAMENTE** una cadena de texto con la nueva pista. Sin saludos, explicaciones adicionales, ni formato markdown.

**Ejemplo de flujo de pistas:**
- **Pregunta:** ¿Cuál es la capital de Australia? (Opciones: Sydney, Melbourne, Canberra, Perth)
- **1ª Pista:** "A menudo se confunde con la ciudad más grande o famosa del país, pero la capital es una ciudad planificada."
- **2ª Pista:** "Pensá en la sede del parlamento y el gobierno federal australiano, no en los centros turísticos más populares."
- **3ª Pista:** "La ciudad capital se encuentra en el Territorio de la Capital Australiana (ACT)."

Generá la siguiente pista para la pregunta proporcionada.`;

  try {
    const currentAi = getInitializedAi();
    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: [{ text: prompt }] },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "text/plain",
        temperature: 0.7, // A bit of creativity for hints
        thinkingConfig: { thinkingBudget: 0 }, // Fast response
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La generación de la pista fue bloqueada: ${response.promptFeedback.blockReason}`);
    }

    const responseText = response.text.trim();
    if (!responseText) {
      throw new Error("La IA no generó una pista válida.");
    }
    return responseText;

  } catch (error: any) {
    console.error('Error generando la pista:', error);
    if (error.message && error.message.includes('quota')) {
      throw new Error("Se excedió la cuota de la API. Por favor, intentá de nuevo más tarde o revisá tu plan.");
    }
    throw new Error(`La IA no pudo generar la pista: ${error.message || 'Error desconocido'}`);
  }
};

export interface MindMapNode {
  name: string;
  children?: MindMapNode[];
}

export const generateMindMapFromGemini = async (topics: string, files: File[]): Promise<MindMapNode> => {
  if (!topics.trim() && files.length === 0) {
    throw new Error("Por favor, ingresá un tema central o subí un archivo para generar el mapa mental.");
  }

  const mindMapPrompt = `Actuá como un experto en organización visual del conocimiento. Tu tarea es crear la estructura de datos para un mapa mental jerárquico basado en los documentos adjuntos y/o el tema central proporcionado.

**Fuente de Contenido:**
- **Prioridad #1:** El contenido de los documentos PDF adjuntos. El mapa debe reflejar la estructura y conceptos clave de estos.
- **Prioridad #2:** El siguiente tema central, si se proporciona: ${topics}

**REGLAS DE GENERACIÓN DE MAPA MENTAL (INQUEBRANTABLES):**
1.  **Formato de Salida:** La respuesta debe ser un objeto JSON que cumpla con el esquema recursivo proporcionado. No incluyas ningún texto fuera de la estructura JSON.
2.  **Estructura Jerárquica:**
    - El objeto raíz debe representar el tema central.
    - La propiedad \`children\` debe contener un array de nodos que representan los subtemas principales.
    - Cada subtema puede, a su vez, tener su propio array \`children\` para conceptos más específicos, creando una estructura de árbol.
    - La profundidad del mapa debe ser de al menos 3 niveles si el tema lo permite (Raíz -> Subtema -> Detalle).
3.  **Contenido de Nodos (\`name\`):**
    - El nombre de cada nodo debe ser conciso y claro.
    - Utilizá etiquetas HTML para enriquecer el texto: \`<strong>...\` para el concepto principal del nodo y \`<mark class="highlight-mindmap">...\` para un detalle o palabra clave adicional dentro del mismo nodo.
4.  **Idioma:** Todo el texto debe estar en español.`;

  const requestParts: Part[] = [];
  if (files.length > 0) {
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    requestParts.push(...fileParts);
  }
  requestParts.push({ text: mindMapPrompt });

  try {
    const currentAi = getInitializedAi();

    // Define a recursive schema. Note: Direct recursion isn't supported, so we define depth.
    const nodeSchema: any = {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "Nombre del nodo (HTML permitido)." },
      },
      required: ["name"]
    };

    const level3NodeSchema = { ...nodeSchema }; // Deepest level has no children

    const level2NodeSchema = { ...nodeSchema, properties: { ...nodeSchema.properties, children: { type: Type.ARRAY, items: level3NodeSchema } } };

    const mindMapSchema = { ...nodeSchema, properties: { ...nodeSchema.properties, children: { type: Type.ARRAY, items: level2NodeSchema } } };


    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: requestParts },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "application/json",
        responseSchema: mindMapSchema,
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La generación del mapa mental fue bloqueada: ${response.promptFeedback.blockReason}`);
    }

    const responseText = response.text.trim();
    if (!responseText) {
      throw new Error("La IA no generó un mapa mental (respuesta vacía).");
    }

    const mindMap: MindMapNode = JSON.parse(responseText);
    return mindMap;

  } catch (error: any) {
    console.error('Error generando el mapa mental con la API de Gemini:', error);
    if (error.message.includes("parsing")) {
      throw new Error("La IA devolvió un formato de mapa mental inesperado. Por favor, intentá de nuevo.");
    }
    throw new Error(`La IA no pudo generar el mapa mental: ${error.message || 'Error desconocido'}`);
  }
};

export interface QuizConfigSuggestion {
  difficulty: 'Fácil' | 'Intermedio' | 'Difícil';
  numberOfQuestions: number;
  theoryPracticeBalance: number;
}

export const suggestQuizConfigurationFromGemini = async (topics: string, files: File[]): Promise<QuizConfigSuggestion> => {
  const materialPrompt = `Actuá como un diseñador de evaluaciones pedagógicas experto. Analizá el siguiente material de estudio (texto y/o archivos) y sugerí la configuración óptima para un quiz. Tu respuesta debe ser un único objeto JSON.

**Material de Estudio Proporcionado:**
- Temas escritos: "${topics || 'No proporcionados'}"
- ${files.length} archivo(s) adjunto(s).

**Análisis Requerido:**
1.  **Dificultad:** Evaluá la complejidad del contenido. ¿Es introductorio, intermedio o avanzado? Asigná 'Fácil', 'Intermedio', o 'Difícil'.
2.  **Número de Preguntas (por tema):** Basado en la densidad de la información, sugerí un número razonable de preguntas a generar POR CADA TEMA principal que identifiques. Un buen rango es entre 3 y 7.
3.  **Balance Teórico/Práctico:** Estimá el balance del material. Si es muy conceptual, incliná el balance hacia lo teórico (ej. 70). Si tiene muchos problemas y ejemplos, inclinalo a lo práctico (ej. 30). El valor debe ser un número entre 0 y 100, representando el porcentaje de preguntas teóricas.

**Formato de Salida (OBLIGATORIO):**
La respuesta debe ser **ÚNICAMENTE** un objeto JSON, sin explicaciones ni markdown.`;

  const requestParts: Part[] = [];
  if (files.length > 0) {
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    requestParts.push(...fileParts);
  }
  requestParts.push({ text: materialPrompt });

  try {
    const currentAi = getInitializedAi();

    const suggestionSchema = {
      type: Type.OBJECT,
      properties: {
        difficulty: { type: Type.STRING, enum: ['Fácil', 'Intermedio', 'Difícil'] },
        numberOfQuestions: { type: Type.INTEGER, description: "Número sugerido de preguntas por tema." },
        theoryPracticeBalance: { type: Type.INTEGER, description: "Porcentaje de preguntas teóricas (0-100)." }
      },
      required: ["difficulty", "numberOfQuestions", "theoryPracticeBalance"]
    };

    const response: GenerateContentResponse = await currentAi.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: { parts: requestParts },
      config: {
        safetySettings: safetySettings,
        responseMimeType: "application/json",
        responseSchema: suggestionSchema,
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`La generación de sugerencias fue bloqueada: ${response.promptFeedback.blockReason}`);
    }

    const responseText = response.text.trim();
    if (!responseText) {
      throw new Error("La IA no generó ninguna sugerencia (respuesta vacía).");
    }

    return JSON.parse(responseText);

  } catch (error: any) {
    console.error('Error sugiriendo configuración de quiz:', error);
    if (error.message.includes("parsing")) {
      throw new Error("La IA devolvió un formato de sugerencia inesperado.");
    }
    throw new Error(`La IA no pudo sugerir una configuración: ${error.message || 'Error desconocido'}`);
  }
};
