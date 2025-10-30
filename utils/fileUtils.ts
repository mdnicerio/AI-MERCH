
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Remove the data URL prefix e.g., "data:image/png;base64,"
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      } else {
        reject(new Error('Failed to read file as base64 string.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

export const svgFileToPngBase64 = (file: File, options: { width?: number; height?: number } = {}): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Could not get canvas context.'));
        }

        let { width, height } = options;
        const aspectRatio = img.width / img.height;

        if (!width && !height) {
            const maxDimension = 1024; // For high quality rasterization
            if (aspectRatio >= 1) { // landscape or square
                width = maxDimension;
                height = maxDimension / aspectRatio;
            } else { // portrait
                height = maxDimension;
                width = maxDimension * aspectRatio;
            }
        } else if (width && !height) {
            height = width / aspectRatio;
        } else if (!width && height) {
            width = height * aspectRatio;
        }
        
        canvas.width = width!;
        canvas.height = height!;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const pngDataUrl = canvas.toDataURL('image/png');
        const base64String = pngDataUrl.split(',')[1];
        resolve(base64String);
      };
      img.onerror = () => reject(new Error('Failed to load SVG into an image element.'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read SVG file.'));
  });
};


export const urlToBase64 = async (url: string): Promise<{ base64: string; mimeType: string }> => {
    // Use a proxy to avoid CORS issues if necessary, but for now, direct fetch.
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch image from URL: ${url}. Status: ${response.statusText}`);
    }
    const blob = await response.blob();
    const mimeType = blob.type;

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                const base64String = reader.result.split(',')[1];
                resolve({ base64: base64String, mimeType });
            } else {
                reject(new Error('Failed to read blob as base64 string.'));
            }
        };
        reader.onerror = (error) => reject(error);
    });
};
