
import React, { useState } from 'react';

interface WelcomeScreenProps {
  onStart: () => void;
}

const InfoModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
    <div className="glass-panel w-full max-w-md rounded-2xl p-8 text-center relative fade-in-up-anim" onClick={(e) => e.stopPropagation()}>
      <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-fuchsia-400 mb-4">¿Qué es Studia?</h3>
      <p className="text-slate-300 text-base leading-relaxed mb-6">
        Studia es tu nuevo compañero de estudio impulsado por inteligencia artificial. Es una plataforma diseñada para ofrecerte una forma de aprender más personalizada y eficiente.
      </p>
      <p className="text-slate-300 text-base leading-relaxed mb-6">
        En lugar de solo darte respuestas, Studia te guía para que entiendas los conceptos a fondo. Subí tus exámenes o apuntes, y el asistente te ayudará a resolverlos, te explicará los temas clave y conversará con vos para aclarar todas tus dudas.
      </p>
      <div className="bg-amber-900/40 border border-amber-600/50 text-amber-200 px-4 py-3 rounded-lg text-sm mb-6 text-left">
        <p><strong className="font-semibold">Modo Beta:</strong> Esta aplicación está en desarrollo activo. Podrías encontrar errores o resultados inesperados. ¡Tu feedback es muy valioso para nosotros!</p>
      </div>
      <p className="text-slate-400 text-sm mb-6">
        Podrás previsualizar la solución, copiar el código o abrirlo directamente en Overleaf para seguir trabajando.
      </p>
      <button
        onClick={onClose}
        className="btn btn-primary"
      >
        Entendido
      </button>
    </div>
  </div>
);

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  const [showModal, setShowModal] = useState(false);
  
  return (
    // Positioning and layering are now handled by the parent App component's grid layout.
    <div className="w-full flex flex-col p-4 flex-grow">
      
      {/* Main content is pushed to the center, taking up available space */}
      <main className="flex-grow w-full flex items-center justify-center">
        <div className="relative z-10 w-full max-w-lg text-center">
          <div className="glass-panel rounded-3xl p-8 md:p-12">
            <div className="fade-in-up-anim mb-3" style={{ animationDelay: '0.2s' }}>
                <div className="relative inline-block">
                    <h1 className="text-6xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-fuchsia-500">
                        Studia
                    </h1>
                    <span className="absolute top-0 -right-4 transform translate-x-full -rotate-12 text-sm font-bold bg-amber-400 text-amber-900 px-2.5 py-1 rounded-lg shadow-md select-none">BETA</span>
                </div>
            </div>
            
            <div className="mt-10 space-y-4">
               <div className="fade-in-up-anim" style={{ animationDelay: '0.4s' }}>
                  <button
                    onClick={onStart}
                    className="btn btn-primary w-full text-lg"
                  >
                    Comenzar
                  </button>
               </div>
               <div className="fade-in-up-anim" style={{ animationDelay: '0.6s' }}>
                  <button
                    onClick={() => setShowModal(true)}
                    className="btn btn-secondary w-full"
                  >
                    ¿Qué es Studia?
                  </button>
               </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer at the bottom of the screen */}
      <footer className="text-center p-6 text-slate-500 text-sm">
        <span>Studia (Beta) - Potenciado por Gemini AI & React.</span>
        <div className="mt-2">
            <a 
                href="https://wa.me/543446540109?text=Hola!%20Tengo%20una%20sugerencia%20o%20feedback%20sobre%20Studia."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sky-400 hover:text-sky-300 transition-colors"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01s-.521.074-.792.372c-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                <span>Enviar feedback al desarrollador</span>
            </a>
        </div>
      </footer>

      {showModal && <InfoModal onClose={() => setShowModal(false)} />}
    </div>
  );
};
