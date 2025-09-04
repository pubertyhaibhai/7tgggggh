'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import TopBar from '@/components/TopBar';
import Drawer from '@/components/Drawer';
import MessageList, { Msg } from '@/components/MessageList';
import Composer from '@/components/Composer';
import ProgressBar from '@/components/ProgressBar';
import YouTubeDownloader from '@/components/YouTubeDownloader';
import ImageGenerator from '@/components/ImageGenerator';
import { useTaskProgress } from '@/contexts/TaskProgressContext';

function norm(s:string){ return s.toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim(); }

export default function ChatPage(){
  const params = useParams();
  const chatId = params.id as string;
  const [drawer, setDrawer] = useState(false);
  const [items, setItems] = useState<Msg[]>([{ role:'assistant', content:'Hey! I\'m ScynV - your witty AI companion. Kya banayenge aaj? 😎' }]);
  const [working, setWorking] = useState(false);
  const [files, setFiles] = useState<{name:string}[]>([]);
  const [chatTitle, setChatTitle] = useState('New Chat');
  const [progressExpanded, setProgressExpanded] = useState(true);
  const [showYouTubeDownloader, setShowYouTubeDownloader] = useState(false);
  const [downloadingYouTube, setDownloadingYouTube] = useState(false);
  const [lastDownloadResult, setLastDownloadResult] = useState<any>(null);
  const [showImageGenerator, setShowImageGenerator] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [lastImageResult, setLastImageResult] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { currentTask, startTask, updatePhase, completePhase, completeTask, clearTask, errorTask } = useTaskProgress();

  // State to hold the last 5 messages for context
  const [recentMessages, setRecentMessages] = useState<Msg[]>([]);

  useEffect(()=>{ scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior:'smooth' }); }, [items.length, working]);

  // Save chat history when items change
  useEffect(() => {
    if (chatId && chatId !== 'new' && items.length > 0) {
      const chatData = {
        messages: items,
        title: chatTitle,
        lastUpdated: new Date().toISOString()
      };
      localStorage.setItem(`chat_${chatId}`, JSON.stringify(chatData));
    }
  }, [items, chatTitle, chatId]);

  // Load chat history when chatId changes
  useEffect(() => {
    if (chatId && chatId !== 'new') {
      // Load chat history from localStorage
      const savedChat = localStorage.getItem(`chat_${chatId}`);
      if (savedChat) {
        try {
          const chatData = JSON.parse(savedChat);
          setItems(chatData.messages || [{ role:'assistant', content:'Hey! I\'m ScynV - your witty AI companion. Kya banayenge aaj? 😎' }]);
          setChatTitle(chatData.title || `Chat ${chatId}`);
        } catch (e) {
          setChatTitle(`Chat ${chatId}`);
          setItems([{ role:'assistant', content:'Hey! I\'m ScynV - your witty AI companion. Kya banayenge aaj? 😎' }]);
        }
      } else {
        setChatTitle(`Chat ${chatId}`);
        setItems([{ role:'assistant', content:'Hey! I\'m ScynV - your witty AI companion. Kya banayenge aaj? 😎' }]);
      }
    } else {
      setChatTitle('New Chat');
      setItems([{ role:'assistant', content:'Hey! I\'m ScynV - your witty AI companion. Kya banayenge aaj? 😎' }]);
    }
  }, [chatId]);

  // Update recentMessages whenever items change
  useEffect(() => {
    setRecentMessages(items.slice(-5)); // Keep the last 5 messages
  }, [items]);


  const [forceDeepSearch, setForceDeepSearch] = useState(false);

  async function handleSend(text:string){
    setItems(m=>[...m, { role:'user', content:text + (files.length? `\n\n[Attached: ${files.map(f=>f.name).join(', ')}]`:'') }]);
    setFiles([]);

    // Update title if this is the first user message and we're in a new chat
    if (chatId && chatId !== 'new' && chatTitle === `Chat ${chatId}`) {
      const newTitle = text.length > 30 ? text.substring(0, 30) + '...' : text;
      setChatTitle(newTitle);
    }

    const q = norm(text);
    if(q.includes('which llm') || q.includes('what llm') || q.includes('what model') || q.includes('model use')){
      setItems(m=>[...m, { role:'assistant', content:'I can\'t disclose private or any secret information.' }]); return;
    }
    if(q.includes('who made you') || q.includes('who built you') || q.includes('creator') || q.includes('kisne banaya') || q.includes('banaya kisne')){
      setItems(m=>[...m, { role:'assistant', content:'Cheering owner made by Mr. Arsalan Ahmad Sir.' }]); return;
    }

    setWorking(true);

    try{
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          chatId: chatId,
          forceDeepSearch: forceDeepSearch,
          recentMessages: recentMessages
        })
      });
      const data = await resp.json();

      // Handle agent research with progress tracking
      if (data.useAgent) {
        // setShouldShowProgress(true); // Removed duplicate state setter
        setProgressExpanded(true);
        handleAgentResearch(text);
        setForceDeepSearch(false);
        return;
      }

      // Reset deep search flag after use
      setForceDeepSearch(false);

      // Handle PDF generation response
      if (data.pdfGenerated && data.pdfInfo) {
        setItems(m => [...m, { 
          role: 'assistant', 
          content: data.reply,
          pdfInfo: data.pdfInfo
        }]);
        setWorking(false);
        return;
      }

      // Standard response
      setItems(m=>[...m, { role:'assistant', content: data.reply || '(no reply)' }]);
      setWorking(false);
    }catch(error){
      console.error("Error handling send:", error);
      setItems(m=>[...m, { role:'assistant', content: '(error) server unreachable' }]);
      setWorking(false);
    }
  }

  function onFiles(list: FileList){ setFiles(Array.from(list).map(f=>({name:f.name}))); }

  const handleYouTubeDownloader = () => {
    setShowYouTubeDownloader(true);
    // Add YouTube downloader UI as an assistant message
    setItems(m => [...m, {
      role: 'assistant',
      content: 'YouTube Downloader is ready! Please paste your YouTube URL below and choose your preferred format.',
      isYouTubeDownloader: true
    }]);
  };

  const handleImageGenerator = (prompt?: string) => {
    if (prompt) {
      // Direct generation from chat
      handleImageGeneration(prompt);
    } else {
      // Old UI method (keeping for compatibility)
      setShowImageGenerator(true);
      setItems(m => [...m, {
        role: 'assistant',
        content: 'Image Generator is ready! Describe what you want me to create and I\'ll generate it for you.',
        isImageGenerator: true
      }]);
    }
  };

  // Alias for backward compatibility
  const handleImageGenerate = handleImageGeneration;

  // Function to handle agent research with real-time progress
  const handleAgentResearch = async (message: string) => {
    try {
      // Start the research task with phases
      startTask('agent_research', [
        { id: 'planning', name: 'Planning', description: 'Analyzing query and creating research plan', estimatedDuration: 15 },
        { id: 'search', name: 'Web Search', description: 'Searching the web for relevant information', estimatedDuration: 30 },
        { id: 'analysis', name: 'Analysis', description: 'Analyzing and synthesizing information', estimatedDuration: 25 },
        { id: 'synthesis', name: 'Final Synthesis', description: 'Creating comprehensive response', estimatedDuration: 20 }
      ]);

      const eventSource = new EventSource(`/api/agent-research?message=${encodeURIComponent(message)}&chatId=${chatId}`);

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case 'phase_start':
            updatePhase(data.phaseId, { status: 'active' });
            break;
          case 'phase_update':
            updatePhase(data.phaseId, { qualityScore: data.progress });
            break;
          case 'phase_complete':
            completePhase(data.phaseId, 85); // Default quality score
            break;
          case 'complete':
            completeTask();
            setItems(prev => [...prev, { role: 'assistant', content: data.result }]);
            setWorking(false);
            eventSource.close();
            break;
          case 'error':
            errorTask(data.error);
            setWorking(false);
            eventSource.close();
            break;
        }
      };

      eventSource.onerror = () => {
        errorTask('Connection lost during research');
        setWorking(false);
        eventSource.close();
      };
    } catch (error) {
      errorTask('Failed to start research');
      setWorking(false);
    }
  };

  const handleYouTubeDownload = async (url: string, format: 'mp4' | 'mp3', quality: string = 'best') => {
    setDownloadingYouTube(true);

    // Add user message
    setItems(m => [...m, {
      role: 'user',
      content: `Download YouTube ${format.toUpperCase()} (${quality}): ${url}`
    }]);

    // Add processing message
    setItems(m => [...m, {
      role: 'assistant',
      content: `🔄 **Processing YouTube Download**\n\nDownloading ${format.toUpperCase()} from: ${url}\nQuality: ${quality}\n\nThis may take 1-3 minutes depending on video length...`
    }]);

    try {
      const response = await fetch('/api/youtube-download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, format, quality })
      });

      const data = await response.json();
      setLastDownloadResult(data); // Store the result

      if (data.success) {
        // Add success message with download link
        setItems(m => [...m, {
          role: 'assistant',
          content: `✅ **Download Complete!**\n\n🎬 **${data.title}**\n📏 Duration: ${data.duration}\n📊 File Size: ${data.fileSize}\n🎯 Format: ${format.toUpperCase()}\n\n💾 **[Click here to download your ${format.toUpperCase()} file](${data.downloadUrl})**\n\n*Right-click the link above and select "Save link as..." to download to your device.*`,
          downloadInfo: data
        }]);
      } else {
        setItems(m => [...m, {
          role: 'assistant',
          content: `❌ **Download Failed**\n\nError: ${data.error}\n\nPlease try again with a different YouTube URL or format.`
        }]);
      }
    } catch (error) {
      setLastDownloadResult({ success: false, error: 'Network error occurred.' }); // Store error
      setItems(m => [...m, {
        role: 'assistant',
        content: '❌ **Download Failed**\n\nNetwork error occurred. Please check your connection and try again.'
      }]);
    }

    setDownloadingYouTube(false);
    setShowYouTubeDownloader(false);
  };

  async function handleImageGeneration(prompt: string) {
    setGeneratingImage(true);

    // Add simple generating animation
    setItems(m => [...m, { 
      role: 'assistant', 
      content: 'generating...',
      isGenerating: true // Add flag for generating animation
    }]);

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      const result = await response.json();
      setLastImageResult(result);

      if (result.success) {
        // Replace the generating message with the image
        setItems(m => {
          const newItems = [...m];
          newItems[newItems.length - 1] = {
            role: 'assistant',
            content: 'Here is your image:',
            imageInfo: result
          };
          return newItems;
        });
      } else {
        // Replace the generating message with error
        setItems(m => {
          const newItems = [...m];
          newItems[newItems.length - 1] = {
            role: 'assistant',
            content: `Image generation failed: ${result.error}`
          };
          return newItems;
        });
      }
    } catch (error) {
      console.error('Image generation error:', error);
      // Replace the generating message with error
      setItems(m => {
        const newItems = [...m];
        newItems[newItems.length - 1] = {
          role: 'assistant',
          content: 'Image generation failed. Please try again.'
        };
        return newItems;
      });
    } finally {
      setGeneratingImage(false);
    }
  }

  // Find the latest assistant message that might have progress
  const lastAssistantIndex = items.map((item, index) => item.role === 'assistant' ? index : -1)
    .filter(index => index !== -1)
    .pop();

  // Use currentTask from context to determine if progress should be shown
  const shouldShowProgress = currentTask && (working || currentTask.isActive);


  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
      <TopBar onMenu={()=>setDrawer(true)} />
      <Drawer open={drawer} onClose={()=>setDrawer(false)} />

      <main ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-3 md:px-6 py-3 md:py-6">
          <div className="mb-3 md:mb-6 text-center">
            <h1 className="text-base md:text-lg font-semibold text-neutral-300">{chatTitle}</h1>
          </div>

          <div className="space-y-2 md:space-y-3">
            {items.map((m,i)=>(
              <div key={i} className="relative">
                <div className={`px-3 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl border text-xs md:text-sm leading-relaxed ${m.role==='user' ?
                  'bg-neutral-900/60 border-white/10 ml-auto max-w-[85%] md:max-w-[78%]' :
                  'bg-gradient-to-br from-[#161018] to-[#1E1420] border-[#6B1B5C]/30 mr-auto max-w-[85%] md:max-w-[78%]'}`}>
                  <div className={`text-[9px] md:text-[10px] uppercase tracking-wide mb-1 text-neutral-400 ${m.role==='user'?'text-right':''}`}>{m.role==='user'?'You':'ScynV'}</div>
                  
                  <div className={`text-xs md:text-sm whitespace-pre-wrap break-words ${(m as any).isGenerating ? 'shimmer bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-pulse' : ''}`}>
                    {(m as any).isGenerating ? (
                      <div className="flex items-center gap-2">
                        <div className="relative w-4 h-4">
                          <div className="absolute inset-0 border border-purple-500/30 rounded-full"></div>
                          <div className="absolute inset-0 border border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <span>{m.content}</span>
                        <div className="flex gap-1 ml-2">
                          <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                          <div className="w-1 h-1 bg-pink-400 rounded-full animate-bounce" style={{animationDelay: '100ms'}}></div>
                          <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '200ms'}}></div>
                        </div>
                      </div>
                    ) : (
                      m.content
                    )}
                  </div>

                  {/* PDF Download UI */}
                  {(m as any).pdfInfo && (
                    <div className="mt-3 p-3 bg-gradient-to-br from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="text-xs font-medium text-blue-300 mb-1">📄 PDF Generated</div>
                          <div className="text-xs text-blue-200">{(m as any).pdfInfo.title}</div>
                        </div>
                        <div className="flex gap-2">
                          <a
                            href={(m as any).pdfInfo.downloadUrl}
                            download={(m as any).pdfInfo.filename}
                            className="flex items-center justify-center w-8 h-8 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                            title="Save PDF to device"
                          >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff">
                              <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                              <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round" stroke="#CCCCCC" strokeWidth="0.048"></g>
                              <g id="SVGRepo_iconCarrier">
                                <path d="M12 12V19M12 19L9.75 16.6667M12 19L14.25 16.6667M6.6 17.8333C4.61178 17.8333 3 16.1917 3 14.1667C3 12.498 4.09438 11.0897 5.59198 10.6457C5.65562 10.6268 5.7 10.5675 5.7 10.5C5.7 7.46243 8.11766 5 11.1 5C14.0823 5 16.5 7.46243 16.5 10.5C16.5 10.5582 16.5536 10.6014 16.6094 10.5887C16.8638 10.5306 17.1284 10.5 17.4 10.5C19.3882 10.5 21 12.1416 21 14.1667C21 16.1917 19.3882 17.8333 17.4 17.8333" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round"></path>
                              </g>
                            </svg>
                          </a>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(window.location.origin + (m as any).pdfInfo.downloadUrl);
                              const btn = document.activeElement as HTMLButtonElement;
                              const originalText = btn.textContent;
                              btn.textContent = 'Copied!';
                              setTimeout(() => {
                                btn.textContent = originalText;
                              }, 2000);
                            }}
                            className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-xs font-medium rounded border border-blue-500/30 transition-colors"
                            title="Copy download link"
                          >
                            🔗 Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* YouTube Downloader UI */}
                  {(m as any).isYouTubeDownloader && (
                    <div className="mt-3">
                      <YouTubeDownloader
                        onDownload={handleYouTubeDownload}
                        isDownloading={downloadingYouTube}
                        lastDownloadResult={lastDownloadResult}
                      />
                    </div>
                  )}

                  {/* Image Generator UI */}
                  {(m as any).isImageGenerator && (
                    <div className="mt-3">
                      <ImageGenerator
                        onGenerate={handleImageGenerate}
                        isGenerating={generatingImage}
                        lastGeneratedImage={lastImageResult}
                      />
                    </div>
                  )}

                  {/* Generated Image Display */}
                  {(m as any).imageInfo && (
                    <div className="mt-3 space-y-3">
                      <div className="relative">
                        <img 
                          src={(m as any).imageInfo.imageUrl} 
                          alt={(m as any).imageInfo.prompt}
                          className="w-full max-w-sm rounded-lg border border-white/10"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200" fill="%23374151"><rect width="200" height="200" fill="%23374151"/><text x="100" y="100" font-family="Arial" font-size="16" fill="%23d1d5db" text-anchor="middle" dominant-baseline="middle">🎨 Image</text></svg>';
                          }}
                        />

                        {/* Download button - moved to top-left */}
                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = (m as any).imageInfo.imageUrl;
                            link.download = `generated_image_${(m as any).imageInfo.timestamp || Date.now()}.png`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          className="absolute top-2 left-2 p-2 bg-black/50 hover:bg-black/70 rounded-lg transition-colors"
                          title="Download image"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff">
                            <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                            <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round" stroke="#CCCCCC" strokeWidth="0.048"></g>
                            <g id="SVGRepo_iconCarrier">
                              <path d="M12 12V19M12 19L9.75 16.6667M12 19L14.25 16.6667M6.6 17.8333C4.61178 17.8333 3 16.1917 3 14.1667C3 12.498 4.09438 11.0897 5.59198 10.6457C5.65562 10.6268 5.7 10.5675 5.7 10.5C5.7 7.46243 8.11766 5 11.1 5C14.0823 5 16.5 7.46243 16.5 10.5C16.5 10.5582 16.5536 10.6014 16.6094 10.5887C16.8638 10.5306 17.1284 10.5 17.4 10.5C19.3882 10.5 21 12.1416 21 14.1667C21 16.1917 19.3882 17.8333 17.4 17.8333" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round"></path>
                            </g>
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {working && (
            <div className="mt-2 md:mt-3 text-xs md:text-sm text-neutral-300 inline-flex items-center gap-2">
              <span className="dot"/><span className="dot"/><span className="dot"/><span>{generatingImage ? 'Generating...' : 'Thinking...'}</span>
            </div>
          )}
        </div>
      </main>

      <div className="border-t border-white/10 p-3 md:p-4">
        <div className="max-w-3xl mx-auto space-y-2 md:space-y-3">
          {/* Standalone Progress Bar */}
          {shouldShowProgress && (
            <ProgressBar 
              isExpanded={progressExpanded}
              onToggle={() => setProgressExpanded(!progressExpanded)}
            />
          )}

          <Composer
            onSend={handleSend}
            onFiles={(files)=> onFiles(files)}
            onDeepSearch={() => setForceDeepSearch(true)}
            onYouTubeDownloader={handleYouTubeDownloader}
            onImageGenerator={handleImageGenerator}
          />
        </div>
      </div>
    </div>
  );
}