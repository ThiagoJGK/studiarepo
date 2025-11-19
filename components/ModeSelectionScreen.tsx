import React from 'react';

interface ModeSelectionScreenProps {
  onSelectExamSolver: () => void;
  onSelectStudyGuide: () => void;
  onSelectLearningTechniques: () => void;
  onBack: () => void;
}

const SolverIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const StudyGuideIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-fuchsia-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
);

const BrainIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-amber-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.871 14.85c.316.316.643.621.98.913.336.291.683.57 1.037.834.425.318.868.618 1.32.895.842.52 1.7.99 2.569 1.418.814.403 1.637.755 2.463 1.05a8.217 8.217 0 002.51-.013c.849-.283 1.69-.619 2.498-1.002.82-.389 1.62-.832 2.378-1.33.722-.477 1.405-.995 2.03-1.554.624-.558 1.18-1.16 1.66-1.798M9 12a3 3 0 11-6 0 3 3 0 016 0zm12 0a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 14.85c.348-.12.687-.253 1.018-.399a.95.95 0 011.05.218c.288.287.356.711.164 1.06-.216.4-.52 1.033-.6 1.332a.75.75 0 01-1.344 0c-.08-.299-.384-.932-.6-1.332a.952.952 0 01.164-1.06.948.948 0 011.05-.218zM12 21.75V19.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.325 10.875c.23-.299.47-.588.718-.867.248-.28.504-.55.768-.81.264-.26.536-.509.81-.747.275-.238.558-.465.845-.68.3-.224.604-.436.912-.63a9.76 9.76 0 011.83-1.01A9.76 9.76 0 0112 4.5c.616 0 1.23.08 1.83.239.6.158 1.18.375 1.742.642.308.194.612.406.912.63.287.215.57.442.845.68.274.238.546.487.81.747.264.26.52.53.768.81.248.28.488.568.718.867" />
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