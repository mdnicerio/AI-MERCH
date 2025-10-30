
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { ImageDisplay } from './components/ImageDisplay';
import { generateMockup, editImage } from './services/geminiService';
import { fileToBase64, urlToBase64, svgFileToPngBase64 } from './utils/fileUtils';

interface LogoFile {
  file: File;
  base64: string;
  mimeType: string;
}

interface BackgroundSelection {
    type: 'library' | 'upload';
    source: string; // URL for library, base64 data URL for upload
    mimeType?: string;
    file?: File;
}

const productCategories: { [key: string]: string } = {
  'Apparel': 'e.g., A black cotton t-shirt on a hanger',
  'Accessories': 'e.g., A navy blue baseball cap',
  'Drinkware': 'e.g., A glossy white mug on a wooden table',
  'Phone Cases': 'e.g., A clear iPhone case with the logo on the back',
  'Posters': 'e.g., A framed poster hanging on a brick wall',
  'Packaging': 'e.g., A cardboard shipping box with the logo printed on top',
};

const productTemplates = [
  { name: 'T-Shirt Design', category: 'Apparel', details: 'A high-quality cotton t-shirt, neatly folded on a neutral background.', icon: '👕' },
  { name: 'Mug Logo', category: 'Drinkware', details: 'A glossy white ceramic coffee mug on a wooden tabletop.', icon: '☕' },
  { name: 'Sticker Mockup', category: 'Accessories', details: 'A circular die-cut vinyl sticker with a peel-off edge, on a laptop cover.', icon: '🏷️' },
  { name: 'Poster Art', category: 'Posters', details: 'A framed poster hanging on a clean, modern wall.', icon: '🖼️' },
  { name: 'Cap Branding', category: 'Accessories', details: 'A classic baseball cap, showing the front panel clearly.', icon: '🧢' },
  { name: 'Box Packaging', category: 'Packaging', details: 'A closed cardboard shipping box, viewed from an angle.', icon: '📦' },
];


const libraryBackgrounds = [
    { name: 'Studio White', url: 'https://images.unsplash.com/photo-1593344484962-796b427ab46a?q=80&w=2070&auto=format&fit=crop' },
    { name: 'Urban Cafe', url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=2047&auto=format&fit=crop' },
    { name: 'Wooden Desk', url: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?q=80&w=2070&auto=format&fit=crop' },
    { name: 'Outdoor Nature', url: 'https://images.unsplash.com/photo-1500964757637-c85e8a162699?q=80&w=2103&auto=format&fit=crop' },
    { name: 'Dark Abstract', url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1925&auto=format&fit=crop' },
    { name: 'Brick Wall', url: 'https://images.unsplash.com/photo-1528460033278-a6ba57020470?q=80&w=1935&auto=format&fit=crop' },
];

const fontOptions = ['Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Courier New', 'Impact'];

const imageFilters = [
    { name: 'None' },
    { name: 'Grayscale' },
    { name: 'Sepia' },
    { name: 'Vintage' },
    { name: 'High Contrast' },
];


const App: React.FC = () => {
  const [logoFile, setLogoFile] = useState<LogoFile | null>(null);
  const [category, setCategory] = useState<string>('');
  const [details, setDetails] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [selectedBackground, setSelectedBackground] = useState<BackgroundSelection | null>(null);
  const [editPrompt, setEditPrompt] = useState<string>('');
  
  const [mockupViews, setMockupViews] = useState<{ [key: string]: string | null }>({});
  const [currentView, setCurrentView] = useState<string>('front');

  const [actionLoading, setActionLoading] = useState<'generate' | 'edit' | 'lighting' | 'upscale' | 'removeBg' | null>(null);
  const [isGeneratingView, setIsGeneratingView] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // State for image history (undo/redo)
  const [history, setHistory] = useState<{ [view: string]: string[] }>({});
  const [historyIndex, setHistoryIndex] = useState<{ [view: string]: number }>({});

  // State for lighting controls
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [shadowIntensity, setShadowIntensity] = useState(0);

  // State for text overlay
  const [textOverlay, setTextOverlay] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [fontSize, setFontSize] = useState(48);
  const [fontFamily, setFontFamily] = useState('Arial');

  // State for image filters
  const [activeFilter, setActiveFilter] = useState<string>('None');

  // State for crop and scale
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  // State for social sharing
  const [isShareApiSupported, setIsShareApiSupported] = useState(false);

  useEffect(() => {
    if (navigator.share) {
      setIsShareApiSupported(true);
    }
  }, []);

  const isLoading = !!actionLoading || !!isGeneratingView;
  const displayedImage = mockupViews[currentView] ?? null;

  const resetClientEdits = useCallback(() => {
    setEditPrompt('');
    setBrightness(0);
    setContrast(0);
    setShadowIntensity(0);
    setTextOverlay('');
    setTextColor('#ffffff');
    setFontSize(48);
    setFontFamily('Arial');
    setActiveFilter('None');
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const handleLogoSelect = async (file: File) => {
    try {
      let base64: string;
      let mimeType: string;

      if (file.type === 'image/svg+xml') {
        base64 = await svgFileToPngBase64(file);
        mimeType = 'image/png';
      } else {
        base64 = await fileToBase64(file);
        mimeType = file.type;
      }

      setLogoFile({ file, base64, mimeType });
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(`Failed to process the logo file: ${errorMessage}`);
      setLogoFile(null);
    }
  };
  
  const handleBackgroundSelect = async (file: File) => {
    try {
        const base64 = await fileToBase64(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setSelectedBackground({
                type: 'upload',
                source: reader.result as string, // This is a data URL for preview
                mimeType: file.type,
                file: file,
            });
        };
        reader.readAsDataURL(file);
        setError(null);
    } catch (err) {
        setError('Failed to read background file.');
        setSelectedBackground(null);
    }
  };

  const updateHistory = (view: string, newImage: string) => {
    const currentViewHistory = history[view] || [];
    const currentViewIndex = historyIndex[view] ?? -1;
    const newHistoryForView = currentViewHistory.slice(0, currentViewIndex + 1);
    newHistoryForView.push(newImage);
    setHistory(prev => ({ ...prev, [view]: newHistoryForView }));
    setHistoryIndex(prev => ({ ...prev, [view]: newHistoryForView.length - 1 }));
  };

  const handleGenerate = useCallback(async () => {
    if (!logoFile || !category || !details.trim()) {
      setError('Please upload a logo, select a category, and provide product details.');
      return;
    }

    setActionLoading('generate');
    setError(null);
    setMockupViews({});
    setCurrentView('front');
    setHistory({});
    setHistoryIndex({});
    resetClientEdits();

    try {
      let backgroundData: { base64: string; mimeType: string } | null = null;
      if (selectedBackground) {
        if (selectedBackground.type === 'upload' && selectedBackground.file) {
            const base64 = await fileToBase64(selectedBackground.file);
            backgroundData = { base64, mimeType: selectedBackground.file.type };
        } else if (selectedBackground.type === 'library') {
            const { base64, mimeType } = await urlToBase64(selectedBackground.source);
            backgroundData = { base64, mimeType };
        }
      }

      const productDescription = `${details} (${category})`;
      const resultBase64 = await generateMockup(logoFile.base64, logoFile.mimeType, productDescription, backgroundData, 'front view');
      const newImage = `data:image/png;base64,${resultBase64}`;
      setMockupViews({ front: newImage });
      setHistory({ front: [newImage] });
      setHistoryIndex({ front: 0 });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(`Generation failed: ${errorMessage}`);
    } finally {
      setActionLoading(null);
    }
  }, [logoFile, category, details, selectedBackground, resetClientEdits]);

  const handleApplyGenericEdit = useCallback(async (
    action: 'edit' | 'lighting' | 'upscale' | 'removeBg', 
    prompt: string
  ) => {
    const sourceImage = mockupViews[currentView];
    if (!sourceImage) {
        setError('An image must be generated first.');
        return;
    }

    setActionLoading(action);
    setError(null);

    try {
        const match = sourceImage.match(/^data:(image\/[a-zA-Z]+);base64,(.*)$/);
        if (!match) {
            throw new Error('Invalid image format for editing.');
        }
        const [, mimeType, base64Data] = match;

        const resultBase64 = await editImage(base64Data, mimeType, prompt);
        const newImage = `data:image/png;base64,${resultBase64}`;
        
        setMockupViews(prev => ({ ...prev, [currentView]: newImage }));
        updateHistory(currentView, newImage);
        resetClientEdits();

    } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
        setError(`Action '${action}' failed: ${errorMessage}`);
    } finally {
        setActionLoading(null);
    }
  }, [mockupViews, currentView, resetClientEdits]);

  const handleApplyEdit = useCallback(() => {
    if (!editPrompt.trim()) {
        setError('Please provide an edit description to apply.');
        return;
    }
    handleApplyGenericEdit('edit', editPrompt);
  }, [editPrompt, handleApplyGenericEdit]);

  const handleApplyLighting = useCallback(() => {
    const getValueDescription = (value: number, positiveTerm: string, negativeTerm: string) => {
        const absValue = Math.abs(value);
        if (absValue < 10) return '';
        let adverb = '';
        if (absValue >= 40) adverb = 'significantly ';
        else if (absValue >= 20) adverb = 'moderately ';
        else adverb = 'slightly ';
        return adverb + (value > 0 ? positiveTerm : negativeTerm);
    };

    const brightnessDesc = getValueDescription(brightness, 'increase brightness', 'decrease brightness');
    const contrastDesc = getValueDescription(contrast, 'increase contrast', 'decrease contrast');
    const shadowDesc = getValueDescription(shadowIntensity, 'make shadows more intense', 'soften shadows');
    const parts = [brightnessDesc, contrastDesc, shadowDesc].filter(Boolean);

    if (parts.length === 0) {
        setError("Please make a noticeable adjustment to the lighting sliders first.");
        return;
    }

    const lightingPrompt = `Adjust the lighting of the image: ${parts.join(', ')}. Focus on the main product.`;
    handleApplyGenericEdit('lighting', lightingPrompt);
  }, [brightness, contrast, shadowIntensity, handleApplyGenericEdit]);
  
  const handleUpscaleImage = useCallback(() => {
    const upscalePrompt = "Upscale this image to a higher resolution, making it sharper and more detailed. Enhance the quality for high-resolution printing, maintaining the original composition and style.";
    handleApplyGenericEdit('upscale', upscalePrompt);
  }, [handleApplyGenericEdit]);

  const handleRemoveBackground = useCallback(() => {
    const removeBgPrompt = "Remove the background from this image, making it transparent. The main subject should be perfectly isolated with clean edges. The output must be a PNG with a transparent background.";
    handleApplyGenericEdit('removeBg', removeBgPrompt);
  }, [handleApplyGenericEdit]);

  const handleGenerateView = useCallback(async (view: string) => {
    if (!logoFile || !category || !details.trim()) {
        setError('Missing logo or product details to generate a new view.');
        return;
    }

    setIsGeneratingView(view);
    setError(null);

    try {
        let backgroundData: { base64: string; mimeType: string } | null = null;
        if (selectedBackground) {
            if (selectedBackground.type === 'upload' && selectedBackground.file) {
                const base64 = await fileToBase64(selectedBackground.file);
                backgroundData = { base64, mimeType: selectedBackground.file.type };
            } else if (selectedBackground.type === 'library') {
                const { base64, mimeType } = await urlToBase64(selectedBackground.source);
                backgroundData = { base64, mimeType };
            }
        }
        
        const productDescription = `${details} (${category})`;
        const viewPrompt = view === 'angled' ? 'an angled side view' : `${view} view`;
        const resultBase64 = await generateMockup(logoFile.base64, logoFile.mimeType, productDescription, backgroundData, viewPrompt);
        const newImage = `data:image/png;base64,${resultBase64}`;

        setMockupViews(prev => ({ ...prev, [view]: newImage }));
        updateHistory(view, newImage);
    } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
        setError(`Failed to generate ${view} view: ${errorMessage}`);
    } finally {
        setIsGeneratingView(null);
    }
}, [logoFile, category, details, selectedBackground]);

const handleViewSelect = (view: string) => {
    setCurrentView(view);
    resetClientEdits();
    if (!mockupViews[view] && !isGeneratingView) {
        handleGenerateView(view);
    }
};

const handleUndo = () => {
    const currentViewHistory = history[currentView] || [];
    const currentViewIndex = historyIndex[currentView] ?? 0;
    if (currentViewIndex > 0) {
        const newIndex = currentViewIndex - 1;
        setHistoryIndex(prev => ({ ...prev, [currentView]: newIndex }));
        setMockupViews(prev => ({ ...prev, [currentView]: currentViewHistory[newIndex] }));
        resetClientEdits();
    }
};

const handleRedo = () => {
    const currentViewHistory = history[currentView] || [];
    const currentViewIndex = historyIndex[currentView] ?? -1;
    if (currentViewIndex < currentViewHistory.length - 1) {
        const newIndex = currentViewIndex + 1;
        setHistoryIndex(prev => ({ ...prev, [currentView]: newIndex }));
        setMockupViews(prev => ({ ...prev, [currentView]: currentViewHistory[newIndex] }));
        resetClientEdits();
    }
};

  const handleReset = () => {
    setLogoFile(null);
    setCategory('');
    setDetails('');
    setSelectedTemplate(null);
    setSelectedBackground(null);
    setError(null);
    setActionLoading(null);
    setIsGeneratingView(null);
    setMockupViews({});
    setCurrentView('front');
    setHistory({});
    setHistoryIndex({});
    resetClientEdits();
  };
  
  const handleTemplateSelect = (template: { name: string, category: string, details: string }) => {
    setSelectedTemplate(template.name);
    setCategory(template.category);
    setDetails(template.details);
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !displayedImage) {
      setError("Cannot share. The image is not available.");
      return;
    }

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setError("Failed to create image blob for sharing.");
        return;
      }
      try {
        const file = new File([blob], "ai-mockup.png", { type: blob.type });
        const shareData = {
          files: [file],
          title: 'My AI Merch Mockup',
          text: 'Check out this mockup I created with the AI Merch Mockup & Image Editor!',
        };
        if (navigator.canShare && navigator.canShare(shareData)) {
          await navigator.share(shareData);
        } else {
          setError("Your browser cannot share this file type.");
        }
      } catch (err) {
        // Ignore abort errors from user cancelling the share sheet
        if ((err as Error).name !== 'AbortError') {
           const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred during sharing.';
           setError(`Sharing failed: ${errorMessage}`);
        }
      }
    }, 'image/png');
  };

  const isGenerateDisabled = !logoFile || !category || !details.trim() || isLoading;
  const isEditDisabled = !displayedImage || !editPrompt.trim() || isLoading;
  const isLightingDisabled = !displayedImage || isLoading || (brightness === 0 && contrast === 0 && shadowIntensity === 0);
  const isUpscaleDisabled = !displayedImage || isLoading;
  const isRemoveBgDisabled = !displayedImage || isLoading;
  
  const canUndo = (historyIndex[currentView] ?? 0) > 0;
  const canRedo = (historyIndex[currentView] ?? -1) < ((history[currentView]?.length ?? 0) - 1);

  let loadingState: 'generate' | 'edit' | 'view' | 'lighting' | 'upscale' | 'removeBg' | null = null;
  if (actionLoading) {
    loadingState = actionLoading;
  } else if (isGeneratingView) {
    loadingState = 'view';
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Controls Column */}
          <div className="bg-gray-800/50 rounded-2xl p-6 shadow-2xl flex flex-col space-y-6 backdrop-blur-sm border border-gray-700">
            <div>
              <h2 className="text-xl font-bold text-indigo-400 mb-1">Step 1: Upload Your Logo</h2>
              <p className="text-sm text-gray-400 mb-4">Provide a high-quality image of your logo (PNG, JPG, or SVG).</p>
              <FileUpload onFileSelect={handleLogoSelect} selectedFile={logoFile?.file} disabled={isLoading} />
            </div>
            
            <div>
              <h2 className="text-xl font-bold text-indigo-400 mb-1">Step 2: Describe the Product</h2>
              <p className="text-sm text-gray-400 mb-4">Quick start with a template or describe your product manually below.</p>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
                {productTemplates.map(template => (
                  <button 
                    key={template.name} 
                    onClick={() => handleTemplateSelect(template)}
                    disabled={isLoading}
                    className={`p-3 rounded-lg text-sm font-semibold flex flex-col items-center justify-center space-y-1 transition-all duration-200 h-24
                      ${selectedTemplate === template.name ? 'bg-indigo-600 text-white ring-2 ring-indigo-400' : 'bg-gray-700 hover:bg-gray-600'}
                      ${isLoading ? 'disabled:bg-gray-600/50 disabled:cursor-not-allowed' : ''}
                    `}
                  >
                    <span className="text-2xl">{template.icon}</span>
                    <span>{template.name}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setSelectedTemplate(null);
                  }}
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200 disabled:opacity-50"
                  disabled={isLoading}
                >
                  <option value="" disabled>Select a category...</option>
                  {Object.keys(productCategories).map((key) => (
                    <option key={key} value={key}>{key}</option>
                  ))}
                </select>
                <textarea
                  value={details}
                  onChange={(e) => {
                    setDetails(e.target.value);
                    setSelectedTemplate(null);
                  }}
                  placeholder={category ? productCategories[category] : 'Select a category first...'}
                  rows={3}
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200 resize-none disabled:opacity-50"
                  disabled={isLoading || !category}
                />
              </div>
            </div>

            <div>
                <h2 className="text-xl font-bold text-indigo-400 mb-1">Step 3: Choose Background <span className="text-gray-500 text-base font-normal">(Optional)</span></h2>
                <p className="text-sm text-gray-400 mb-4">Select from our library or upload your own background.</p>
                <div className="grid grid-cols-3 gap-2 mb-4">
                    {libraryBackgrounds.map(bg => (
                        <button
                            key={bg.name}
                            onClick={() => setSelectedBackground({ type: 'library', source: bg.url })}
                            className={`relative aspect-square rounded-lg overflow-hidden focus:outline-none transition-all duration-200 ${selectedBackground?.source === bg.url ? 'ring-4 ring-indigo-500' : 'ring-2 ring-transparent hover:ring-indigo-600'}`}
                            disabled={isLoading}
                        >
                            <img src={bg.url} alt={bg.name} className="w-full h-full object-cover"/>
                            <div className="absolute inset-0 bg-black/50 flex items-end p-2">
                                <p className="text-xs font-semibold text-white">{bg.name}</p>
                            </div>
                        </button>
                    ))}
                </div>
                 <FileUpload onFileSelect={handleBackgroundSelect} selectedFile={selectedBackground?.type === 'upload' ? selectedBackground.file : undefined} disabled={isLoading} />
            </div>

            {displayedImage && (
              <>
                <div className="border-t border-gray-700 pt-6">
                  <h2 className="text-xl font-bold text-teal-400 mb-1">Step 4: Edit Your Mockup</h2>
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
                <div className="border-t border-gray-700 pt-6">
                  <h2 className="text-xl font-bold text-cyan-400 mb-1">Step 5: Explore 3D Views</h2>
                  <p className="text-sm text-gray-400 mb-4">Generate different angles of your product for a complete preview.</p>
                  <div className="grid grid-cols-3 gap-3">
                    {['front', 'back', 'angled'].map(view => {
                      const viewLabel = view.charAt(0).toUpperCase() + view.slice(1);
                      const isViewLoading = isGeneratingView === view;
                      
                      return (
                        <button
                          key={view}
                          onClick={() => handleViewSelect(view)}
                          disabled={isLoading}
                          className={`w-full text-center p-3 font-semibold rounded-lg transition-all duration-200 flex items-center justify-center h-12
                            ${currentView === view ? 'bg-cyan-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}
                            ${isLoading ? 'disabled:bg-gray-600/50 disabled:cursor-not-allowed' : ''}
                          `}
                        >
                          {isViewLoading ? (
                            <>
                                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            </>
                          ) : (
                            `${viewLabel} View`
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="border-t border-gray-700 pt-6">
                    <h2 className="text-xl font-bold text-yellow-400 mb-1">Step 6: Adjust Lighting</h2>
                    <p className="text-sm text-gray-400 mb-4">Fine-tune the brightness, contrast, and shadows of your mockup.</p>
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="brightness" className="block text-sm font-medium text-gray-300 mb-1">Brightness: <span className="font-bold">{brightness}</span></label>
                            <input type="range" id="brightness" min="-50" max="50" value={brightness} onChange={e => setBrightness(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" disabled={isLoading} />
                        </div>
                         <div>
                            <label htmlFor="contrast" className="block text-sm font-medium text-gray-300 mb-1">Contrast: <span className="font-bold">{contrast}</span></label>
                            <input type="range" id="contrast" min="-50" max="50" value={contrast} onChange={e => setContrast(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" disabled={isLoading} />
                        </div>
                         <div>
                            <label htmlFor="shadows" className="block text-sm font-medium text-gray-300 mb-1">Shadow Intensity: <span className="font-bold">{shadowIntensity}</span></label>
                            <input type="range" id="shadows" min="-50" max="50" value={shadowIntensity} onChange={e => setShadowIntensity(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" disabled={isLoading} />
                        </div>
                    </div>
                </div>
                 <div className="border-t border-gray-700 pt-6">
                    <h2 className="text-xl font-bold text-pink-400 mb-1">Step 7: Add Text Overlay</h2>
                    <p className="text-sm text-gray-400 mb-4">Add custom text to your mockup. Drag the text on the image to position it.</p>
                    <div className="space-y-4">
                       <textarea
                            value={textOverlay}
                            onChange={(e) => setTextOverlay(e.target.value)}
                            placeholder="Your text here..."
                            rows={2}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200 resize-none disabled:opacity-50"
                            disabled={isLoading}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <select
                                value={fontFamily}
                                onChange={(e) => setFontFamily(e.target.value)}
                                className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200 disabled:opacity-50"
                                disabled={isLoading}
                            >
                                {fontOptions.map(font => <option key={font} value={font}>{font}</option>)}
                            </select>
                            <div className="relative">
                                <label htmlFor="color-picker" className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">Color:</label>
                                <input
                                    type="color"
                                    id="color-picker"
                                    value={textColor}
                                    onChange={(e) => setTextColor(e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 h-[50px] pl-14 cursor-pointer focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200 disabled:opacity-50"
                                    disabled={isLoading}
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="font-size" className="block text-sm font-medium text-gray-300 mb-1">Font Size: <span className="font-bold">{fontSize}px</span></label>
                            <input type="range" id="font-size" min="12" max="128" value={fontSize} onChange={e => setFontSize(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" disabled={isLoading} />
                        </div>
                    </div>
                </div>
                <div className="border-t border-gray-700 pt-6">
                    <h2 className="text-xl font-bold text-purple-400 mb-1">Step 8: Apply a Filter</h2>
                    <p className="text-sm text-gray-400 mb-4">Click a filter to apply it to your mockup.</p>
                    <div className="grid grid-cols-3 gap-3">
                        {imageFilters.map(filter => (
                            <button
                                key={filter.name}
                                onClick={() => setActiveFilter(filter.name)}
                                disabled={isLoading}
                                className={`w-full text-center p-3 font-semibold rounded-lg transition-all duration-200
                                    ${activeFilter === filter.name ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}
                                    ${isLoading ? 'disabled:bg-gray-600/50 disabled:cursor-not-allowed' : ''}
                                `}
                            >
                                {filter.name}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="border-t border-gray-700 pt-6">
                    <h2 className="text-xl font-bold text-green-400 mb-1">Step 9: Upscale Image</h2>
                    <p className="text-sm text-gray-400 mb-4">Increase the resolution and detail of your final mockup for high-quality printing.</p>
                     <button
                        onClick={handleUpscaleImage}
                        disabled={isUpscaleDisabled}
                        className="w-full text-center px-6 py-3 font-semibold bg-green-600 rounded-lg hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 flex items-center justify-center"
                    >
                        {actionLoading === 'upscale' ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Upscaling...
                            </>
                        ) : 'Upscale Image'}
                    </button>
                </div>
                <div className="border-t border-gray-700 pt-6">
                    <h2 className="text-xl font-bold text-red-400 mb-1">Step 10: Crop & Scale</h2>
                    <p className="text-sm text-gray-400 mb-4">Zoom and pan the image to frame your perfect shot. Use the slider for zoom and drag the image to pan.</p>
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="scale" className="block text-sm font-medium text-gray-300 mb-1">Zoom: <span className="font-bold">{(scale * 100).toFixed(0)}%</span></label>
                            <input 
                                type="range" 
                                id="scale" 
                                min="1" 
                                max="3" 
                                step="0.05" 
                                value={scale} 
                                onChange={e => setScale(parseFloat(e.target.value))} 
                                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" 
                                disabled={isLoading} 
                            />
                        </div>
                        <button
                            onClick={() => { setScale(1); setPosition({ x: 0, y: 0 }); }}
                            disabled={isLoading}
                            className="w-full text-center p-3 font-semibold rounded-lg transition-all duration-200 bg-gray-700 hover:bg-gray-600 disabled:opacity-50"
                        >
                            Reset View
                        </button>
                    </div>
                </div>
                <div className="border-t border-gray-700 pt-6">
                  <h2 className="text-xl font-bold text-orange-400 mb-1">Step 11: History</h2>
                  <p className="text-sm text-gray-400 mb-4">Step back and forth through your generated image versions for the current view.</p>
                  <div className="flex space-x-4">
                    <button
                      onClick={handleUndo}
                      disabled={!canUndo || isLoading}
                      className="w-full flex items-center justify-center px-6 py-3 font-semibold bg-gray-700 rounded-lg hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Undo
                    </button>
                    <button
                      onClick={handleRedo}
                      disabled={!canRedo || isLoading}
                      className="w-full flex items-center justify-center px-6 py-3 font-semibold bg-gray-700 rounded-lg hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      Redo
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
                {displayedImage && isShareApiSupported && (
                    <div className="border-t border-gray-700 pt-6">
                        <h2 className="text-xl font-bold text-sky-400 mb-1">Step 12: Share Your Mockup</h2>
                        <p className="text-sm text-gray-400 mb-4">Share your creation directly to social media or other apps.</p>
                        <button
                            onClick={handleShare}
                            disabled={isLoading}
                            className="w-full text-center px-6 py-3 font-semibold bg-sky-600 rounded-lg hover:bg-sky-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 flex items-center justify-center space-x-2"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                            </svg>
                            <span>Share Mockup</span>
                        </button>
                    </div>
                )}
                 <div className="border-t border-gray-700 pt-6">
                    <h2 className="text-xl font-bold text-lime-400 mb-1">Step 13: Remove Background</h2>
                    <p className="text-sm text-gray-400 mb-4">Create a transparent background for your mockup, perfect for any design.</p>
                     <button
                        onClick={handleRemoveBackground}
                        disabled={isRemoveBgDisabled}
                        className="w-full text-center px-6 py-3 font-semibold bg-lime-600 rounded-lg hover:bg-lime-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 flex items-center justify-center"
                    >
                        {actionLoading === 'removeBg' ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Removing Background...
                            </>
                        ) : 'Remove Background'}
                    </button>
                </div>
              </>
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

              {displayedImage && (
                <>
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
                   <button
                        onClick={handleApplyLighting}
                        disabled={isLightingDisabled}
                        className="w-full text-center px-6 py-3 font-semibold bg-orange-600 rounded-lg hover:bg-orange-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 flex items-center justify-center"
                    >
                        {actionLoading === 'lighting' ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Applying Lighting...
                            </>
                        ) : 'Apply Lighting'}
                    </button>
                </>
              )}

              {(logoFile || category || details || displayedImage) && (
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
            <ImageDisplay 
                canvasRef={canvasRef}
                generatedImage={displayedImage} 
                loadingAction={loadingState} 
                error={error} 
                textOverlay={textOverlay}
                textColor={textColor}
                fontSize={fontSize}
                fontFamily={fontFamily}
                activeFilter={activeFilter}
                scale={scale}
                position={position}
                setPosition={setPosition}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
