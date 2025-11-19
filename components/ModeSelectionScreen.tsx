import React from 'react';

interface ModeSelectionScreenProps {
  onSelectExamSolver: () => void;
  onSelectStudyGuide: () => void;
  onSelectLearningTechniques: () => void;
  onBack: () => void;
}

const SolverIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M9 15l2 2 4-4" />
  </svg>
);

const StudyGuideIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-fuchsia-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

const BrainIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
  </svg>
);


export const ModeSelectionScreen: React.FC<ModeSelectionScreenProps> = ({ onSelectExamSolver, onSelectStudyGuide, onSelectLearningTechniques, onBack }) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-4 flex-grow fade-in-up-anim">
      <div className="w-full max-w-6xl glass-panel rounded-3xl p-8 md:p-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-fuchsia-400 mb-3">
            ¿Qué querés hacer?
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Elegí una de las herramientas de Studia para potenciar tu estudio.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Option 1: Exam Solver */}
          <button
            onClick={onSelectExamSolver}
            className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-8 text-center transition-all duration-300 hover:bg-slate-700/50 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-sky-500/50"
          >
            <SolverIcon />
            <h2 className="text-2xl font-bold text-sky-300 mb-2">Resolver un Examen</h2>
            <p className="text-slate-300">
              Subí una imagen o PDF de un examen y obtené una solución completa y didáctica en formato LaTeX.
            </p>
          </button>

          {/* Option 2: Study Guide Generator */}
          <button
            onClick={onSelectStudyGuide}
            className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-8 text-center transition-all duration-300 hover:bg-slate-700/50 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-fuchsia-500/50"
          >
            <StudyGuideIcon />
            <h2 className="text-2xl font-bold text-fuchsia-300 mb-2">Crear Guía de Estudio</h2>
            <p className="text-slate-300">
              Ingresá una lista de temas y la IA generará una guía de estudio detallada para que te prepares.
            </p>
          </button>

          {/* Option 3: Learning Techniques */}
          <div className="relative">
            <button
              onClick={onSelectLearningTechniques}
              className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-8 text-center transition-all duration-300 hover:bg-slate-700/50 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-amber-500/50 w-full h-full"
            >
              <BrainIcon />
              <h2 className="text-2xl font-bold text-amber-300 mb-2">Herramientas de Estudio IA</h2>
              <p className="text-slate-300">
                Creá flashcards, quizzes y mapas mentales a partir de tus apuntes para potenciar tu aprendizaje.
              </p>
            </button>
            <span className="feature-badge badge-new">Nuevo</span>
          </div>
        </div>
      </div>

      <div className="mt-16 text-center">
        <button
          onClick={onBack}
          className="btn btn-secondary"
        >
          &larr; Volver al Inicio
        </button>
      </div>
    </div>
  );
};