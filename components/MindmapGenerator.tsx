import React, { useState, useCallback } from 'react';
import { ErrorMessage } from './ErrorMessage';
import { GeneratorInput } from './GeneratorInput';
import { DocumentType } from '../App';

interface MindmapGeneratorProps {
    onBack: () => void;
    onStartGeneration: (type: DocumentType, payload: any) => void;
}

export const MindmapGenerator: React.FC<MindmapGeneratorProps> = ({ onBack, onStartGeneration }) => {
  const [topics, setTopics] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleSubmit = async () => {
    if (!topics.trim() && selectedFiles.length === 0) {
      setError("Por favor, ingresá un tema central o subí un archivo para generar el mapa mental.");
      return;
    }
    setError(null);
    onStartGeneration('mind-map', { topics, files: selectedFiles });
    setTopics('');
    setSelectedFiles([]);
  };

  return (
    <div className="flex-grow flex flex-col items-center justify-center p-4">
       <div className="w-full max-w-xl glass-panel rounded-3xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold mb-2 text-violet-300">Creador de Mapas Mentales</h2>
            <p className="text-slate-400 mb-8 text-lg">Subí tus apuntes o escribí un tema central para visualizar las conexiones. El mapa aparecerá en la barra lateral.</p>
            
            {error && <div className="mb-4"><ErrorMessage message={error}/></div>}
            
            <div className="space-y-4">
                <GeneratorInput
                textValue={topics}
                onTextChange={setTopics}
                files={selectedFiles}
                onFilesChange={setSelectedFiles}
                placeholder="Ej: El Sistema Solar, La Célula, Historia del Arte..."
                colorClass="violet"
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
                            Generar Mapa Mental
                        </button>
                    </div>
                }
            </div>
            <div className="mt-8">
                <button onClick={onBack} className="text-slate-400 hover:text-sky-300 transition-colors text-sm">
                    &larr; Volver a la selección de técnicas
                </button>
            </div>
        </div>
    </div>
  );
};