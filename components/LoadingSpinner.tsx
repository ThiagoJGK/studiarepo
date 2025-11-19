
import React from 'react';

interface LoadingSpinnerProps {
  small?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ small = false }) => {
  const sizeClasses = small ? "w-6 h-6" : "w-12 h-12";
  const borderClasses = small ? "border-2" : "border-4";

  return (
    <div className={`inline-block ${sizeClasses} ${borderClasses} border-sky-500 border-t-transparent rounded-full animate-spin`} role="status">
      <span className="sr-only">Cargando...</span>
    </div>
  );
};