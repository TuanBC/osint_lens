import React, { useState, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Sender, GroundingChunk } from '../types';
import { formatTime } from '../utils/helpers';
import { Bot, User, MapPin, ExternalLink, Image as ImageIcon, Search, ShieldAlert, Calendar, Map as MapIcon, CheckCircle2, ChevronDown, ChevronRight, Terminal, Camera, Navigation, FileText, FileVideo, Lock, Radar, Radio, ScanFace, Download, Activity, FileCheck, Search as SearchIcon, Globe, BrainCircuit, Scan, Stamp } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  isLast?: boolean;
  onImageSearch?: (src: string) => void;
}

// --- SUB-COMPONENTS ---

const VerdictStamp: React.FC<{ status: string; position: 'top' | 'bottom' }> = ({ status, position }) => {
  const normalized = status.toLowerCase();
  let colorClass = "text-slate-400 border-slate-400";
  let label = status.replace(/[\[\]]/g, ''); 

  if (normalized.includes("authentic")) {
    colorClass = "text-emerald-700 border-emerald-700 mix-blend-multiply";
    label = "VERIFIED AUTHENTIC";
  } else if (normalized.includes("fake") || normalized.includes("manipulated")) {
    colorClass = "text-red-700 border-red-700 mix-blend-multiply";
    label = "FORGERY DETECTED";
  } else if (normalized.includes("ai") && normalized.includes("generated")) {
    colorClass = "text-purple-700 border-purple-700 mix-blend-multiply";
    label = "SYNTHETIC MEDIA";
  } else if (normalized.includes("misattributed")) {
    colorClass = "text-amber-700 border-amber-700 mix-blend-multiply";
    label = "MISATTRIBUTED";
  } else if (normalized.includes("inconclusive")) {
    colorClass = "text-slate-500 border-slate-500 mix-blend-multiply";
    label = "INCONCLUSIVE";
  }

  if (position === 'top') {
    return (
      <div className="absolute top-4 right-4 md:top-8 md:right-10 pointer-events-none select-none z-20 animate-fade-in-up">
        <div className={`transform rotate-[-12deg] opacity-80 p-1 border-4 rounded-sm ${colorClass} shadow-sm`}>
          <div className={`border py-1 px-3 md:px-6 md:py-2 text-center font-black uppercase tracking-widest text-xs md:text-lg whitespace-nowrap ${colorClass}`}>
            {label}
          </div>
        </div>
      </div>
    );
  }

  // Bottom Stamp - Footer Style
  return (
    <div className="mt-8 mb-2 flex justify-end animate-fade-in-up">
      <div className={`relative group opacity-90 p-2 border-4 border-double rounded-sm ${colorClass} transform rotate-[-2deg]`}>
        <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 mb-1 border-b border-current pb-1 w-full justify-center">
                <Stamp size={12} className="opacity-70" />
                <span className="text-[8px] uppercase font-bold tracking-[0.2em] opacity-80">Final Classification</span>
            </div>
            <div className={`text-base md:text-xl font-black uppercase tracking-widest whitespace-nowrap px-2 ${colorClass}`}>
              {label}
            </div>
            <div className="text-[8px] font-mono mt-1 opacity-60 w-full text-right">
                OSINT-LENS-VERIFIED
            </div>
        </div>
      </div>
    </div>
  );
};

const GroundingSource: React.FC<{ chunk: GroundingChunk, index: number }> = ({ chunk, index }) => {
  if (chunk.web && chunk.web.uri) {
    return (
      <a 
        href={chunk.web.uri} 
        target="_blank" 
        rel="noopener noreferrer"
        className="group flex items-center gap-2 px-3 py-2 bg-slate-50 hover:bg-white border border-slate-200 hover:border-osint-primary rounded-md transition-all duration-200"
        title={chunk.web.uri}
      >
        <span className="flex items-center justify-center w-4 h-4 rounded-sm bg-slate-200 text-[9px] font-bold text-slate-600 group-hover:bg-osint-primary group-hover:text-white transition-colors">
          {index + 1}
        </span>
        <span className="text-xs font-medium text-slate-600 group-hover:text-osint-primary transition-colors truncate max-w-[180px]">
          {chunk.web.title || "Verified Source"}
        </span>
        <ExternalLink size={10} className="text-slate-400 group-hover:text-osint-primary" />
      </a>
    );
  }
  return null;
};

const MapCard: React.FC<{ chunk: GroundingChunk }> = ({ chunk }) => {
  if (!chunk.maps || !chunk.maps.uri) return null;
  
  return (
    <div className="w-full my-4 rounded-lg overflow-hidden border border-slate-200 bg-white shadow-sm group hover:shadow-md transition-all">
      <div className="h-32 bg-slate-100 relative flex items-center justify-center overflow-hidden">
         <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:20px_20px]"></div>
         <div className="z-10 flex flex-col items-center gap-2">
            <div className="relative transform group-hover:-translate-y-1 transition-transform duration-300">
                <MapPin size={32} className="text-osint-error drop-shadow-sm" />
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-black/20 rounded-full blur-[2px]"></div>
            </div>
         </div>
         <a 
          href={chunk.maps.uri}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-3 right-3 px-3 py-1.5 bg-white text-slate-800 text-xs font-bold rounded shadow-sm hover:shadow hover:text-osint-primary border border-slate-200 flex items-center gap-1.5 transition-all z-20"
         >
           View on Maps <ExternalLink size={10} />
         </a>
      </div>
      <div className="p-3 bg-white border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Navigation size={14} className="text-osint-primary" />
          {chunk.maps.title || "Identified Location"}
        </h3>
        {chunk.maps.placeAnswerSources?.reviewSnippets?.[0]?.reviewText && (
          <p className="text-xs text-slate-500 mt-1 italic pl-3 border-l-2 border-slate-200">
            "{chunk.maps.placeAnswerSources.reviewSnippets[0].reviewText}"
          </p>
        )}
      </div>
    </div>
  );
};

const VisualEvidenceImage: React.FC<any> = (props) => {
  const [error, setError] = useState(false);
  const altText = props.alt || "";
  const onSearch = props.onSearch;
  
  let type = "EVIDENCE";
  let caption = altText;

  if (altText.includes(":")) {
    const parts = altText.split(":");
    const potentialType = parts[0].trim().toUpperCase();
    if (['MATCH', 'RELATED', 'MAP', 'CONTEXT'].includes(potentialType)) {
      type = potentialType;
      caption = parts.slice(1).join(":").trim();
    }
  }

  let headerColor = "text-osint-accent";
  let headerText = "VISUAL EVIDENCE";
  let borderColor = "border-slate-200";
  let bgColor = "bg-slate-50";
  let Icon = ImageIcon;

  if (type === "MATCH") {
    headerColor = "text-osint-success";
    headerText = "CONFIRMED VISUAL MATCH";
    borderColor = "border-green-200";
    bgColor = "bg-green-50";
    Icon = CheckCircle2;
  } else if (type === "RELATED" || type === "CONTEXT") {
    headerColor = "text-osint-primary";
    headerText = "RELATED REFERENCE";
    borderColor = "border-blue-200";
    bgColor = "bg-blue-50";
    Icon = FileVideo;
  } else if (type === "MAP") {
    headerColor = "text-osint-warning";
    headerText = "GEOLOCATION REF";
    borderColor = "border-amber-200";
    bgColor = "bg-amber-50";
    Icon = MapIcon;
  }

  if (error) {
    return (
      <div className={`my-3 p-3 border ${borderColor} ${bgColor} rounded-md flex items-center gap-3`}>
         <div className={`w-8 h-8 rounded flex items-center justify-center bg-white ${headerColor} border border-slate-200`}>
            <Camera size={16} />
         </div>
         <div className="flex-1 min-w-0">
            <div className={`text-[10px] font-bold ${headerColor} uppercase tracking-wider`}>{headerText}</div>
            <div className="text-xs text-slate-500 truncate">{caption || "View source image"}</div>
         </div>
         <a href={props.src} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-400 hover:text-osint-primary bg-white rounded border border-slate-200 shadow-sm">
           <ExternalLink size={14} />
         </a>
      </div>
    );
  }

  return (
    <div className={`my-4 border ${borderColor} rounded-lg overflow-hidden bg-white shadow-sm break-inside-avoid`}>
      <div className={`flex items-center gap-2 px-3 py-2 ${bgColor} border-b ${borderColor}`}>
        <Icon size={12} className={headerColor} />
        <span className={`text-[10px] uppercase font-bold tracking-wider ${headerColor}`}>{headerText}</span>
      </div>
      <div className="relative group p-2 bg-slate-50/50">
        <img 
          src={props.src} 
          alt={caption}
          className="w-full h-auto max-h-[400px] object-contain rounded border border-slate-100" 
          onError={() => setError(true)}
        />
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all z-10">
           {onSearch && (
              <button 
                onClick={(e) => { e.preventDefault(); onSearch(props.src); }}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/90 text-white text-xs font-bold uppercase tracking-wider rounded shadow-md hover:bg-osint-primary backdrop-blur-sm transition-colors border border-white/20"
              >
                <Scan size={12} /> Reverse Search
              </button>
           )}
           <a 
            href={props.src} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="p-1.5 bg-white text-slate-700 rounded shadow-md hover:text-osint-primary border border-slate-200"
            title="Open Original Source"
          >
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
      {caption && (
        <div className="px-3 py-2 text-xs text-slate-600 bg-white border-t border-slate-100 font-medium">
          {caption}
        </div>
      )}
    </div>
  );
};

const LinkRenderer: React.FC<any> = ({ href, children, onSearch }) => {
  if (href && (href.endsWith('.jpg') || href.endsWith('.png') || href.endsWith('.jpeg') || href.endsWith('.webp') || href.endsWith('.avif'))) {
    return <VisualEvidenceImage src={href} alt="Visual Evidence" onSearch={onSearch} />;
  }

  return (
    <a 
      href={href} 
      target="_blank" 
      rel="noopener noreferrer" 
      className="inline-flex items-center gap-1 px-1 rounded hover:bg-slate-100 text-osint-primary hover:underline underline-offset-2 transition-colors text-xs font-semibold"
    >
      {children} <ExternalLink size={10} className="inline" />
    </a>
  );
};

const ReportHeader: React.FC<any> = ({ children }) => {
  const text = String(children);
  let Icon = Search;
  let colorClass = "text-slate-900 border-slate-900";

  if (text.includes("Executive Verdict")) { Icon = ShieldAlert; colorClass = "text-osint-accent border-osint-accent"; }
  else if (text.includes("Timeline")) { Icon = Calendar; colorClass = "text-slate-700 border-slate-300"; }
  else if (text.includes("Visual Evidence") || text.includes("Citations")) { Icon = ImageIcon; colorClass = "text-slate-700 border-slate-300"; }
  else if (text.includes("Geolocation")) { Icon = MapIcon; colorClass = "text-slate-700 border-slate-300"; }
  else if (text.includes("Forensic")) { Icon = FileCheck; colorClass = "text-slate-700 border-slate-300"; }
  else if (text.includes("Logic Trace")) { Icon = Terminal; colorClass = "text-slate-500 border-slate-200"; }

  return (
    <h2 className={`flex items-center gap-2 text-sm font-bold uppercase tracking-wider mt-8 mb-4 pb-2 border-b-2 ${colorClass} break-after-avoid`}>
      <Icon size={16} className="opacity-80" />
      {children}
    </h2>
  );
};

const ThinkingPanel: React.FC<{ content: string; isOpenDefault?: boolean }> = ({ content, isOpenDefault = false }) => {
  const [isOpen, setIsOpen] = useState(isOpenDefault);
  
  // Clean content to remove redundant headers if present
  const cleanContent = content.replace(/^## 🧠 Logic Trace\s*/i, '');

  return (
    <div className="mb-4 w-full">
      <div className="inline-block">
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-md transition-all group shadow-sm"
          >
            <div className={`p-1 rounded-sm ${isOpen ? 'bg-osint-primary text-white' : 'bg-slate-200 text-slate-500'}`}>
                 <BrainCircuit size={12} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 group-hover:text-slate-700">
               {isOpen ? 'Hide Analyst Thinking' : 'View Analyst Thinking'}
            </span>
            {isOpen ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
          </button>
      </div>
      
      {isOpen && (
        <div className="mt-2 p-4 bg-slate-100/50 border border-slate-200 rounded-sm text-slate-600 animate-fade-in-up relative">
           {/* Tech decoration */}
           <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-slate-300"></div>
           
           <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-200 border-dashed">
              <Terminal size={12} className="text-slate-400" />
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">System Logic Trace</span>
           </div>
           <div className="prose prose-sm max-w-none prose-p:text-xs prose-li:text-xs font-mono text-slate-600">
              <ReactMarkdown>{cleanContent}</ReactMarkdown>
           </div>
        </div>
      )}
    </div>
  );
};

const ThinkingIndicator: React.FC = () => {
  const [step, setStep] = useState(0);
  
  const steps = [
    { text: "ESTABLISHING SECURE UPLINK", icon: Lock },
    { text: "SCANNING GLOBAL DATABASES", icon: Globe }, 
    { text: "ANALYZING VISUAL MATCHES", icon: ImageIcon },
    { text: "CROSS-REFERENCING MAPS", icon: MapIcon },
    { text: "DETECTING SYNTHETIC ARTIFACTS", icon: ScanFace },
    { text: "COMPILING FINAL REPORT", icon: FileText },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((prev) => (prev + 1) % steps.length);
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  const CurrentIcon = steps[step].icon;

  return (
    <div className="flex flex-col gap-2 mb-4 p-4 rounded-md bg-white border border-slate-200 shadow-sm animate-pulse max-w-sm">
       <div className="flex items-center gap-3 text-osint-primary">
          <CurrentIcon size={16} />
          <span className="font-bold text-xs tracking-widest uppercase">
             {steps[step].text}...
          </span>
       </div>
       <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-osint-primary w-24 animate-[translateX_1s_ease-in-out_infinite]" style={{ transform: 'translateX(-100%)', animationName: 'slide' }}></div>
       </div>
    </div>
  );
};

// --- MAIN COMPONENT ---

const ChatMessage: React.FC<ChatMessageProps> = ({ message, isLast, onImageSearch }) => {
  const isUser = message.sender === Sender.User;
  // Check if ID starts with 'welcome' to support dynamic welcome IDs (e.g. welcome-123456)
  const isWelcome = message.id.startsWith('welcome');
  
  // Logic to separate Thinking Trace from Report
  let logicTraceContent: string | null = null;
  let mainContent = message.text;

  const REPORT_DELIMITER = "--- REPORT START ---";

  if (!isUser) {
    // If the message contains the delimiter, split it cleanly
    if (message.text.includes(REPORT_DELIMITER)) {
      const parts = message.text.split(REPORT_DELIMITER);
      logicTraceContent = parts[0].trim();
      mainContent = parts[1].trim();
    } 
    // Handling the streaming state where delimiter hasn't arrived yet
    else if (message.text.startsWith("## 🧠 Logic Trace")) {
       // Assume everything is logic trace until we see the report start
       logicTraceContent = message.text;
       mainContent = ""; // Hide content from main bubble while thinking
    }
  }

  // Extract Verdict Status for Stamp (only if we have main content)
  const statusRegex = /\*\*Status:\*\*\s*(?:\[)?(.*?)(?:\])?(?:\n|$)/i;
  const statusMatch = mainContent.match(statusRegex);
  const verdictStatus = statusMatch ? statusMatch[1].trim() : null;

  const mapChunks = message.groundingChunks?.filter(c => c.maps) || [];
  const webChunks = message.groundingChunks?.filter(c => c.web) || [];
  const hasExternalData = mapChunks.length > 0 || webChunks.length > 0;

  const downloadReport = () => {
    const element = document.createElement("a");
    const file = new Blob([message.text], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `OSINT-Report-${message.id}.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Define components with useMemo to prevent re-renders, closing over onImageSearch
  const markdownComponents = useMemo(() => ({
    a: (props: any) => <LinkRenderer {...props} onSearch={onImageSearch} />,
    img: (props: any) => <VisualEvidenceImage {...props} onSearch={onImageSearch} />,
    h2: ReportHeader,
    ul: ({children}: any) => <ul className="list-disc list-outside pl-5 space-y-2 my-3">{children}</ul>,
    li: ({children}: any) => <li className="pl-1 marker:text-slate-400">{children}</li>,
    strong: ({children}: any) => <strong className="font-bold text-slate-900">{children}</strong>,
    blockquote: ({children}: any) => <blockquote className="border-l-4 border-osint-primary pl-4 py-1 my-4 bg-slate-50 text-slate-700 italic rounded-r text-xs">{children}</blockquote>,
    code: ({children}: any) => <code className={`${isUser ? 'bg-blue-800 text-blue-200' : 'bg-slate-100 text-slate-600 border border-slate-200'} px-1 py-0.5 rounded font-mono text-[10px] tracking-tight`}>{children}</code>
  }), [isUser, onImageSearch]);

  return (
    <div className={`flex flex-col gap-1 mb-8 animate-fade-in-up ${isUser ? 'items-end' : 'items-start'}`}>
      
      {/* Label */}
      <div className={`flex items-center gap-2 px-1 mb-1 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
          {isUser ? 'OPERATOR' : 'SYSTEM RESPONSE'} • {formatTime(message.timestamp)}
        </span>
      </div>

      <div className={`max-w-[90%] md:max-w-[85%] w-full flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        
        {message.isThinking && (
          <div className="w-full">
            <ThinkingIndicator />
          </div>
        )}

        {/* THINKING PANEL (Logic Trace) - Only shown if logic content exists */}
        {!isUser && logicTraceContent && (
          <ThinkingPanel content={logicTraceContent} isOpenDefault={!mainContent} />
        )}

        {/* MAIN REPORT BUBBLE */}
        {(mainContent || message.attachments?.length > 0) && (
           <div className={`relative overflow-hidden ${
             isUser 
               ? 'bg-osint-accent text-white rounded-2xl rounded-tr-sm p-4 shadow-md' 
               : 'bg-white border border-slate-200 text-slate-800 rounded-sm shadow-sm w-full p-6 md:p-8'
           }`}>
             
             {!isUser && verdictStatus && <VerdictStamp status={verdictStatus} position="top" />}
             {!isUser && !isWelcome && <div className="absolute top-0 left-0 w-full h-1 bg-osint-accent"></div>}

             {message.attachments && message.attachments.length > 0 && (
               <div className="flex gap-2 mb-4 flex-wrap">
                 {message.attachments.map((att, idx) => (
                   <div key={idx} className="relative rounded overflow-hidden border border-white/20 max-w-[200px] shadow-sm">
                     {att.type === 'image' ? (
                       <div className="relative group">
                           <img src={`data:${att.mimeType};base64,${att.data}`} alt="Evidence" className="w-full h-auto" />
                           {onImageSearch && (
                             <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <button
                                    onClick={(e) => { e.preventDefault(); onImageSearch(`data:${att.mimeType};base64,${att.data}`); }}
                                    className="p-2 bg-white text-slate-900 rounded-full shadow hover:bg-osint-primary hover:text-white transition-colors"
                                    title="Reverse Search This Image"
                                >
                                    <Scan size={16} />
                                </button>
                             </div>
                           )}
                       </div>
                     ) : (
                       <div className="bg-slate-800 p-4 text-white flex items-center justify-center">
                          <FileVideo size={24} />
                       </div>
                     )}
                   </div>
                 ))}
               </div>
             )}
            
             <div className={`prose prose-sm max-w-none leading-relaxed font-sans ${isUser ? 'text-blue-50 prose-invert prose-p:text-blue-50 prose-a:text-white' : 'text-slate-700 prose-headings:text-slate-900 prose-strong:text-slate-900'}`}>
               <ReactMarkdown components={markdownComponents}>
                 {mainContent}
               </ReactMarkdown>
             </div>

             {!isUser && !message.isThinking && mainContent && (
               <div className={`flex flex-col gap-4 ${isWelcome ? 'mt-4 pt-2' : 'mt-8 pt-4 border-t border-slate-100'}`}>
                 
                 {/* Bottom Stamp Area */}
                 {verdictStatus && <VerdictStamp status={verdictStatus} position="bottom" />}
                 
                 <div className="flex justify-between items-center">
                   <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {isWelcome ? "System Online" : "Report Generated"}
                      </span>
                   </div>
                   {!isWelcome && (
                   <button 
                     onClick={downloadReport}
                     className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-osint-accent hover:bg-slate-50 rounded border border-transparent hover:border-slate-200 transition-all"
                   >
                     <Download size={12} /> Save to Disk
                   </button>
                   )}
                 </div>
               </div>
             )}
           </div>
        )}
      </div>

      {!isUser && hasExternalData && (
        <div className="mt-2 w-full max-w-[85%] pl-0">
           {mapChunks.map((chunk, i) => (
              <MapCard key={`map-${i}`} chunk={chunk} />
           ))}
           {webChunks.length > 0 && (
             <div className="mt-2 bg-slate-50 border border-slate-200 rounded-md p-3">
                <h4 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2 mb-2 tracking-widest border-b border-slate-200 pb-2">
                  <FileText size={10} /> Referenced Intelligence
                </h4>
                <div className="flex flex-wrap gap-2">
                  {webChunks.map((chunk, i) => (
                    <GroundingSource key={i} chunk={chunk} index={i} />
                  ))}
                </div>
             </div>
           )}
        </div>
      )}
    </div>
  );
};

export default React.memo(ChatMessage);