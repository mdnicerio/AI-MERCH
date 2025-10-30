
import React from 'react';

interface ImageDisplayProps {
  generatedImage: string | null;
  loadingAction: 'generate' | 'edit' | null;
  error: string | null;
}

const Placeholder: React.FC = () => (
  <div className="text-center text-gray-500">
    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
    <p className="mt-4 text-lg font-semibold">Your mockup will appear here</p>
    <p className="text-sm">Complete the steps to generate your image.</p>
  </div>
);

const Loader: React.FC<{ action: 'generate' | 'edit' }> = ({ action }) => (
    <div className="flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-indigo-500"></div>
        <p className="mt-4 text-lg font-semibold text-indigo-400">
          {action === 'generate' ? 'Generating your masterpiece...' : 'Applying your edits...'}
        </p>
        <p className="text-sm text-gray-400">The AI is working its magic. This may take a moment.</p>
    </div>
);

export const ImageDisplay: React.FC<ImageDisplayProps> = ({ generatedImage, loadingAction, error }) => {
  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = 'ai-mockup.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  if (error) {
    return (
      <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-lg">
        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-8 w-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="font-semibold">An Error Occurred</p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (loadingAction) {
    return <Loader action={loadingAction} />;
  }

  if (generatedImage) {
    return (
      <div className="w-full flex flex-col items-center space-y-4">
        <div className="w-full aspect-square bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center">
          <img src={generatedImage} alt="Generated Mockup" className="max-w-full max-h-full object-contain" />
        </div>
        <button
          onClick={handleDownload}
          className="w-full sm:w-auto px-8 py-3 font-semibold bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200 flex items-center justify-center space-x-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
          <span>Export Image</span>
        </button>
      </div>
    );
  }

  return <Placeholder />;
};
