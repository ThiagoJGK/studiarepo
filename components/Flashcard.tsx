
import React, { useState } from 'react';

interface FlashcardProps {
  front: string;
  back: string;
  color: {
    bg: string;
    border: string;
  };
}

export const Flashcard: React.FC<FlashcardProps> = ({ front, back, color }) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const faceClasses = "absolute inset-0 w-full h-full flex flex-col items-center justify-center text-center p-4 rounded-2xl";
  
  // CSS properties for 3D effect
  const backfaceVisibilityStyle: React.CSSProperties = {
    WebkitBackfaceVisibility: 'hidden',
    backfaceVisibility: 'hidden',
  };

  return (
    <div
      className="w-full aspect-[3/4] cursor-pointer group"
      style={{ perspective: '1000px' }}
      onClick={() => setIsFlipped(!isFlipped)}
      role="button"
      tabIndex={0}
      aria-label={`Flashcard. Anverso: ${front}. Hacé clic para ver el reverso.`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setIsFlipped(!isFlipped); }}
    >
      <div 
        className="relative w-full h-full transition-transform duration-700 ease-in-out"
        style={{ 
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front of the card */}
        <div 
          className={`${faceClasses} ${color.bg} border ${color.border}`}
          style={backfaceVisibilityStyle}
        >
            <div className="text-lg font-semibold text-slate-200" dangerouslySetInnerHTML={{ __html: front }} />
        </div>
        
        {/* Back of the card */}
        <div 
          className={`${faceClasses} ${color.bg} border-2 ${color.border}`}
          style={{
            ...backfaceVisibilityStyle,
            transform: 'rotateY(180deg)',
          }}
        >
             <div className="text-base text-slate-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: back }} />
        </div>
      </div>
    </div>
  );
};