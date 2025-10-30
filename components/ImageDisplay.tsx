
import React, { useEffect, useState } from 'react';

interface ImageDisplayProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  generatedImage: string | null;
  loadingAction: 'generate' | 'edit' | 'view' | 'lighting' | 'upscale' | 'removeBg' | null;
  error: string | null;
  textOverlay: string;
  textColor: string;
  fontSize: number;
  fontFamily: string;
  activeFilter: string;
  scale: number;
  position: { x: number; y: number };
  setPosition: (position: { x: number; y: number }) => void;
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

const Loader: React.FC<{ action: 'generate' | 'edit' | 'view' | 'lighting' | 'upscale' | 'removeBg' }> = ({ action }) => {
    const messages = {
        generate: 'Generating your masterpiece...',
        edit: 'Applying your edits...',
        view: 'Rendering new perspective...',
        lighting: 'Adjusting the lighting...',
        upscale: 'Upscaling image quality...',
        removeBg: 'Removing background...',
    };
    const message = messages[action] || 'Working on it...';

    return (
        <div className="flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-indigo-500"></div>
            <p className="mt-4 text-lg font-semibold text-indigo-400">
              {message}
            </p>
            <p className="text-sm text-gray-400">The AI is working its magic. This may take a moment.</p>
        </div>
    );
};

const getCssFilterValue = (filterName: string): string => {
    switch (filterName) {
        case 'Grayscale': return 'grayscale(100%)';
        case 'Sepia': return 'sepia(100%)';
        case 'Vintage': return 'sepia(60%) contrast(110%) brightness(90%)';
        case 'High Contrast': return 'contrast(180%)';
        default: return 'none';
    }
};

export const ImageDisplay: React.FC<ImageDisplayProps> = ({ 
    canvasRef,
    generatedImage, 
    loadingAction, 
    error, 
    textOverlay, 
    textColor, 
    fontSize, 
    fontFamily, 
    activeFilter,
    scale,
    position,
    setPosition 
}) => {
  const [textPosition, setTextPosition] = useState<{ x: number, y: number }>({ x: 250, y: 250 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number, y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number, y: number }>({ x: 0, y: 0 });

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !generatedImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = generatedImage;
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.filter = getCssFilterValue(activeFilter);
      ctx.drawImage(img, position.x, position.y, img.naturalWidth * scale, img.naturalHeight * scale);

      // Reset filter so it doesn't apply to the text
      ctx.filter = 'none';

      if (textOverlay) {
        ctx.fillStyle = textColor;
        ctx.font = `${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(textOverlay, textPosition.x, textPosition.y);
      }
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
     if (!canvas || !generatedImage) return;
    const img = new Image();
    img.src = generatedImage;
    img.onload = () => {
        setTextPosition({x: img.naturalWidth / 2, y: img.naturalHeight / 2});
    }
  }, [generatedImage]);

  useEffect(() => {
    drawCanvas();
  }, [generatedImage, textOverlay, textColor, fontSize, fontFamily, textPosition, activeFilter, scale, position]);

  const isWithinText = (x: number, y: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !textOverlay) return false;

    ctx.font = `${fontSize}px ${fontFamily}`;
    const textMetrics = ctx.measureText(textOverlay);
    const textWidth = textMetrics.width;
    const textHeight = fontSize; // Approximation
    
    return (
      x >= textPosition.x - textWidth / 2 &&
      x <= textPosition.x + textWidth / 2 &&
      y >= textPosition.y - textHeight / 2 &&
      y <= textPosition.y + textHeight / 2
    );
  };
  
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    if (isWithinText(x, y)) {
      setIsDragging(true);
      setDragStart({ x: x - textPosition.x, y: y - textPosition.y });
    } else {
      setIsPanning(true);
      setPanStart({ x: x - position.x, y: y - position.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    if (isDragging) {
      canvas.style.cursor = 'move';
      setTextPosition({ x: x - dragStart.x, y: y - dragStart.y });
    } else if (isPanning) {
      canvas.style.cursor = 'grabbing';
      
      const newX = x - panStart.x;
      const newY = y - panStart.y;

      const imgWidth = canvas.width * scale;
      const imgHeight = canvas.height * scale;
      
      const clampedX = Math.min(0, Math.max(newX, canvas.width - imgWidth));
      const clampedY = Math.min(0, Math.max(newY, canvas.height - imgHeight));

      setPosition({ x: clampedX, y: clampedY });
    } else if (isWithinText(x, y)) {
      canvas.style.cursor = 'move';
    } else {
      canvas.style.cursor = 'grab';
    }
  };

  const handleMouseUp = () => {
    const wasPanning = isPanning;
    setIsDragging(false);
    setIsPanning(false);
    const canvas = canvasRef.current;
    if (canvas && wasPanning) {
        canvas.style.cursor = 'grab';
    }
  };

  const handleMouseLeave = () => {
     const canvas = canvasRef.current;
     if (canvas) canvas.style.cursor = 'default';
     setIsDragging(false);
     setIsPanning(false);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'ai-mockup-custom.png';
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
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-full object-contain"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
          />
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
