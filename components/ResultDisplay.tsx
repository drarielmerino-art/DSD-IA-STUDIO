import React from 'react';
import { ImageComparator } from './ImageComparator';

interface ResultDisplayProps {
  beforeImage: string | null;
  afterImage: string | null;
  videoUrl: string | null;
}

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ beforeImage, afterImage, videoUrl }) => {
  return (
    <div className="w-full flex flex-col items-center gap-8">
      {videoUrl && (
        <div className="w-full max-w-sm bg-black rounded-xl overflow-hidden shadow-2xl shadow-blue-500/20 border border-slate-700">
           <h2 className="text-center p-3 bg-slate-800 font-semibold text-lg">Video de Sonrisa IA</h2>
           <div className="relative">
              <video src={videoUrl} controls autoPlay loop className="w-full aspect-[9/16]" />
              <div className="absolute bottom-4 right-4 bg-black/50 text-white/70 text-xs font-bold p-2 rounded-md pointer-events-none">
                AM Estética Dental
              </div>
           </div>
        </div>
      )}
      <div className="w-full max-w-3xl flex flex-col items-center">
        {afterImage && beforeImage ? (
          <>
            <div className="w-full max-w-2xl flex flex-row justify-between items-center mb-2 px-1">
                <div className="flex flex-col items-start">
                  <span className="text-xs uppercase tracking-widest text-slate-400 font-bold">Before</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-xs uppercase tracking-widest text-teal-300 font-bold">After</span>
                </div>
            </div>
            <ImageComparator beforeImage={beforeImage} afterImage={afterImage} orientation="horizontal" />
          </>
        ) : (
          beforeImage && (
            <div className="w-full max-w-2xl">
              <h2 className="text-center font-semibold text-xl mb-3 text-slate-400">Your Photo</h2>
              <img src={beforeImage} alt="Before" className="rounded-xl w-full shadow-lg border border-slate-700" />
            </div>
          )
        )}
      </div>
    </div>
  );
};