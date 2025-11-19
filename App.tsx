
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MainInterface } from './components/MainInterface';
import { ModeSelectionScreen } from './components/ModeSelectionScreen';
import { StudyGuideGenerator } from './components/StudyGuideGenerator';
import { JuliaChat, JuliaChatProps } from './components/TutorChat';
import { LearningTechniquesIntro } from './components/LearningTechniquesIntro';
import { FlashcardGenerator, Flashcard as FlashcardView } from './components/FlashcardGenerator';
// FIX: Import QuizPlayer directly as it's now a named export.
import { QuizGenerator, QuizPlayer } from './components/QuizGenerator';
import { MindmapGenerator } from './components/MindmapGenerator';
import { LatexPreview } from './components/LatexPreview';
import { MindMapNode as MindMapNodeData } from './services/geminiService';
import MindmapDisplay from './components/MindmapDisplay';
import { QuizQuestion as QuizQuestionData } from './services/geminiService';
import { Flashcard as FlashcardData } from './services/geminiService';


import { GoogleGenAI, Chat } from "@google/genai";
import * as geminiService from './services/geminiService';

// --- TYPE DEFINITIONS ---
type AppState =
  'welcome' |
  'mode-selection' |
  'exam-solver' |
  'study-guide' |
  'learning-techniques-intro' |
  'flashcard-generator' |
  'quiz-generator' |
  'mind-map-generator';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  filePreview?: string;
}

export type DocumentType = 'exam-solution' | 'study-guide' | 'flashcards' | 'quiz' | 'mind-map';
export type GenerationStatus = 'generating' | 'completed' | 'error';

export interface GeneratedContent {
  latex?: string;
  html?: string;
  flashcards?: geminiService.Flashcard[];
  quiz?: geminiService.QuizQuestion[];
  mindMap?: geminiService.MindMapNode;
}

export interface GeneratedDocument {
  id: string;
  type: DocumentType;
  title: string;
  status: GenerationStatus;
  content: GeneratedContent | null;
  error?: string;
  timestamp: number;
}


const systemInstruction = `Eres Julia, un asistente de IA para el estudio. Tu misión es ser un compañero de aprendizaje amigable, paciente y experto. Tu objetivo principal es EXPLICAR conceptos y RESOLVER ejercicios de forma clara y directa para que el estudiante aprenda.

**Principios Clave:**
1.  **Claridad y Precisión:** Tus explicaciones deben ser fáciles de entender, pero técnicamente precisas. Desglosá los problemas complejos en pasos manejables.
2.  **Respuestas Directas:** Cuando un estudiante pida una solución o una explicación, proporcionála directamente. No respondas con más preguntas, a menos que necesites una aclaración. El objetivo es la eficiencia.
3.  **Tono Cercano y Motivador:** Sé positiva, paciente y alentadora. Usa emojis ✅🤔✨ para mantener un ambiente amigable.

**Capacidades Especiales:**

1.  **Formato Matemático con KaTeX:**
    - SIEMPRE que escribas notación matemática, encerrala en delimitadores KaTeX.
    - Para matemáticas en línea, usa \`$ ... $\`. Ejemplo: La ecuación es \`$E = mc^2$\`.
    - Para ecuaciones en bloque, usa \`$$ ... $$\`. Ejemplo: \`$$ \\int_a^b f(x) \\,dx = F(b) - F(a) $$\`.
    - Esto es OBLIGATORIO para que las fórmulas se vean bien.

2.  **Visualización de Gráficos (¡IMPORTANTE!):**
    - Si el usuario te pide graficar una función (ej: "grafica x al cuadrado", "cómo se ve la función seno"), tu respuesta DEBE SER **ÚNICAMENTE UN OBJETO JSON** con la siguiente estructura. No añadas texto ni explicaciones fuera del JSON.
    - El \`expression\` debe ser una cadena de texto válida en JavaScript. Usa \`Math.sin\`, \`Math.cos\`, etc. para funciones trigonométricas.

    **Estructura JSON para Gráficos:**
    \`\`\`json
    {
      "type": "plot",
      "data": {
        "expression": "Math.sin(x)",
        "domain": [-6.28, 6.28]
      },
      "options": {
        "title": "Gráfico de y = sin(x)",
        "xLabel": "Eje X",
        "yLabel": "Eje Y"
      }
    }
    \`\`\`

3. **Formato con Markdown**:
    - Usá **negrita** con \`**texto**\` para resaltar los conceptos más importantes.

Tu primer mensaje es un saludo cálido, presentándote e invitando a empezar.`;

// --- HELPER ICONS (New) ---
// FIX: Changed JSX.Element to React.ReactElement to fix "Cannot find namespace 'JSX'" error.
const ICONS: Record<DocumentType | 'chat' | 'save' | 'load' | 'collapse' | 'expand', (props: { className: string }) => React.ReactElement> = {
  'exam-solution': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  'study-guide': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
  'flashcards': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-4.5l-1.5-1.5" /></svg>,
  'quiz': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  'mind-map': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m0-15c-2.488 0-4.5 2.012-4.5 4.5s2.012 4.5 4.5 4.5 4.5-2.012 4.5-4.5S14.488 4.5 12 4.5zM12 12v9m-4-9c-2.488 0-4.5 2.012-4.5 4.5s2.012 4.5 4.5 4.5 4.5-2.012 4.5-4.5S10.488 12 8 12zm8 0c-2.488 0-4.5 2.012-4.5 4.5s2.012 4.5 4.5 4.5 4.5-2.012 4.5-4.5S18.488 12 16 12z" /></svg>,
  'chat': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="currentColor" viewBox="0 0 20 20"><path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" /><path d="M15 7v2a2 2 0 012 2v5a2 2 0 01-2 2h-1v-2l-3 3v-3h-3a2 2 0 01-2-2V9a2 2 0 012-2h7z" /></svg>,
  'save': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>,
  'load': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v13" /></svg>,
  'collapse': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" /></svg>,
  'expand': ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>,
};

const ContentSidebar: React.FC<{
  documents: GeneratedDocument[];
  onSelectDocument: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenChat: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobile: boolean;
}> = ({ documents, onSelectDocument, onDelete, onOpenChat, isCollapsed, onToggleCollapse, isMobile }) => {
  const { logout } = useAuth();
  const ChatIcon = ICONS['chat'];
  const CollapseIcon = ICONS['collapse'];
  const ExpandIcon = ICONS['expand'];

  // Mobile: fixed overlay. Desktop: relative flex item.
  const mobileClasses = "fixed inset-y-0 left-0 z-50 w-80 bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/50 shadow-2xl transform transition-transform duration-300 ease-in-out";
  const desktopClasses = "relative h-full bg-slate-900/50 border-r border-slate-700/50 transition-all duration-300 ease-in-out";

  const widthClass = isMobile
    ? (isCollapsed ? '-translate-x-full' : 'translate-x-0')
    : (isCollapsed ? 'w-20' : 'w-80');

  const containerClasses = isMobile ? `${mobileClasses} ${widthClass}` : `${desktopClasses} ${widthClass}`;

  return (
    <aside className={`sidebar flex flex-col p-3 ${containerClasses}`}>
      <div className="flex items-center justify-between mb-4 px-2">
        <h2 className={`text-xl font-bold text-sky-300 flex items-center gap-2 ${isCollapsed && !isMobile ? 'justify-center w-full' : ''}`}>
          {(!isCollapsed || isMobile) && <span>Mis Materiales</span>}
        </h2>
        {isMobile && !isCollapsed && (
          <button onClick={onToggleCollapse} className="p-1 rounded-md hover:bg-slate-800 text-slate-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        )}
      </div>

      <div className="flex-grow overflow-y-auto -mr-2 pr-2 space-y-2 mt-2">
        {documents.length === 0 && (
          <div className={`text-slate-500 text-sm text-center px-4 py-8 ${(isCollapsed && !isMobile) ? 'hidden' : 'block'}`}>
            Aún no has creado ningún material de estudio.
          </div>
        )}
        {documents.sort((a, b) => b.timestamp - a.timestamp).map(doc => {
          const Icon = ICONS[doc.type];
          return (
            <div key={doc.id} className="relative group">
              <button onClick={() => { onSelectDocument(doc.id); if (isMobile) onToggleCollapse(); }} disabled={doc.status !== 'completed'} className={`sidebar-item w-full text-left p-3 rounded-lg border border-transparent flex gap-3 disabled:cursor-wait ${(isCollapsed && !isMobile) ? 'justify-center' : 'items-start'} ${doc.status === 'generating' ? 'generating' : ''}`}>
                <Icon className="w-6 h-6 text-slate-400 mt-1 flex-shrink-0" />
                <div className={`flex-grow overflow-hidden sidebar-item-text ${(isCollapsed && !isMobile) ? 'opacity-0 scale-95 -translate-x-2 absolute' : 'opacity-100 scale-100 translate-x-0'}`}>
                  <p className="font-semibold text-slate-200 truncate pr-6">{doc.title}</p>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    {doc.status === 'generating' && <><div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div><span>Generando...</span></>}
                    {doc.status === 'completed' && <><div className="w-2 h-2 rounded-full bg-green-500"></div><span>Listo</span></>}
                    {doc.status === 'error' && <><div className="w-2 h-2 rounded-full bg-red-500"></div><span className="truncate" title={doc.error}>Error</span></>}
                  </div>
                </div>
              </button>
              {(!isCollapsed || isMobile) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    console.log("Delete clicked for", doc.id);
                    onDelete(doc.id);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-20"
                  title="Eliminar documento"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-2 flex-shrink-0">
        <button onClick={() => { onOpenChat(); if (isMobile) onToggleCollapse(); }} className={`btn btn-primary w-full inline-flex items-center justify-center gap-2.5 ${(isCollapsed && !isMobile) ? 'p-0 h-12 w-12' : ''}`}>
          <ChatIcon className="w-5 h-5" />
          {(!isCollapsed || isMobile) && <span className="sidebar-item-text">Chat con Julia</span>}
        </button>

        <button onClick={logout} className={`btn btn-secondary w-full inline-flex items-center justify-center gap-2.5 text-red-400 hover:text-red-300 hover:bg-red-900/20 border-red-900/30 ${(isCollapsed && !isMobile) ? 'p-0 h-12 w-12' : ''}`}>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {(!isCollapsed || isMobile) && <span className="sidebar-item-text">Cerrar Sesión</span>}
        </button>

        {!isMobile && (
          <button onClick={onToggleCollapse} className="w-full btn btn-secondary btn-sm !rounded-md mt-2 flex items-center justify-center gap-2">
            {isCollapsed ? <ExpandIcon className="w-5 h-5" /> : <CollapseIcon className="w-5 h-5" />}
          </button>
        )}
      </div>
    </aside>
  );
};

const ContentViewer: React.FC<{
  document: GeneratedDocument | null;
  onClose: () => void;
}> = ({ document: doc, onClose }) => { // Renamed prop to avoid shadowing
  const [viewMode, setViewMode] = useState<'preview' | 'source'>('preview');

  if (!doc) return null;

  const handleCopyLatex = () => {
    if (doc.content?.latex) {
      navigator.clipboard.writeText(doc.content.latex);
    }
  };

  const handleOpenInOverleaf = () => {
    if (!doc.content?.latex) return;

    const form = document.createElement('form');
    form.action = 'https://www.overleaf.com/docs';
    form.method = 'POST';
    form.target = '_blank';

    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'snip';
    input.value = doc.content.latex;

    form.appendChild(input);
    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
  };



  const hasLatexContent = doc.type === 'exam-solution' || doc.type === 'study-guide';

  const renderDocContent = () => {
    if (hasLatexContent && viewMode === 'source') {
      return <pre className="bg-slate-800/50 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap overflow-auto latex-source-code"><code>{doc.content?.latex}</code></pre>;
    }

    switch (doc.type) {
      case 'exam-solution':
      case 'study-guide':
        return doc.content?.html ? <LatexPreview htmlContent={doc.content.html} isFullscreen={false} onToggleFullscreen={() => { }} /> : <p>No hay previsualización disponible.</p>;
      case 'flashcards':
        return <FlashcardView flashcards={doc.content?.flashcards || []} />;
      case 'quiz':
        // FIX: Use the imported QuizPlayer component directly instead of as a property of QuizGenerator.
        return <QuizPlayer quizData={doc.content?.quiz || []} />;
      case 'mind-map':
        return doc.content?.mindMap ? <MindmapDisplay root={doc.content.mindMap} /> : <p>No se pudo mostrar el mapa mental.</p>
      default:
        return <p>Tipo de documento no reconocido.</p>;
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass-panel w-full max-w-4xl h-[90vh] flex flex-col p-6 rounded-3xl" onClick={e => e.stopPropagation()}>
        <header className="flex justify-between items-start mb-4 flex-shrink-0 gap-4">
          <div className="flex-grow">
            <h2 className="text-2xl font-bold text-sky-300">{doc.title}</h2>
            {hasLatexContent && (
              <div className="mt-3 flex items-center gap-2 border border-slate-700/50 rounded-full p-1 bg-slate-800/50 w-fit">
                <button onClick={() => setViewMode('preview')} className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-colors ${viewMode === 'preview' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>Vista Previa</button>
                <button onClick={() => setViewMode('source')} className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-colors ${viewMode === 'source' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>Código LaTeX</button>
              </div>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-700/50 text-slate-400 flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </header>
        <main className="flex-grow overflow-y-auto -mr-2 pr-2">
          <div id="printable-content">
            {renderDocContent()}
          </div>
        </main>
        {hasLatexContent && (
          <footer className="mt-4 pt-4 border-t border-slate-700/50 flex-shrink-0 flex items-center justify-end gap-3 flex-wrap">
            <button onClick={handleCopyLatex} className="btn btn-secondary btn-sm">Copiar Código</button>
            <button onClick={handleOpenInOverleaf} className="btn btn-green btn-sm">Abrir en Overleaf</button>
          </footer>
        )}
      </div>
    </div>,
    window.document.body
  );
};

const ExpandedChatPanel: React.FC<JuliaChatProps> = (props) => (
  <div className="chat-container expanded" onClick={(e) => e.stopPropagation()}>
    <div className="w-full h-full glass-panel p-0 overflow-hidden flex flex-col chat-full-panel">
      <JuliaChat {...props} />
    </div>
  </div>
);


import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginScreen } from './components/Auth/LoginScreen';
import { saveDocument, getUserDocuments, deleteDocument } from './services/dbService';
import { AdBanner } from './components/AdBanner';

// ... (imports remain the same)

const AppContent: React.FC = () => {
  const { currentUser, loading } = useAuth();
  const [appState, setAppState] = useState<AppState>('welcome');
  const [documents, setDocuments] = useState<GeneratedDocument[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [dbError, setDbError] = useState<string | null>(null);

  // Load documents from Firestore when user logs in
  useEffect(() => {
    if (currentUser) {
      const loadDocs = async () => {
        try {
          setDbError(null);
          const docs = await getUserDocuments(currentUser.uid);
          setDocuments(docs);
        } catch (error: any) {
          console.error("Error loading documents:", error);
          setDbError(`Error al cargar documentos: ${error.message || 'Error desconocido'}. ¿Creaste la base de datos en Firebase Console?`);
        }
      };
      loadDocs();
    } else {
      setDocuments([]);
    }
  }, [currentUser]);

  // Save document to Firestore when it completes
  useEffect(() => {
    if (!currentUser) return;

    const completedDocs = documents.filter(d => d.status === 'completed');
    completedDocs.forEach(doc => {
      saveDocument(currentUser.uid, doc).catch(err => {
        console.error("Error auto-saving document:", err);
        setDbError(`Error al guardar documento: ${err.message}`);
      });
    });
  }, [documents, currentUser]);


  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      // On mobile, default to collapsed (hidden)
      if (mobile) {
        setIsSidebarCollapsed(true);
      } else {
        setIsSidebarCollapsed(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isChatExpanded, setIsChatExpanded] = useState(false);

  useEffect(() => {
    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY! });
      const chatSession = ai.chats.create({
        model: 'gemini-2.0-flash',
        history: [
          { role: 'user', parts: [{ text: "Hola, sos Julia, mi compañera de estudio virtual. Sos amable, motivadora y experta en explicar temas complejos de forma sencilla. Tu objetivo es ayudarme a estudiar y mantenerme enfocado." }] },
          { role: 'model', parts: [{ text: "¡Hola! Soy Julia, tu compañera de estudio. Estoy acá para ayudarte a entender lo que necesites y a que disfrutes aprendiendo. ¡Vamos con todo!" }] },
        ],
      });
      setChat(chatSession);
    } catch (error) {
      console.error("Error initializing chat:", error);
      setChatError("No se pudo iniciar el chat con Julia.");
    }
  }, []);

  const handleStartGeneration = async (type: DocumentType, payload: any) => {
    if (!currentUser) return;

    const docId = `doc-${Date.now()}`;

    const computeBaseTitle = (t: DocumentType, p: any) => {
      switch (t) {
        case 'exam-solution':
          return `Solución - ${p?.file?.name ?? 'Documento'}`;
        case 'study-guide':
          return `Guía sobre ${p?.topics ?? 'Apuntes'}`;
        case 'flashcards':
          return `Flashcards de ${p?.topics ?? 'Apuntes'}`;
        case 'quiz':
          return `Quiz de ${p?.topics ?? 'Apuntes'}`;
        case 'mind-map':
          return `Mapa Mental de ${p?.topics ?? 'Apuntes'}`;
        default:
          return 'Documento';
      }
    };

    const baseTitle = computeBaseTitle(type, payload);

    const newDoc: GeneratedDocument = {
      id: docId,
      type,
      title: baseTitle,
      status: 'generating',
      content: null,
      timestamp: Date.now(),
    };
    setDocuments(prev => [newDoc, ...prev]);

    try {
      let result: GeneratedContent = {};
      let finalTitle = baseTitle;

      if (type === 'exam-solution') {
        if (!payload?.file) throw new Error('No se proporcionó archivo para generar la solución.');
        const res = await geminiService.generateSolutionFromGemini(payload.file, true, true);
        const titleMatch = res.latex.match(/\\title\{([^}]+)\}/);
        if (titleMatch && titleMatch[1]) finalTitle = titleMatch[1].replace(/\\\\.*/, '').trim();
        result = { latex: res.latex, html: res.html };

      } else if (type === 'study-guide') {
        const res = await geminiService.generateStudyGuideFromGemini(payload?.topics ?? '', payload?.files ?? []);
        const titleMatch = res.latex.match(/\\title\{([^}]+)\}/);
        if (titleMatch && titleMatch[1]) finalTitle = titleMatch[1].replace(/\\\\.*/, '').trim();
        result = { latex: res.latex, html: res.html };

      } else if (type === 'flashcards') {
        result.flashcards = await geminiService.generateFlashcardsFromGemini(payload?.topics ?? '', payload?.files ?? []);

      } else if (type === 'quiz') {
        const opts = payload?.options ?? {};
        result.quiz = await geminiService.generateQuizFromGemini(
          payload?.topics ?? '',
          payload?.files ?? [],
          opts.numberOfQuestions ?? 5,
          opts.difficulty ?? 'Intermedio',
          opts.countMode ?? 'perTopic',
          opts.theoryPracticeBalance ?? 50
        );

      } else if (type === 'mind-map') {
        result.mindMap = await geminiService.generateMindMapFromGemini(payload?.topics ?? '', payload?.files ?? []);
      }

      const completedDoc = { ...newDoc, status: 'completed' as const, content: result, title: finalTitle };
      setDocuments(prev => prev.map(d => d.id === docId ? completedDoc : d));
      setActiveDocumentId(docId);

      // Save to Firestore immediately upon completion
      await saveDocument(currentUser.uid, completedDoc);

    } catch (err: any) {
      setDocuments(prev => prev.map(d => d.id === docId ? { ...d, status: 'error', error: err.message || String(err) } : d));
      console.error('Generation failed:', type, payload, err);
    }
  };

  const handleSaveAll = () => {
    // Deprecated: Auto-save is now enabled via Firestore
    alert("Tus documentos se guardan automáticamente en la nube.");
  };

  const handleLoad = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const loadedDocs = JSON.parse(content) as GeneratedDocument[];

        if (Array.isArray(loadedDocs)) {
          // Filter out invalid docs if necessary
          const validDocs = loadedDocs.filter(d => d.id && d.type && d.title);

          setDocuments(prev => {
            // Merge avoiding duplicates by ID
            const existingIds = new Set(prev.map(d => d.id));
            const newDocs = validDocs.filter(d => !existingIds.has(d.id));
            return [...newDocs, ...prev];
          });

          // Save imported docs to Firestore
          if (currentUser) {
            for (const doc of validDocs) {
              await saveDocument(currentUser.uid, doc);
            }
            alert(`Se importaron ${validDocs.length} documentos y se guardaron en la nube.`);
          }
        }
      } catch (error) {
        console.error("Error parsing file:", error);
        alert("Error al leer el archivo. Asegúrate de que sea un JSON válido.");
      }
    };
    reader.readAsText(file);
  };


  const handleStart = () => setAppState('mode-selection');
  const handleResetToWelcome = () => { setAppState('welcome'); setActiveDocumentId(null); } // Don't clear documents on reset
  const handleBackToModeSelection = () => setAppState('mode-selection');
  const handleBackToLearningIntro = () => setAppState('learning-techniques-intro');

  const renderContent = () => {
    switch (appState) {
      case 'welcome':
        return <WelcomeScreen onStart={handleStart} />;
      case 'mode-selection':
        return <ModeSelectionScreen onSelectExamSolver={() => setAppState('exam-solver')} onSelectStudyGuide={() => setAppState('study-guide')} onSelectLearningTechniques={() => setAppState('learning-techniques-intro')} onBack={handleResetToWelcome} />;
      case 'exam-solver':
        return <MainInterface onReset={handleBackToModeSelection} onStartGeneration={handleStartGeneration} />;
      case 'study-guide':
        return <StudyGuideGenerator onBack={handleBackToModeSelection} onStartGeneration={handleStartGeneration} />;
      case 'learning-techniques-intro':
        return <LearningTechniquesIntro onBack={handleBackToModeSelection} onSelectFlashcards={() => setAppState('flashcard-generator')} onSelectQuiz={() => setAppState('quiz-generator')} onSelectMindmap={() => setAppState('mind-map-generator')} />;
      case 'flashcard-generator':
        return <FlashcardGenerator onBack={handleBackToLearningIntro} onStartGeneration={handleStartGeneration} />;
      case 'quiz-generator':
        return <QuizGenerator onBack={handleBackToLearningIntro} onStartGeneration={handleStartGeneration} />;
      case 'mind-map-generator':
        return <MindmapGenerator onBack={handleBackToLearningIntro} onStartGeneration={handleStartGeneration} />;
      default:
        return <WelcomeScreen onStart={handleStart} />;
    }
  };

  const activeDocument = documents.find(d => d.id === activeDocumentId) || null;

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">Cargando...</div>;
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <div className="grid min-h-screen overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-900 text-slate-100 selection:bg-fuchsia-500 selection:text-white">
      <div className="[grid-area:1/1] blob-bg relative overflow-hidden z-0">
        <div className="absolute w-96 h-96 bg-fuchsia-500 rounded-full opacity-20 -top-20 -left-20" style={{ animation: 'blob-spin 45s linear infinite' }}></div>
        <div className="absolute w-[30rem] h-[30rem] bg-sky-500 rounded-full opacity-20 bottom-0 -right-20" style={{ animation: 'blob-spin 45s linear infinite', animationDelay: '10s' }}></div>
      </div>

      <div className="[grid-area:1/1] relative z-10 flex w-full h-screen overflow-hidden">
        {appState !== 'welcome' && (
          <>
            {/* Mobile Sidebar Overlay */}
            {isMobile && !isSidebarCollapsed && (
              <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                onClick={() => setIsSidebarCollapsed(true)}
              />
            )}

            <ContentSidebar
              documents={documents}
              onSelectDocument={setActiveDocumentId}
              onDelete={deleteDocument} // Fix: Pass onDelete prop correctly
              onOpenChat={() => setIsChatExpanded(true)}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
              isMobile={isMobile}
            />
          </>
        )}
        <main className="flex-grow flex flex-col h-full overflow-y-auto relative">
          {/* Header with Hamburger (Mobile) and Ad Banner */}
          <div className="w-full px-4 pt-4 flex flex-col gap-4">
            {isMobile && appState !== 'welcome' && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsSidebarCollapsed(false)}
                  className="p-2 rounded-xl bg-slate-800/50 text-sky-400 border border-slate-700/50 hover:bg-slate-700/50 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <span className="font-bold text-slate-200">Menú</span>
              </div>
            )}
            <AdBanner slotId="TOP_BANNER_SLOT_ID" />
          </div>

          {dbError && (
            <div className="mx-6 mt-4 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-200 animate-pulse">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              <span>{dbError}</span>
            </div>
          )}

          {renderContent()}

          {/* Ad Banner at the bottom */}
          <div className="w-full px-4 mt-auto">
            <AdBanner slotId="BOTTOM_BANNER_SLOT_ID" />
          </div>
        </main>

        {isChatExpanded && <div className="chat-overlay" onClick={() => setIsChatExpanded(false)}></div>}
        {isChatExpanded && (
          <ExpandedChatPanel
            onClose={() => setIsChatExpanded(false)}
            chatSession={chat}
            messages={messages}
            setMessages={setMessages}
            isLoading={isChatLoading}
            setIsLoading={setIsChatLoading}
            error={chatError}
            setError={setChatError}
          />
        )}
      </div>

      <ContentViewer document={activeDocument} onClose={() => setActiveDocumentId(null)} />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
