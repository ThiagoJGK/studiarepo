import React, { useState, useCallback, useRef } from 'react';
import { FileUpload } from './FileUpload';
import { ErrorMessage } from './ErrorMessage';
import { DocumentType } from '../App';

interface MainInterfaceProps {
    onReset: () => void;
    onStartGeneration: (type: DocumentType, payload: any) => void;
}

export const MainInterface: React.FC<MainInterfaceProps> = ({ onReset, onStartGeneration }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragCounter = useRef(0);

  const handleFileSelect = useCallback((file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      return;
    }
  
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError(`Tipo de archivo no soportado: ${file.type}. Por favor, subí una imagen (PNG, JPEG, WEBP) o PDF.`);
      setSelectedFile(null);
      return;
    }
  
    const maxSizeInBytes = 15 * 1024 * 1024; // 15MB
    if (file.size > maxSizeInBytes) {
      setError(`El archivo es demasiado grande (máx. ${maxSizeInBytes / (1024 * 1024)}MB). Por favor, subí un archivo más chico.`);
      setSelectedFile(null);
      return;
    }
  
    setSelectedFile(file);
    setError(null);
  }, []);

  const handleSubmit = () => {
    if (!selectedFile) {
      setError("Por favor, seleccioná primero un archivo de examen.");
      return;
    }
    onStartGeneration('exam-solution', { file: selectedFile });
    setSelectedFile(null); // Reset input after starting generation
  };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current++;
      if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
        setIsDragging(true);
      }
    };
  
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current--;
      if (dragCounter.current === 0) {
        setIsDragging(false);
      }
    };
  
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
    };
  
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      dragCounter.current = 0;
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileSelect(e.dataTransfer.files[0]);
        e.dataTransfer.clearData();
      }
    };

  return (
    <div 
      className="flex-grow flex flex-col items-center justify-center p-4"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
       {isDragging && (
        <div className="drag-overlay">
          <div className="text-center p-8 border-2 border-dashed border-sky-400 rounded-2xl bg-slate-800/50">
            <h2 className="text-3xl font-bold text-sky-300">Soltá el archivo</h2>
            <p className="text-slate-400 mt-2">Soltá el archivo en cualquier lugar para cargarlo.</p>
          </div>
        </div>
      )}
        <div className="w-full max-w-lg glass-panel rounded-3xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold mb-2 text-sky-300">Resolver Examen</h2>
            <p className="text-slate-400 mb-8 text-lg">Subí tu examen y la IA generará una solución completa que aparecerá en la barra lateral.</p>
            
            {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

            <div className="space-y-4">
            <FileUpload onFileSelect={handleFileSelect} selectedFile={selectedFile} />

            {selectedFile && (
                <div className="pt-2">
                <button
                    onClick={handleSubmit}
                    className="btn btn-primary w-full text-lg fade-in-button-animation"
                    aria-live="polite"
                >
                    Generar Solución
                </button>
                </div>
            )}
            </div>
            <div className="mt-8">
                <button onClick={onReset} className="text-slate-400 hover:text-sky-300 transition-colors text-sm">
                    &larr; Volver a la selección de modo
                </button>
            </div>
        </div>
    </div>
  );
};