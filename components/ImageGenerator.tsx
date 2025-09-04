
'use client';
import { useState } from 'react';

interface ImageGeneratorProps {
  onGenerate: (prompt: string) => void;
  isGenerating?: boolean;
  lastGeneratedImage?: any;
}

export default function ImageGenerator({ onGenerate, isGenerating, lastGeneratedImage }: ImageGeneratorProps) {
  const [prompt, setPrompt] = useState('');

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    onGenerate(prompt.trim());
    setPrompt(''); // Clear the input after starting generation
  };

  return (
    <div className="space-y-3 p-3 bg-gradient-to-br from-purple-900/20 to-pink-900/20 border border-purple-500/30 rounded-lg">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-medium text-purple-300">🎨 Image Generator</span>
      </div>

      <div className="space-y-2">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the image you want to generate..."
          className="w-full rounded-md bg-neutral-900 border border-white/10 px-3 py-2 outline-none focus:border-purple-500/60 text-xs resize-none"
          rows={3}
          disabled={isGenerating}
        />

        <button
          onClick={handleGenerate}
          disabled={!prompt.trim() || isGenerating}
          className="w-full px-3 py-2 rounded-md bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
        >
          {isGenerating ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin"></div>
              Generating Image...
            </div>
          ) : (
            '🎨 Generate Image'
          )}
        </button>

        {isGenerating && (
          <div className="text-xs text-neutral-400 text-center">
            Creating your image... This may take a moment.
          </div>
        )}

        {lastGeneratedImage && lastGeneratedImage.success && (
          <div className="mt-3 p-3 bg-gradient-to-br from-green-900/20 to-blue-900/20 border border-green-500/30 rounded-lg">
            <div className="space-y-2">
              <div className="text-xs font-medium text-green-300 mb-2">✨ Image Generated!</div>
              
              <div className="relative">
                <img 
                  src={lastGeneratedImage.imageUrl} 
                  alt={lastGeneratedImage.prompt}
                  className="w-full max-w-sm mx-auto rounded-lg border border-white/10"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200" fill="%23374151"><rect width="200" height="200" fill="%23374151"/><text x="100" y="100" font-family="Arial" font-size="16" fill="%23d1d5db" text-anchor="middle" dominant-baseline="middle">🎨 Image</text></svg>';
                  }}
                />
              </div>

              <div className="text-xs text-green-200 bg-green-500/10 p-2 rounded border border-green-500/20">
                <strong>Prompt:</strong> {lastGeneratedImage.prompt}
              </div>

              <div className="flex gap-2">
                <a
                  href={lastGeneratedImage.imageUrl}
                  download={`generated_image_${lastGeneratedImage.timestamp}.png`}
                  className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded text-center transition-colors"
                >
                  💾 Download
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.origin + lastGeneratedImage.imageUrl);
                    const btn = document.activeElement as HTMLButtonElement;
                    const originalText = btn.textContent;
                    btn.textContent = 'Copied!';
                    setTimeout(() => {
                      btn.textContent = originalText;
                    }, 2000);
                  }}
                  className="px-3 py-1.5 bg-green-600/20 hover:bg-green-600/30 text-green-300 text-xs font-medium rounded border border-green-500/30 transition-colors"
                >
                  🔗 Copy Link
                </button>
              </div>
            </div>
          </div>
        )}

        {lastGeneratedImage && !lastGeneratedImage.success && (
          <div className="mt-3 p-3 bg-gradient-to-br from-red-900/20 to-orange-900/20 border border-red-500/30 rounded-lg">
            <div className="text-xs font-medium text-red-300 mb-1">❌ Generation Failed</div>
            <div className="text-xs text-red-200">{lastGeneratedImage.error}</div>
          </div>
        )}
      </div>
    </div>
  );
}
