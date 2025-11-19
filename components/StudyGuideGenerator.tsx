import React, { useState, useCallback } from 'react';
import { ErrorMessage } from './ErrorMessage';
import { GeneratorInput } from './GeneratorInput';
import { DocumentType } from '../App';

interface StudyGuideGeneratorProps {
    onBack: () => void;
    onStartGeneration: (type: DocumentType, payload: any) => void;
}

export const StudyGuideGenerator: React.FC<StudyGuideGeneratorProps> = ({ onBack, onStartGeneration }) => {
  const [topics, setTopics] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);


  const handleSubmit = async () => {
    if (!topics.trim() && selectedFiles.length === 0) {
      setError("Por favor, ingresá al menos un tema o subí un archivo para estudiar.");
      return;
    }
    setError(null);
    onStartGeneration('study-guide', { topics, files: selectedFiles });
    // Reset inputs after starting
    setTopics('');
    setSelectedFiles([]);
  };

  return (
     <div className="flex-grow flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-xl glass-panel rounded-3xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold mb-2 text-fuchsia-300">Generador de Guía de Estudio</h2>
            <p className="text-slate-400 mb-8 text-lg">Subí tus apuntes en PDF o escribí los temas manualmente. La guía aparecerá en la barra lateral cuando esté lista.</p>
            
            {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

            <div className="space-y-4">
                <GeneratorInput
                textValue={topics}
                onTextChange={setTopics}
                files={selectedFiles}
                onFilesChange={setSelectedFiles}
                placeholder="Ej: Derivadas, Integrales por partes, Teorema de Rolle, Límites..."
                colorClass="fuchsia"
                onError={setError}
                />

                <p className="text-xs text-slate-500 pt-2">Límite: hasta 50 páginas o 15MB. Los archivos más grandes pueden tardar más en procesarse.</p>
                
                { (topics.trim() || selectedFiles.length > 0) &&
                    <div className="pt-4">
                        <button
                            onClick={handleSubmit}
                            className="btn btn-primary w-full text-lg fade-in-button-animation"
                            aria-live="polite"
                        >
                            Generar Guía de Estudio
                        </button>
                    </div>
                }
            </div>
            <div className="mt-8">
                <button onClick={onBack} className="text-slate-400 hover:text-sky-300 transition-colors text-sm">
                    &larr; Volver a la selección de modo
                </button>
            </div>
        </div>
    </div>
  );
};