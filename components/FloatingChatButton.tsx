
import React, { useState, useRef, useEffect, useCallback } from 'react';

interface FloatingChatButtonProps {
  onClick: () => void;
}

export const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({ onClick }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ x: window.innerWidth - 80, y: window.innerHeight - 80 });
  const [isDragging, setIsDragging] = useState(false);
  const dragInfo = useRef({ offsetX: 0, offsetY: 0, hasDragged: false });

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!buttonRef.current) return;
    
    setIsDragging(true);
    const rect = buttonRef.current.getBoundingClientRect();
    dragInfo.current = {
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      hasDragged: false,
    };
    document.body.style.userSelect = 'none';
  }, []);

  const handleClick = useCallback(() => {
    if (!dragInfo.current.hasDragged) {
      onClick();
    }
  }, [onClick]);
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging || !buttonRef.current) return;

        if (!dragInfo.current.hasDragged) {
            const initialX = position.x + dragInfo.current.offsetX;
            const initialY = position.y + dragInfo.current.offsetY;
            if (Math.hypot(e.clientX - initialX, e.clientY - initialY) > 5) {
                dragInfo.current.hasDragged = true;
            }
        }
        
        const buttonWidth = buttonRef.current.offsetWidth;
        const buttonHeight = buttonRef.current.offsetHeight;
        const margin = 24;

        let newX = e.clientX - dragInfo.current.offsetX;
        let newY = e.clientY - dragInfo.current.offsetY;

        newX = Math.max(margin, Math.min(newX, window.innerWidth - buttonWidth - margin));
        newY = Math.max(margin, Math.min(newY, window.innerHeight - buttonHeight - margin));

        setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
        document.body.style.userSelect = '';
        
        if (dragInfo.current.hasDragged && buttonRef.current) {
            const windowWidth = window.innerWidth;
            const buttonWidth = buttonRef.current.offsetWidth;
            const snapMargin = 24;
            
            const finalX = (position.x + buttonWidth / 2 < windowWidth / 2)
                ? snapMargin
                : windowWidth - buttonWidth - snapMargin;

            setPosition(prev => ({ x: finalX, y: prev.y }));
        }
      }
    };

    const handleResize = () => {
        if (!buttonRef.current) return;
        const windowWidth = window.innerWidth;
        const buttonWidth = buttonRef.current.offsetWidth;
        const snapMargin = 24;
        
        setPosition(prevPos => {
            const wasOnRightSide = prevPos.x > (windowWidth / 2);
            return {
                x: wasOnRightSide ? windowWidth - buttonWidth - snapMargin : snapMargin,
                y: Math.min(prevPos.y, window.innerHeight - buttonRef.current!.offsetHeight - snapMargin)
            }
        });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', handleResize);
    };
  }, [isDragging, position]);
  
  return (
    <button
      ref={buttonRef}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className="fixed z-40 w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-sky-600 text-white flex items-center justify-center text-3xl font-bold shadow-2xl cursor-grab active:cursor-grabbing focus:outline-none focus:ring-4 focus:ring-sky-400/50"
      style={{ 
        left: `${position.x}px`, 
        top: `${position.y}px`,
        transition: isDragging ? 'transform 0.2s ease-out' : 'left 0.4s cubic-bezier(0.22, 1, 0.36, 1), top 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.2s ease-out',
        transform: isDragging ? 'scale(1.1)' : 'scale(1)',
      }}
      aria-label="Abrir chat con Julia"
      title="Chatear con Julia"
    >
      J
    </button>
  );
};
