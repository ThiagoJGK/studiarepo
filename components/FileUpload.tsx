import React, { useCallback, useRef } from 'react';

interface FileUploadProps {
  onFileSelect: (file: File | null) => void;
  selectedFile: File | null;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, selectedFile }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    onFileSelect(file);
    // Reset the input value so that the user can re-select the same file if they want to.
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }, [onFileSelect]);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/png, image/jpeg, image/webp, application/pdf"
        className="hidden"
        id="file-upload-input"
        aria-label="Entrada para subir archivo"
      />
      <button
        type="button"
        onClick={handleButtonClick}
        className="btn btn-secondary w-full text-md font-semibold"
      >
        {selectedFile ? `Seleccionado: ${selectedFile.name}` : "Elegir Archivo de Examen (Imagen/PDF)"}
      </button>
      <p className="text-xs text-slate-500 mt-3">Soportados: PNG, JPG, WEBP, PDF. Máx 10MB.</p>
    </div>
  );
};