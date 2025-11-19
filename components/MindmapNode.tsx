import React, { useRef, useLayoutEffect, useState, useCallback } from 'react';
import { MindMapNode as MindMapNodeData } from '../services/geminiService';

interface MindmapNodeProps {
  node: MindMapNodeData;
  isRoot?: boolean;
}

const MindmapNode: React.FC<MindmapNodeProps> = ({ node, isRoot = false }) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  const childrenRef = useRef<HTMLUListElement>(null);
  const [connectors, setConnectors] = useState<React.ReactNode[]>([]);
  const [isExpanded, setIsExpanded] = useState(isRoot);

  const calculateConnectors = useCallback(() => {
    const parentNodeEl = nodeRef.current;
    const childrenContainerEl = childrenRef.current;

    if (!parentNodeEl || !childrenContainerEl || !node.children || !isExpanded) {
      setConnectors([]);
      return;
    }

    const newConnectors: React.ReactNode[] = [];
    const parentRect = parentNodeEl.getBoundingClientRect();
    const childrenContainerRect = childrenContainerEl.getBoundingClientRect();

    Array.from(childrenContainerEl.children).forEach((childLi, index) => {
        if (childLi instanceof HTMLElement) {
            const childRect = childLi.getBoundingClientRect();
            
            // Calculate coordinates relative to the SVG container (childrenContainerEl)
            const fromX = parentRect.right - childrenContainerRect.left;
            const fromY = (parentRect.top + parentRect.height / 2) - childrenContainerRect.top;
            
            const toX = childRect.left - childrenContainerRect.left;
            const toY = (childRect.top + childRect.height / 2) - childrenContainerRect.top;

            const path = `M ${fromX},${fromY} C ${fromX + 60},${fromY} ${toX - 60},${toY} ${toX},${toY}`;
            
            newConnectors.push(
              <path key={index} d={path} stroke="#475569" strokeWidth="2" fill="none" />
            );
        }
    });

    setConnectors(newConnectors);
  }, [node.children, isExpanded]);

  useLayoutEffect(() => {
    const timerId = setTimeout(calculateConnectors, 50);
    window.addEventListener('resize', calculateConnectors);
    
    return () => {
      clearTimeout(timerId);
      window.removeEventListener('resize', calculateConnectors);
    };
  }, [calculateConnectors, isExpanded]);

  const hasChildren = node.children && node.children.length > 0;

  return (
    <li className="flex items-center my-2 relative">
      <div ref={nodeRef} className={`mindmap-node-ui ${isRoot ? 'is-root' : ''}`}>
        <div className="flex-grow" dangerouslySetInnerHTML={{ __html: node.name }} />
        {hasChildren && (
            <button 
              onClick={() => setIsExpanded(prev => !prev)} 
              className={`mindmap-toggle-btn ${isExpanded ? 'is-expanded' : ''}`}
              aria-label={isExpanded ? 'Colapsar rama' : 'Expandir rama'}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            </button>
        )}
      </div>

      {hasChildren && isExpanded && (
        <div className="relative pl-24">
            <svg className="absolute top-0 left-0 w-full h-full -z-10 overflow-visible" aria-hidden="true">
              {connectors}
            </svg>
            <ul ref={childrenRef} className="flex flex-col justify-center gap-2 py-1">
                {node.children.map((childNode, index) => (
                    childNode && <MindmapNode key={index} node={childNode} />
                ))}
            </ul>
        </div>
      )}
    </li>
  );
};

export default MindmapNode;