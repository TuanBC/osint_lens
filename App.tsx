import React, { useState, useRef, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import { generateId, fileToBase64 } from './utils/helpers';
import { sendMessageToGemini } from './services/geminiService';
import { Message, Sender, AnalysisMode, Attachment, MediaType } from './types';
import { Send, Paperclip, X, Video, AlertTriangle, Menu, FileAudio, FileText, ShieldCheck, Search, RefreshCcw } from 'lucide-react';

// --- SUB-COMPONENTS ---

const BootSequence: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 800);
          return 100;
        }
        return prev + Math.floor(Math.random() * 20);
      });
    }, 100);
    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-slate-50 z-[100] flex flex-col items-center justify-center font-sans text-slate-900">
      <div className="w-full max-w-lg p-10 bg-white border border-slate-200 shadow-2xl rounded-sm text-center relative overflow-hidden">
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 w-full h-1 bg-osint-accent"></div>
        
        <div className="mb-8 flex flex-col items-center justify-center gap-4">
          <div className="p-3 bg-slate-100 rounded-full border border-slate-200">
             <ShieldCheck size={48} className="text-osint-accent" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">OSINT LENS</h1>
            <p className="text-sm font-medium text-slate-500 uppercase tracking-widest mt-1">Bureau of Digital Verification</p>
          </div>
        </div>
        
        <div className="relative w-full bg-slate-100 h-1.5 mb-4 overflow-hidden rounded-full">
          <div 
            className="bg-osint-accent h-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex justify-between text-[10px] text-slate-400 font-mono uppercase tracking-wider">
          <span>Secure Connection...</span>
          <span>{Math.min(progress, 100)}%</span>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-100">
           <p className="text-[10px] text-slate-400 leading-relaxed">
             This system is for authorized use only. User activities are monitored.
             <br/>UNAUTHORIZED ACCESS IS PROHIBITED.
           </p>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP ---

const App: React.FC = () => {
  // Check session storage to skip boot sequence on refresh
  const [booted, setBooted] = useState(() => {
    try {
      return sessionStorage.getItem('osint_boot_complete') === 'true';
    } catch {
      return false;
    }
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: Sender.Bot,
      text: "**OSINT Lens** initialized.\n\nSystem is ready for multi-modal analysis. Upload media or documents to begin forensic verification.",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [mode, setMode] = useState<AnalysisMode>(AnalysisMode.DeepInvestigation);
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleBootComplete = () => {
    try {
      sessionStorage.setItem('osint_boot_complete', 'true');
    } catch {}
    setBooted(true);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, messages[messages.length - 1]?.text]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      try {
        const { base64, mimeType } = await fileToBase64(file);
        
        let type = MediaType.Image;
        if (file.type.startsWith('video/')) type = MediaType.Video;
        else if (file.type.startsWith('audio/')) type = MediaType.Audio;
        else if (file.type === 'application/pdf' || file.type.startsWith('text/')) type = MediaType.Document;
        
        setAttachments(prev => [...prev, {
          type,
          data: base64,
          mimeType: mimeType
        }]);

        if (mode !== AnalysisMode.DeepInvestigation) {
          setMode(AnalysisMode.DeepInvestigation);
        }
      } catch (e) {
        console.error("File processing failed", e);
        alert("Failed to process file.");
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
  };

  const handleReset = () => {
    if (messages.length > 1 && !window.confirm("CONFIRM SYSTEM RESET?\n\nThis will archive the current investigation and clear the workspace.")) {
      return;
    }
    // Generate a new ID for the welcome message to force a fresh render and animation
    setMessages([{
      id: `welcome-${generateId()}`,
      sender: Sender.Bot,
      text: "**OSINT Lens** initialized.\n\nSystem is ready for multi-modal analysis. Upload media or documents to begin forensic verification.",
      timestamp: new Date()
    }]);
    setAttachments([]);
    setInputText('');
    setIsLoading(false); // Reset loading state
    
    // Clear refs
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const executeSend = async (text: string, currentAttachments: Attachment[]) => {
    if ((!text.trim() && currentAttachments.length === 0) || isLoading) return;

    const newMessage: Message = {
      id: generateId(),
      sender: Sender.User,
      text: text,
      timestamp: new Date(),
      attachments: [...currentAttachments]
    };

    setMessages(prev => [...prev, newMessage]);
    
    // Clear inputs if it was a user manual send
    if (text === inputText) {
        setInputText('');
        setAttachments([]);
    }
    
    setIsLoading(true);
    
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
    }

    const botMessageId = generateId();
    setMessages(prev => [...prev, {
      id: botMessageId,
      sender: Sender.Bot,
      text: "",
      timestamp: new Date(),
      isThinking: true
    }]);

    try {
      let accumulatedText = "";
      const response = await sendMessageToGemini(
        newMessage.text,
        newMessage.attachments || [],
        mode,
        (chunkText) => {
          accumulatedText += chunkText;
          setMessages(prev => prev.map(msg => 
            msg.id === botMessageId 
              ? { ...msg, text: accumulatedText, isThinking: false }
              : msg
          ));
        },
        messages
      );

      setMessages(prev => prev.map(msg => 
        msg.id === botMessageId 
          ? { ...msg, text: response.text, groundingChunks: response.groundingChunks, isThinking: false }
          : msg
      ));

    } catch (error: any) {
       setMessages(prev => {
         const exists = prev.find(m => m.id === botMessageId);
         if (exists && !exists.text) {
           return prev.map(msg => msg.id === botMessageId ? {
             ...msg, text: `**System Error:** ${error.message}`, isThinking: false
           } : msg);
         }
         return prev.concat({
            id: generateId(), sender: Sender.Bot, text: `**System Error:** ${error.message}`, timestamp: new Date()
         });
       });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => {
    executeSend(inputText, attachments);
  };

  const handleReverseSearch = (src: string) => {
    // Determine if src is base64 or url
    if (src.startsWith('data:')) {
      const parts = src.split(',');
      const meta = parts[0];
      const base64 = parts[1];
      const mimeType = meta.split(':')[1].split(';')[0];
      
      const attachment: Attachment = {
        type: MediaType.Image,
        data: base64,
        mimeType: mimeType
      };
      
      executeSend("Perform a deep reverse image search on this specific image.", [attachment]);
    } else {
      // Assuming it is a URL
      executeSend(`Perform a reverse image search on this image source: ${src}`, []);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!booted) {
    return <BootSequence onComplete={handleBootComplete} />;
  }

  return (
    <div className="flex h-screen bg-osint-950 text-slate-900 overflow-hidden font-sans relative">
      <Sidebar 
        currentMode={mode} 
        setMode={setMode} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
      />
      
      <main className="flex-1 flex flex-col h-full relative z-20 transition-all duration-300">
        
        {/* Government Official Banner */}
        <div className="bg-slate-900 text-white text-[10px] font-bold text-center py-1 tracking-[0.2em] select-none z-40 uppercase border-b border-slate-700">
          Unclassified // For Official Use Only
        </div>

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-white flex justify-between items-center z-30 shadow-sm">
           <div className="flex items-center gap-3">
             <button 
               onClick={() => setIsSidebarOpen(true)}
               className="md:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
             >
               <Menu size={24} />
             </button>
             <div className="hidden md:block">
               <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-none">OSINT LENS</h2>
               <div className="text-[10px] text-slate-500 font-medium uppercase tracking-widest mt-0.5">Verification Dashboard</div>
             </div>
             <div className="md:hidden font-bold text-slate-900 tracking-tight">OSINT LENS</div>
           </div>
           
           <div className="flex items-center gap-4">
             <button 
                onClick={handleReset}
                className="flex items-center gap-2 p-2 md:px-3 md:py-1.5 text-slate-500 hover:text-osint-accent hover:bg-slate-100 rounded-md transition-all border border-transparent hover:border-slate-200"
                title="New Investigation"
             >
                <RefreshCcw size={16} />
                <span className="hidden md:inline text-xs font-bold uppercase tracking-wider">New Case</span>
             </button>

             <div className="hidden md:flex flex-col items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Protocol</span>
                <span className={`text-xs font-bold ${mode === AnalysisMode.DeepInvestigation ? 'text-osint-primary' : 'text-osint-warning'}`}>
                   {mode === AnalysisMode.DeepInvestigation ? 'DEEP TRACE' : 'QUICK SCAN'}
                </span>
             </div>
             <div className="h-8 w-[1px] bg-slate-200 hidden md:block"></div>
             <div className="w-8 h-8 rounded-full bg-osint-accent text-white flex items-center justify-center font-bold text-xs shadow-sm">
                OP
             </div>
           </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth relative bg-slate-50/50">
          <div className="max-w-4xl mx-auto relative z-10">
            {messages.map((msg, idx) => (
              <ChatMessage 
                key={msg.id} 
                message={msg} 
                isLast={idx === messages.length - 1} 
                onImageSearch={handleReverseSearch}
              />
            ))}
            <div ref={messagesEndRef} className="h-4" />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-white border-t border-slate-200 relative z-30">
          <div className="max-w-4xl mx-auto">
            
            {attachments.length > 0 && (
              <div className="flex gap-3 mb-4 overflow-x-auto pb-2 scrollbar-hide">
                {attachments.map((att, idx) => (
                  <div key={idx} className="relative group w-16 h-16 rounded-md overflow-hidden border border-slate-200 shrink-0 shadow-sm">
                    {att.type === MediaType.Image ? (
                      <img src={`data:${att.mimeType};base64,${att.data}`} className="w-full h-full object-cover" alt="preview" />
                    ) : (
                      <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-400">
                        {att.type === MediaType.Video ? <Video size={20} /> : 
                         att.type === MediaType.Audio ? <FileAudio size={20} /> : <FileText size={20} />}
                      </div>
                    )}
                    <button 
                      onClick={() => removeAttachment(idx)}
                      className="absolute top-0.5 right-0.5 z-30 bg-white text-slate-600 p-0.5 rounded shadow-sm hover:text-red-600 border border-slate-200 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="relative flex items-end gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200 focus-within:border-osint-primary focus-within:ring-1 focus-within:ring-osint-primary/20 transition-all duration-300">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-slate-500 hover:text-osint-primary hover:bg-white rounded-md transition-all border border-transparent hover:border-slate-200 hover:shadow-sm"
                title="Attach Evidence"
              >
                <Paperclip size={18} />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*,video/*,audio/*,application/pdf,text/plain" 
                onChange={handleFileUpload}
              />

              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Upload media & add source text/claims for accurate verification..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-slate-900 placeholder-slate-400 resize-none py-2.5 max-h-32 min-h-[44px] leading-relaxed custom-scrollbar outline-none text-sm"
                rows={1}
                style={{ height: 'auto', minHeight: '44px' }}
              />

              <button 
                onClick={handleSend}
                disabled={isLoading || (!inputText.trim() && attachments.length === 0)}
                className={`p-3 rounded-md transition-all duration-300 flex items-center justify-center ${
                  isLoading || (!inputText.trim() && attachments.length === 0)
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-osint-accent text-white hover:bg-osint-accentHover shadow-sm'
                }`}
              >
                {isLoading ? <AlertTriangle className="animate-pulse" size={18} /> : <Send size={18} />}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;