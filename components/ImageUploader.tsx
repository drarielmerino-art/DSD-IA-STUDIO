
import React, { useCallback, useState } from 'react';
import { UploadIcon } from './Icons';

interface ImageUploaderProps {
  onImageUpload: (file: File) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageUpload(e.target.files[0]);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImageUpload(e.dataTransfer.files[0]);
    }
  }, [onImageUpload]);

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const baseClasses = "w-full max-w-2xl mx-auto flex flex-col justify-center items-center p-10 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 ease-in-out";
  const inactiveClasses = "border-slate-600 bg-slate-800/50 hover:border-blue-500 hover:bg-slate-800";
  const activeClasses = "border-blue-400 bg-blue-900/50 scale-105 shadow-2xl shadow-blue-500/20";
  
  return (
    <div className="w-full text-center">
        <input
            type="file"
            id="file-upload"
            className="hidden"
            accept="image/png, image/jpeg, image/webp"
            onChange={handleFileChange}
        />
        <label
            htmlFor="file-upload"
            className={`${baseClasses} ${isDragging ? activeClasses : inactiveClasses}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
        >
            <UploadIcon />
            <p className="mt-4 text-xl font-semibold text-slate-200">
              {isDragging ? 'Drop it here!' : 'Drag & drop a photo'}
            </p>
            <p className="text-slate-400">or click to browse</p>
            <p className="text-xs text-slate-500 mt-4">Supports: PNG, JPG, WEBP</p>
        </label>
    </div>
  );
};
