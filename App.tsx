
import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { ImageDisplay } from './components/ImageDisplay';
import { generateMockup, editImage } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';

interface LogoFile {
  file: File;
  base64: string;
}

const App: React.FC = () => {
  const [logoFile, setLogoFile] = useState<LogoFile | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [editPrompt, setEditPrompt] = useState<string>('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<'generate' | 'edit' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLoading = !!actionLoading;

  const handleLogoSelect = async (file: File) => {
    try {
      const base64 = await fileToBase64(file);
      setLogoFile({ file, base64 });
      setError(null);
    } catch (err) {
      setError('Failed to read the logo file. Please try another image.');
      setLogoFile(null);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!logoFile || !prompt.trim()) {
      setError('Please upload a logo and provide a product description.');
      return;
    }

    setActionLoading('generate');
    setError(null);
    setGeneratedImage(null);

    try {
      const resultBase64 = await generateMockup(logoFile.base64, logoFile.file.type, prompt);
      setGeneratedImage(`data:image/png;base64,${resultBase64}`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(`Generation failed: ${errorMessage}`);
    } finally {
      setActionLoading(null);
    }
  }, [logoFile, prompt]);

  const handleApplyEdit = useCallback(async () => {
    if (!generatedImage || !editPrompt.trim()) {
      setError('Please provide an edit description to apply.');
      return;
    }

    setActionLoading('edit');
    setError(null);

    try {
      const match = generatedImage.match(/^data:(image\/[a-zA-Z]+);base64,(.*)$/);
      if (!match) {
        throw new Error('Invalid image format for editing.');
      }
      const [, mimeType, base64Data] = match;

      const resultBase64 = await editImage(base64Data, mimeType, editPrompt);
      setGeneratedImage(`data:image/png;base64,${resultBase64}`);
      setEditPrompt('');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(`Editing failed: ${errorMessage}`);
    } finally {
      setActionLoading(null);
    }
  }, [generatedImage, editPrompt]);

  const handleReset = () => {
    setLogoFile(null);
    setPrompt('');
    setEditPrompt('');
    setGeneratedImage(null);
    setError(null);
    setActionLoading(null);
  };
  
  const isGenerateDisabled = !logoFile || !prompt.trim() || isLoading;
  const isEditDisabled = !generatedImage || !editPrompt.trim() || isLoading;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Controls Column */}
          <div className="bg-gray-800/50 rounded-2xl p-6 shadow-2xl flex flex-col space-y-6 backdrop-blur-sm border border-gray-700">
            <div>
              <h2 className="text-xl font-bold text-indigo-400 mb-1">Step 1: Upload Your Logo</h2>
              <p className="text-sm text-gray-400 mb-4">Provide a high-quality image of your logo (PNG with transparency recommended).</p>
              <FileUpload onFileSelect={handleLogoSelect} selectedFile={logoFile?.file} disabled={isLoading} />
            </div>
            
            <div>
              <h2 className="text-xl font-bold text-indigo-400 mb-1">Step 2: Describe the Product</h2>
              <p className="text-sm text-gray-400 mb-4">Be descriptive! For example, "a black cotton t-shirt on a hanger" or "a glossy white mug on a wooden table".</p>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., A navy blue baseball cap..."
                rows={4}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200 resize-none disabled:opacity-50"
                disabled={isLoading}
              />
            </div>

            {generatedImage && (
              <div className="border-t border-gray-700 pt-6">
                <h2 className="text-xl font-bold text-teal-400 mb-1">Step 3: Edit Your Mockup</h2>
                <p className="text-sm text-gray-400 mb-4">Describe the change you want. For example, "change the background to a beach" or "add a retro filter".</p>
                <textarea
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  placeholder="e.g., Make the t-shirt red..."
                  rows={3}
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-200 resize-none disabled:opacity-50"
                  disabled={isLoading}
                />
              </div>
            )}
            
            <div className="flex flex-col space-y-4 pt-4">
               <button
                  onClick={handleGenerate}
                  disabled={isGenerateDisabled}
                  className="w-full text-center px-6 py-3 font-semibold bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 flex items-center justify-center"
                >
                  {actionLoading === 'generate' ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Generating...
                    </>
                  ) : 'Generate Mockup'}
                </button>

              {generatedImage && (
                 <button
                    onClick={handleApplyEdit}
                    disabled={isEditDisabled}
                    className="w-full text-center px-6 py-3 font-semibold bg-teal-600 rounded-lg hover:bg-teal-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 flex items-center justify-center"
                  >
                    {actionLoading === 'edit' ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Applying Edit...
                      </>
                    ) : 'Apply Edit'}
                  </button>
              )}

              {(logoFile || prompt || generatedImage) && (
                <button
                  onClick={handleReset}
                  disabled={isLoading}
                  className="w-full px-6 py-3 font-semibold bg-gray-700 rounded-lg hover:bg-gray-600 transition duration-200 disabled:opacity-50 text-center"
                >
                  Start Over
                </button>
              )}
            </div>
          </div>
          
          {/* Display Column */}
          <div className="bg-gray-800/50 rounded-2xl p-6 shadow-2xl flex flex-col justify-center items-center backdrop-blur-sm border border-gray-700 min-h-[400px] lg:min-h-0">
            <ImageDisplay generatedImage={generatedImage} loadingAction={actionLoading} error={error} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
