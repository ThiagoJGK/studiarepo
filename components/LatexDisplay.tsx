


import React, { useState } from 'react';
import { LatexPreview } from './LatexPreview';

interface LatexDisplayProps {
  htmlPreview: string;
}

export const LatexDisplay: React.FC<LatexDisplayProps> = ({ htmlPreview }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!htmlPreview) {
    return <p className="text-slate-400 text-center py-10">La solución aparecerá acá una vez generada...</p>;
  }
  
  const handleToggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Centered Title */}
      <h3 className="text-xl font-bold text-sky-300 mb-4 text-center">Vista previa (simulada)</h3>

      {/* Direct rendering of the preview */}
      <div className="flex-grow">
          <LatexPreview 
              htmlContent={htmlPreview} 
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
          />
          {!isFullscreen && (
              <p className="text-xs text-slate-500 mt-3 text-center">Esta es una previsualización generada por IA. Para la versión final, compilá el código LaTeX descargado.</p>
          )}
      </div>
    </div>
  );
};
