
import React from 'react';
import { AppStatus } from '../types';

interface LoaderProps {
  message: string;
  status: AppStatus;
}

export const Loader: React.FC<LoaderProps> = ({ message, status }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col justify-center items-center z-50">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-blue-400"></div>
      <p className="mt-6 text-xl text-slate-200 font-medium">{message}</p>
      {status === AppStatus.GeneratingVideo && (
         <p className="mt-2 text-sm text-slate-400 max-w-xs text-center">Video generation is a complex process and may take several minutes. Please don't close this window.</p>
      )}
       {status === AppStatus.Aligning && (
         <p className="mt-2 text-sm text-slate-400 max-w-xs text-center">Detecting pupilar line to straighten the photo.</p>
      )}
    </div>
  );
};
