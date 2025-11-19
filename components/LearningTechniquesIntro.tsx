import React from 'react';

interface LearningTechniquesIntroProps {
  onBack: () => void;
  onSelectFlashcards: () => void;
  onSelectQuiz: () => void;
  onSelectMindmap: () => void;
}

const FlashcardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-orange-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-4.5l-1.5-1.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25z" />
    </svg>
);

const QuizIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-teal-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const MindmapIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-violet-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m0-15c-2.488 0-4.5 2.012-4.5 4.5s2.012 4.5 4.5 4.5 4.5-2.012 4.5-4.5S14.488 4.5 12 4.5zM12 12v9m-4-9c-2.488 0-4.5 2.012-4.5 4.5s2.012 4.5 4.5 4.5 4.5-2.012 4.5-4.5S10.488 12 8 12zm8 0c-2.488 0-4.5 2.012-4.5 4.5s2.012 4.5 4.5 4.5 4.5-2.012 4.5-4.5S18.488 12 16 12z"/>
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