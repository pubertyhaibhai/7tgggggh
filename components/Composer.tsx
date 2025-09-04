'use client';
import { useRef, useState, useEffect } from 'react';

interface ComposerProps {
  onSend: (message: string) => void;
  onFiles: (files: FileList) => void;
  onDeepSearch: () => void;
  onYouTubeDownloader: () => void;
  onImageGenerator: (prompt: string) => void;
}
export default function Composer({ 
  onSend, 
  onFiles, 
  onDeepSearch, 
  onYouTubeDownloader, 
  onImageGenerator
}: ComposerProps){
  const [v,setV]=useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [deepSearchActive, setDeepSearchActive] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [showImageCancel, setShowImageCancel] = useState(false);
  const ref=useRef<HTMLInputElement>(null);
  const dropdownRef=useRef<HTMLDivElement>(null);
  const imageCancelRef=useRef<HTMLDivElement>(null);

  const send=()=>{ 
    const t=v.trim(); 
    if(!t) return; 
    setV(''); 
    if(deepSearchActive) {
      onDeepSearch?.();
      setDeepSearchActive(false);
    }
    if(imageMode) {
      onImageGenerator?.(t);
      setImageMode(false);
    } else {
      onSend(t);
    }
  };

  const handleFileSelect = () => {
    ref.current?.click();
    setShowDropdown(false);
  };

  const handleDeepSearchToggle = () => {
    setDeepSearchActive(!deepSearchActive);
    setShowDropdown(false);
  };

  const handleImageModeToggle = () => {
    setImageMode(true);
    setShowDropdown(false);
  };

  const handleImageCancel = () => {
    setImageMode(false);
    setShowImageCancel(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (imageCancelRef.current && !imageCancelRef.current.contains(event.target as Node)) {
        setShowImageCancel(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex gap-1.5 md:gap-2 items-center">
      <input ref={ref} type="file" multiple className="hidden" onChange={e=> e.target.files && onFiles(e.target.files)} />

      {/* Plus button with dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button 
          onClick={() => setShowDropdown(!showDropdown)} 
          className="px-2 md:px-3 py-2 md:py-3 rounded-lg border border-white/10 hover:border-white/20 text-xs md:text-sm flex items-center justify-center"
        >
          <span className="text-lg">+</span>
        </button>

        {/* Dropdown menu */}
        {showDropdown && (
          <div className="absolute bottom-full mb-2 left-0 bg-neutral-900 border border-white/10 rounded-lg shadow-lg min-w-[160px] z-10">
            <button 
              onClick={handleFileSelect}
              className="w-full px-3 py-2 text-left text-xs md:text-sm hover:bg-white/5 rounded-t-lg flex items-center gap-2 text-white"
            >
              📎 Send File/Media
            </button>
            <button 
              onClick={handleDeepSearchToggle}
              className={`w-full px-3 py-2 text-left text-xs md:text-sm hover:bg-white/5 flex items-center gap-2 ${deepSearchActive ? 'text-white bg-white/5' : 'text-white'}`}
            >
              Deep Search
            </button>
            <button 
              onClick={() => {
                onYouTubeDownloader?.();
                setShowDropdown(false);
              }}
              className="w-full px-3 py-2 text-left text-xs md:text-sm hover:bg-white/5 flex items-center gap-2 text-white"
            >
              📺 YouTube Downloader
            </button>
            <button 
              onClick={handleImageModeToggle}
              className="w-full px-3 py-2 text-left text-xs md:text-sm hover:bg-white/5 rounded-b-lg flex items-center gap-2 text-white"
            >
              🎨 Image Generator
            </button>
          </div>
        )}
      </div>



      <div className="flex-1 relative">
        <input 
          value={v} 
          onChange={e=>setV(e.target.value)} 
          onKeyDown={e=> e.key==='Enter' && send()} 
          placeholder={imageMode ? "Describe the image you want to generate..." : "Type a message…"}
          className={`w-full rounded-lg bg-neutral-900 border border-white/10 px-3 md:px-4 py-2 md:py-3 outline-none text-xs md:text-sm ${imageMode ? 'focus:border-purple-500/60 pr-16' : 'focus:border-[#D78AC5]/60'} ${deepSearchActive && !imageMode ? 'pr-20' : ''}`} 
        />

        {/* Deep Search indicator */}
        {deepSearchActive && !imageMode && (
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-[#D78AC5] text-xs font-medium">
            Deep Search
          </div>
        )}

        {/* Image mode indicator and cancel */}
        {imageMode && (
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2" ref={imageCancelRef}>
            <button
              onClick={() => setShowImageCancel(!showImageCancel)}
              className="text-purple-400 hover:text-purple-300 transition-colors"
              title="Image generation mode"
            >
              🎨
            </button>

            {showImageCancel && (
              <div className="absolute bottom-full mb-2 right-0 bg-neutral-900 border border-white/10 rounded-lg shadow-lg min-w-[100px] z-10">
                <button 
                  onClick={handleImageCancel}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-white/5 rounded-lg text-red-400"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <button onClick={send} className={`px-3 md:px-4 py-2 md:py-3 rounded-lg text-white text-xs md:text-sm ${imageMode ? 'bg-gradient-to-r from-purple-600 to-pink-600' : 'bg-gradient-to-r from-[#6B1B5C] to-[#D78AC5]'}`}>
        {imageMode ? 'Generate' : 'Send'}
      </button>
    </div>
  );
}