
'use client';
import { useState } from 'react';

interface DownloadResult {
  success: boolean;
  title: string;
  downloadUrl: string;
  fileSize: string;
  duration: string;
  thumbnail: string;
  filename: string;
  format: string;
}

interface YouTubeDownloaderProps {
  onDownload: (url: string, format: 'mp4' | 'mp3', quality?: string) => void;
  isDownloading?: boolean;
  lastDownloadResult?: DownloadResult | null;
}

export default function YouTubeDownloader({ onDownload, isDownloading, lastDownloadResult }: YouTubeDownloaderProps) {
  const [url, setUrl] = useState('');
  const [format, setFormat] = useState<'mp4' | 'mp3'>('mp4');
  const [quality, setQuality] = useState('best');
  const [activeTab, setActiveTab] = useState<'preview' | 'save'>('preview');

  const handleDownload = () => {
    if (!url.trim()) return;
    onDownload(url.trim(), format, quality);
    setUrl(''); // Clear the input after starting download
  };

  const isValidYouTubeUrl = (url: string) => {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)[a-zA-Z0-9_-]+/;
    return youtubeRegex.test(url);
  };

  const qualityOptions = {
    mp4: [
      { value: 'best', label: '🔥 Best Available' },
      { value: '1080', label: '📺 1080p HD' },
      { value: '720', label: '📹 720p HD' },
      { value: '480', label: '📱 480p' },
      { value: '360', label: '💾 360p (Small)' }
    ],
    mp3: [
      { value: 'best', label: '🔥 320kbps (Best)' },
      { value: '256', label: '🎵 256kbps (High)' },
      { value: '192', label: '🎶 192kbps (Good)' },
      { value: '128', label: '💾 128kbps (Small)' }
    ]
  };

  return (
    <div className="bg-gradient-to-br from-[#161018] to-[#1E1420] border border-[#6B1B5C]/30 rounded-xl p-3 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm">📺</span>
        <h3 className="text-xs font-semibold text-neutral-200">YouTube Downloader</h3>
      </div>
      
      <div className="space-y-2">
        <div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste YouTube URL..."
            className="w-full rounded-md bg-neutral-900 border border-white/10 px-2 py-1.5 outline-none focus:border-[#D78AC5]/60 text-xs"
            disabled={isDownloading}
          />
          {url && !isValidYouTubeUrl(url) && (
            <div className="text-[10px] text-red-400 mt-1">Invalid YouTube URL</div>
          )}
        </div>

        {/* Format Selection */}
        <div className="flex gap-1">
          <button
            onClick={() => setFormat('mp4')}
            className={`flex-1 px-2 py-1.5 rounded-md text-[10px] border transition-colors ${
              format === 'mp4' 
                ? 'bg-[#D78AC5]/20 border-[#D78AC5]/50 text-[#D78AC5]' 
                : 'bg-neutral-900 border-white/10 text-neutral-300 hover:border-white/20'
            }`}
            disabled={isDownloading}
          >
            📹 Video
          </button>
          <button
            onClick={() => setFormat('mp3')}
            className={`flex-1 px-2 py-1.5 rounded-md text-[10px] border transition-colors ${
              format === 'mp3' 
                ? 'bg-[#D78AC5]/20 border-[#D78AC5]/50 text-[#D78AC5]' 
                : 'bg-neutral-900 border-white/10 text-neutral-300 hover:border-white/20'
            }`}
            disabled={isDownloading}
          >
            🎵 Audio
          </button>
        </div>

        {/* Quality Selection */}
        <div>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            className="w-full rounded-md bg-neutral-900 border border-white/10 px-2 py-1.5 outline-none focus:border-[#D78AC5]/60 text-xs"
            disabled={isDownloading}
          >
            {qualityOptions[format].map((option) => (
              <option key={option.value} value={option.value} className="bg-neutral-900">
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleDownload}
          disabled={!url.trim() || !isValidYouTubeUrl(url) || isDownloading}
          className="w-full px-3 py-1.5 rounded-md bg-gradient-to-r from-[#6B1B5C] to-[#D78AC5] text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
        >
          {isDownloading ? (
            <div className="flex items-center justify-center gap-1">
              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin"></div>
              Processing...
            </div>
          ) : (
            `Download ${format.toUpperCase()}`
          )}
        </button>

        {isDownloading && (
          <div className="text-[10px] text-neutral-400 text-center">
            Downloading... This may take 1-3 minutes.
          </div>
        )}
      </div>

      {/* Download Success Tab Bar */}
      {lastDownloadResult && (
        <div className="mt-3 bg-gradient-to-br from-green-900/20 to-emerald-900/20 border border-green-500/30 rounded-lg overflow-hidden">
          {/* Tab Headers */}
          <div className="flex border-b border-green-500/20">
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex-1 px-3 py-2 text-[10px] font-medium transition-colors ${
                activeTab === 'preview'
                  ? 'bg-green-500/20 text-green-300 border-b-2 border-green-400'
                  : 'text-green-400 hover:bg-green-500/10'
              }`}
            >
              📋 Preview
            </button>
            <button
              onClick={() => setActiveTab('save')}
              className={`flex-1 px-3 py-2 text-[10px] font-medium transition-colors ${
                activeTab === 'save'
                  ? 'bg-green-500/20 text-green-300 border-b-2 border-green-400'
                  : 'text-green-400 hover:bg-green-500/10'
              }`}
            >
              💾 Save
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-3">
            {activeTab === 'preview' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <img 
                    src={lastDownloadResult.thumbnail} 
                    alt="Video thumbnail"
                    className="w-12 h-9 object-cover rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="36" viewBox="0 0 48 36" fill="%23374151"><rect width="48" height="36" fill="%23374151"/><text x="24" y="22" font-family="Arial" font-size="10" fill="%23d1d5db" text-anchor="middle">📹</text></svg>';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-medium text-green-300 truncate">{lastDownloadResult.title}</h4>
                    <div className="flex gap-2 text-[10px] text-green-400 mt-0.5">
                      <span>📏 {lastDownloadResult.duration}</span>
                      <span>📊 {lastDownloadResult.fileSize}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <a
                    href={lastDownloadResult.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-2 py-1.5 bg-green-600 hover:bg-green-700 text-white text-[10px] font-medium rounded text-center"
                  >
                    🔗 Open
                  </a>
                  <button
                    onClick={() => setActiveTab('save')}
                    className="px-2 py-1.5 bg-green-600/20 hover:bg-green-600/30 text-green-300 text-[10px] font-medium rounded border border-green-500/30"
                  >
                    💾 Save
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'save' && (
              <div className="space-y-2">
                <div className="text-xs text-green-300 font-medium mb-2">Save Options:</div>
                
                <div className="space-y-2">
                  {/* Direct Download */}
                  <div className="flex items-center justify-between p-2 bg-green-500/10 border border-green-500/20 rounded">
                    <div>
                      <div className="text-xs font-medium text-green-300">💾 Download</div>
                      <div className="text-[10px] text-green-400">Save to device</div>
                    </div>
                    <a
                      href={lastDownloadResult.downloadUrl}
                      download={lastDownloadResult.filename}
                      className="px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-[10px] font-medium rounded"
                    >
                      Save
                    </a>
                  </div>

                  {/* Copy Link */}
                  <div className="flex items-center justify-between p-2 bg-green-500/10 border border-green-500/20 rounded">
                    <div>
                      <div className="text-xs font-medium text-green-300">🔗 Copy Link</div>
                      <div className="text-[10px] text-green-400">Share download URL</div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin + lastDownloadResult.downloadUrl);
                        const btn = document.activeElement as HTMLButtonElement;
                        const originalText = btn.textContent;
                        btn.textContent = 'Copied!';
                        setTimeout(() => {
                          btn.textContent = originalText;
                        }, 2000);
                      }}
                      className="px-2 py-1 bg-green-600/20 hover:bg-green-600/30 text-green-300 text-[10px] font-medium rounded border border-green-500/30"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div className="text-[10px] text-green-500 bg-green-500/5 p-2 rounded border border-green-500/20">
                  💡 Right-click "Save" → "Save link as..." to choose location
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
