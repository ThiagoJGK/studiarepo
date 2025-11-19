

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface LatexPreviewProps {
  htmlContent: string;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

// Declaring the function from the auto-render script for TypeScript
declare var renderMathInElement: any;


// SVG Icons as components for clarity and reusability
const ExpandIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
  </svg>
);

const ShrinkIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
  </svg>
);

// Define styles in a single place for consistency
const contentWrapperStyle = `
  .latex-content-wrapper {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
    line-height: 1.7;
    /* Color is now handled by the inline styles from the AI */
  }
  .latex-content-wrapper img,
  .latex-content-wrapper svg,
  .latex-content-wrapper video {
    max-width: 100%;
    height: auto;
  }
`;

const KatexRenderComponent: React.FC<{ htmlContent: string }> = ({ htmlContent }) => {
    const contentRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        if (contentRef.current) {
            // Step 1: Set the inner HTML from the AI's response
            contentRef.current.innerHTML = htmlContent;

            // Step 2: Check if the auto-render function is available and run it
            if (typeof renderMathInElement === 'function') {
                renderMathInElement(contentRef.current, {
                    delimiters: [
                        {left: "$$", right: "$$", display: true},
                        {left: "$", right: "$", display: false},
                        {left: "\\(", right: "\\)", display: false},
                        {left: "\\[", right: "\\]", display: true}
                    ],
                    throwOnError: false
                });
            }
        }
    }, [htmlContent]);

    return <div ref={contentRef} className="latex-content-wrapper" />;
};


export const LatexPreview: React.FC<LatexPreviewProps> = ({ htmlContent, isFullscreen, onToggleFullscreen }) => {
  
  // --- Fullscreen Mode using React Portal ---
  if (isFullscreen) {
    return createPortal(
      <div 
        className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm overflow-y-auto p-6 sm:p-8"
        role="dialog"
        aria-modal="true"
      >
        <style>{contentWrapperStyle}</style>
        <button 
          onClick={onToggleFullscreen} 
          className="fixed top-4 right-4 z-20 p-2 rounded-full bg-slate-700/60 hover:bg-slate-600/80 text-slate-300 hover:text-white transition-all"
          aria-label="Salir de pantalla completa"
          title="Salir de pantalla completa"
        >
          <ShrinkIcon className="w-6 h-6" /> 
        </button>

        <div className="max-w-4xl mx-auto">
          <KatexRenderComponent htmlContent={htmlContent} />
        </div>
      </div>,
      document.body
    );
  }

  // --- Normal (Card) Mode ---
  return (
    <div className="relative border border-slate-700 rounded-2xl shadow-inner max-h-[60vh] min-h-[300px] flex flex-col">
      <style>{contentWrapperStyle}</style>
      
      <button 
        onClick={onToggleFullscreen} 
        className="absolute top-3 right-3 z-10 p-2 rounded-full bg-slate-700/50 hover:bg-slate-600/70 text-slate-300 hover:text-white transition-all"
        aria-label="Ver en pantalla completa"
        title="Ver en pantalla completa"
      >
        <ExpandIcon className="w-5 h-5" />
      </button>

      <div className="flex-grow overflow-auto p-6">
         <KatexRenderComponent htmlContent={htmlContent} />
      </div>
    </div>
  );
};