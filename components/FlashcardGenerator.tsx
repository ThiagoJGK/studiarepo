
import React, { useState, useCallback, useMemo } from 'react';
import { ErrorMessage } from './ErrorMessage';
import { Flashcard as FlashcardData } from '../services/geminiService';
import { Flashcard as FlashcardCard } from './Flashcard';
import { GeneratorInput } from './GeneratorInput';
import { DocumentType } from '../App';


interface FlashcardGeneratorProps {
    onBack: () => void;
    onStartGeneration: (type: DocumentType, payload: any) => void;
}

const colorPalette: { bg: string; border: string; text: string }[] = [
    { bg: 'bg-sky-800/70', border: 'border-sky-500/60', text: 'text-sky-300' },
    { bg: 'bg-emerald-800/70', border: 'border-emerald-500/60', text: 'text-emerald-300' },
    { bg: 'bg-violet-800/70', border: 'border-violet-500/60', text: 'text-violet-300' },
    { bg: 'bg-amber-800/70', border: 'border-amber-500/60', text: 'text-amber-300' },
    { bg: 'bg-rose-800/70', border: 'border-rose-500/60', text: 'text-rose-300' },
    { bg: 'bg-fuchsia-800/70', border: 'border-fuchsia-500/60', text: 'text-fuchsia-300' },
];

export const Flashcard: React.FC<{flashcards: FlashcardData[]}> = ({ flashcards }) => {
    const categoryColorMap = useMemo(() => {
        // FIX: Replaced spread syntax with `Array.from` to resolve a TypeScript type inference error
        // where `[...new Set()]` was being inferred as `unknown[]` instead of `string[]`.
        const uniqueCategories: string[] = Array.from(new Set(flashcards.map(f => f.category)));
        const newColorMap = new Map<string, typeof colorPalette[0]>();
        uniqueCategories.forEach((category, index) => {
            newColorMap.set(category, colorPalette[index % colorPalette.length]);
        });
        return newColorMap;
    }, [flashcards]);

    return (
        <div className="w-full max-w-5xl">
            {categoryColorMap.size > 0 && (
                <div className="text-center mb-8">
                    <p className="text-slate-400 mt-2">Tus flashcards están codificadas por color según su categoría:</p>
                    <div className="mt-4 flex flex-wrap justify-center items-center gap-x-4 gap-y-2">
                        {[...categoryColorMap.entries()].map(([category, color]) => (
                            <div key={category} className="flex items-center gap-2">
                                <span className={`w-3 h-3 rounded-full ${color.bg} border ${color.border}`}></span>
                                <span className={`text-sm font-medium ${color.text}`}>{category}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {flashcards.map((card, index) => {
                     const color = categoryColorMap.get(card.category) || colorPalette[0];
                     return <FlashcardCard key={index} front={card.front} back={card.back} color={{ bg: color.bg, border: color.border }} />
                })}
            </div>
        </div>
    );
};

export const FlashcardGenerator: React.FC<FlashcardGeneratorProps> = ({ onBack, onStartGeneration }) => {
  const [topics, setTopics] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleSubmit = async () => {
    if (!topics.trim() && selectedFiles.length === 0) {
      setError("Por favor, ingresá temas o subí un archivo para generar las flashcards.");
      return;
    }
    setError(null);
    onStartGeneration('flashcards', { topics, files: selectedFiles });
    setTopics('');
    setSelectedFiles([]);
  };

  return (
    <div className="flex-grow flex flex-col items-center justify-center p-4">
       <div className="w-full max-w-xl glass-panel rounded-3xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold mb-2 text-orange-300">Generador de Flashcards</h2>
            <p className="text-slate-400 mb-8 text-lg">Subí tus apuntes en PDF o escribí los temas para crear fichas de estudio. Las flashcards aparecerán en la barra lateral.</p>
            
            {error && <div className="mb-4"><ErrorMessage message={error}/></div>}
            
            <div className="space-y-4">
                <GeneratorInput
                textValue={topics}
                onTextChange={setTopics}
                files={selectedFiles}
                onFilesChange={setSelectedFiles}
                placeholder="Ej: Fotosíntesis, Ciclo de Krebs, Teoría celular..."
                colorClass="orange"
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
                            Generar Flashcards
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
