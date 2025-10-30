
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="text-center p-6 border-b border-gray-700/50">
      <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-teal-400 text-transparent bg-clip-text">
        AI Merch Mockup & Image Editor
      </h1>
      <p className="mt-2 text-lg text-gray-400 max-w-2xl mx-auto">
        Create professional product mockups, then refine them with simple text commands.
      </p>
    </header>
  );
};
