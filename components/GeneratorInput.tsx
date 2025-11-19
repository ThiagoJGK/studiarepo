
import React, { useCallback, useRef, useState } from 'react';

const ClipIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
    </svg>
);

const FileIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
);


interface GeneratorInputProps {
  textValue: string;
  onTextChange: (value: string) => void;
  
  files: File[];
  onFilesChange: (files: File[]) => void;

  placeholder: string;
  colorClass: 'fuchsia' | 'orange' | 'teal' | 'violet';
  onError: (message: string) => void;
}

export const GeneratorInput: React.FC<GeneratorInputProps> = ({ 
    textValue, onTextChange, files, onFilesChange, placeholder, colorClass, onError 
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const dragCounter = useRef(0);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileAdd = useCallback((newInputFiles: FileList | null) => {
        if (!newInputFiles) return;
        
        const newFilesArray = Array.from(newInputFiles);
        
        const validatedFiles = newFilesArray.filter(file => {
            if (files.some(existingFile => existingFile.name === file.name && existingFile.size === file.size)) {
                return false; // Evitar duplicados
            }
            if (file.type !== 'application/pdf') {
                onError("Por favor, seleccioná solo archivos PDF.");
                return false;
            }
            if (file.size > 15 * 1024 * 1024) { // 15MB
                onError(`El archivo "${file.name}" es demasiado grande (máx. 15MB).`);
                return false;
            }
            return true;
        });

        onFilesChange([...files, ...validatedFiles]);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }, [files, onFilesChange, onError]);

    const handleFileRemove = (indexToRemove: number) => {
        onFilesChange(files.filter((_, index) => index !== indexToRemove));
    };

    const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current++;
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            setIsDragging(true);
        }
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current--;
        if (dragCounter.current === 0) {
            setIsDragging(false);
        }
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        dragCounter.current = 0;
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileAdd(e.dataTransfer.files);
        }
    }, [handleFileAdd]);

    const colorStyles = {
        fuchsia: { ring: 'focus-within:ring-fuchsia-500', border: 'border-fuchsia-500', text: 'text-fuchsia-300' },
        orange: { ring: 'focus-within:ring-orange-500', border: 'border-orange-500', text: 'text-orange-300' },
        teal: { ring: 'focus-within:ring-teal-500', border: 'border-teal-500', text: 'text-teal-300' },
        violet: { ring: 'focus-within:ring-violet-500', border: 'border-violet-500', text: 'text-violet-300' },
    };
    const currentStyle = colorStyles[colorClass] || colorStyles.fuchsia;

    return (
        <div onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop} className="w-full">
            <div className={`relative bg-slate-800/50 border-2 border-slate-700 rounded-xl transition-all duration-300 ${currentStyle.ring} ${isDragging ? `${currentStyle.border} bg-slate-800/20` : ''}`}>
                <textarea
                    value={textValue}
                    onChange={(e) => onTextChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full bg-transparent p-4 pr-14 border-none focus:outline-none focus:ring-0 resize-none text-slate-200 placeholder-slate-500"
                    rows={5}
                    aria-label="Área de entrada principal"
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                    <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()} 
                        className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                        aria-label="Adjuntar archivos"
                        title="Adjuntar archivos PDF"
                    >
                        <ClipIcon />
                    </button>
                    <input ref={fileInputRef} type="file" multiple accept="application/pdf" className="hidden" onChange={(e) => handleFileAdd(e.target.files)} />
                </div>
                 {isDragging && (
                    <div className={`absolute inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center pointer-events-none rounded-xl border-2 border-dashed ${currentStyle.border}`}>
                        <p className={`font-semibold ${currentStyle.text}`}>Soltá tus archivos PDF</p>
                    </div>
                )}
            </div>
            {files.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2" aria-live="polite">
                    {files.map((file, index) => (
                        <div key={`${file.name}-${index}`} className="file-pill" title={file.name}>
                            <FileIcon className="w-4 h-4 text-sky-400 flex-shrink-0" />
                            <span className="truncate max-w-[200px]">{file.name}</span>
                            <button className="file-pill-remove" onClick={() => handleFileRemove(index)} aria-label={`Quitar archivo ${file.name}`}>
                                &times;
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
