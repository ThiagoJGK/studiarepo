import React, { useState } from 'react';
import MindmapNode from './MindmapNode';
import { MindMapNode as MindMapNodeData } from '../services/geminiService';

interface MindmapDisplayProps {
  root: MindMapNodeData;
}

const MindmapDisplay: React.FC<MindmapDisplayProps> = ({ root }) => {
  const [scale, setScale] = useState(1);

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.1, 2));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.1, 0.3));

  return (
    <div className="w-full h-full relative overflow-auto">
      <div 
        className="inline-block p-8 transition-transform duration-300" 
        style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
      >
          <MindmapNode node={root} isRoot={true} />
      </div>

      <div className="mindmap-controls">
        <button onClick={handleZoomOut} className="btn btn-secondary !p-0 !w-10 !h-10" aria-label="Alejar zoom">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
        </button>
        <button onClick={handleZoomIn} className="btn btn-secondary !p-0 !w-10 !h-10" aria-label="Acercar zoom">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
        </button>
      </div>
    </div>
  );
};

export default MindmapDisplay;