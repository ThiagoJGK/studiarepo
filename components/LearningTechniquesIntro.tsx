import React from 'react';

interface LearningTechniquesIntroProps {
  onBack: () => void;
  onSelectFlashcards: () => void;
  onSelectQuiz: () => void;
  onSelectMindmap: () => void;
}

const FlashcardIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-orange-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 6h20" />
    <path d="M6 10h12" />
    <path d="M10 14h4" />
    <rect x="4" y="2" width="16" height="20" rx="2" />
  </svg>
);

const QuizIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-teal-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

const MindmapIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-violet-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);


export const LearningTechniquesIntro: React.FC<LearningTechniquesIntroProps> = ({ onBack, onSelectFlashcards, onSelectQuiz, onSelectMindmap }) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-4 flex-grow fade-in-up-anim">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400 mb-3">
          Herramientas de Estudio con IA
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Generá material de estudio personalizado a partir de tus apuntes o temas. Flashcards, quizzes y más, creados en segundos.
        </p>
      </div>

      <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-8 px-4">

        {/* Option 1: Flashcard Generator */}
        <div className="relative">
          <button
            onClick={onSelectFlashcards}
            className="glass-panel p-8 text-center transition-all duration-300 hover:scale-105 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-orange-500/50 w-full h-full"
          >
            <FlashcardIcon />
            <h2 className="text-2xl font-bold text-orange-300 mb-2">Flashcards Inteligentes</h2>
            <p className="text-slate-300">
              Creá fichas de estudio (pregunta/respuesta) a partir de tus apuntes para memorizar conceptos clave.
            </p>
          </button>
          <span className="feature-badge badge-new">Nuevo</span>
        </div>

        {/* Option 2: Quiz Generator */}
        <div className="relative">
          <button
            onClick={onSelectQuiz}
            className="glass-panel p-8 text-center transition-all duration-300 hover:scale-105 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-teal-500/50 w-full h-full"
          >
            <QuizIcon />
            <h2 className="text-2xl font-bold text-teal-300 mb-2">Quizzes Autogenerados</h2>
            <p className="text-slate-300">
              Poné a prueba tus conocimientos con evaluaciones personalizadas de opción múltiple con feedback instantáneo.
            </p>
          </button>
          <span className="feature-badge badge-improved">Mejorado</span>
        </div>

        {/* Option 3: Mind Map Creator */}
        <div className="relative">
          <button
            onClick={onSelectMindmap}
            className="glass-panel p-8 text-center transition-all duration-300 hover:scale-105 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-violet-500/50 w-full h-full"
          >
            <MindmapIcon />
            <h2 className="text-2xl font-bold text-violet-300 mb-2">Creador de Mapas Mentales</h2>
            <p className="text-slate-300">
              Organizá ideas de forma visual para entender las conexiones entre temas complejos y mejorar la retención.
            </p>
          </button>
          <span className="feature-badge badge-new">Nuevo</span>
        </div>
      </div>

      <div className="mt-16">
        <button
          onClick={onBack}
          className="btn btn-secondary"
        >
          &larr; Volver a la selección de modo
        </button>
      </div>
    </div>
  );
};