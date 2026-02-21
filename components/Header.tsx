
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="w-full max-w-5xl mx-auto text-center">
      <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-300 py-2">
        Smile Creator AI
      </h1>
      <p className="text-slate-400 mt-2 text-lg">
        Visualize your perfect smile with the power of AI.
      </p>
    </header>
  );
};
