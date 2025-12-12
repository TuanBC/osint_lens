import React from 'react';
import { AnalysisMode } from '../types';
import { Shield, Zap, BrainCircuit, FileSearch, Clock, ScanFace, Image as ImageIcon, Video, X, ChevronRight, Check, LayoutDashboard, Settings } from 'lucide-react';

interface SidebarProps {
  currentMode: AnalysisMode;
  setMode: (mode: AnalysisMode) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentMode, setMode, isOpen, onClose }) => {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 
        transform transition-transform duration-300 ease-out shadow-2xl md:translate-x-0 md:static md:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        
        {/* Header */}
        <div className="h-16 border-b border-slate-100 flex items-center justify-between px-6 bg-slate-50">
          <div className="flex items-center gap-2">
            <Shield className="text-osint-accent" size={20} />
            <span className="font-bold text-sm text-slate-800 tracking-tight">OSINT SYSTEM</span>
          </div>
          
          <button 
            onClick={onClose}
            className="md:hidden p-2 text-slate-400 hover:text-slate-900 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto h-[calc(100%-110px)] py-6 px-4">
          
          <div className="mb-8">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">Investigation Mode</h2>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => { setMode(AnalysisMode.QuickScan); onClose(); }}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-md border transition-all duration-200 text-left ${
                  currentMode === AnalysisMode.QuickScan
                    ? 'bg-amber-50 border-amber-200 text-amber-900 shadow-sm'
                    : 'bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded ${currentMode === AnalysisMode.QuickScan ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                   <Zap size={16} />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">Quick Scan</div>
                </div>
                {currentMode === AnalysisMode.QuickScan && <Check className="text-amber-600" size={14} />}
              </button>

              <button
                onClick={() => { setMode(AnalysisMode.DeepInvestigation); onClose(); }}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-md border transition-all duration-200 text-left ${
                  currentMode === AnalysisMode.DeepInvestigation
                    ? 'bg-osint-primary/10 border-osint-primary/20 text-osint-primary shadow-sm'
                    : 'bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded ${currentMode === AnalysisMode.DeepInvestigation ? 'bg-osint-primary/20 text-osint-primary' : 'bg-slate-100 text-slate-500'}`}>
                   <BrainCircuit size={16} />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">Deep Trace</div>
                </div>
                {currentMode === AnalysisMode.DeepInvestigation && <Check className="text-osint-primary" size={14} />}
              </button>
            </div>
          </div>

          <div className="mb-8">
             <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">System Protocols</h2>
             <ul className="space-y-1">
               {[
                 { icon: ImageIcon, text: "Visual Search (Lens)", active: true },
                 { icon: Video, text: "Frame Analysis", active: true },
                 { icon: Clock, text: "Timeline Trace", active: true },
                 { icon: ScanFace, text: "Synthetic Detection", active: true },
                 { icon: FileSearch, text: "Google Grounding", active: true }
               ].map((item, i) => (
                 <li key={i} className="flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-default transition-colors">
                   <item.icon size={14} className={item.active ? 'text-slate-500' : 'text-slate-300'} />
                   <span>{item.text}</span>
                 </li>
               ))}
             </ul>
          </div>
        </div>
        
        {/* Footer */}
        <div className="absolute bottom-0 w-full p-4 border-t border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-slate-200 flex items-center justify-center text-slate-500">
               <Settings size={14} />
            </div>
            <div className="flex flex-col">
               <span className="text-xs font-bold text-slate-700">Settings</span>
               <span className="text-[10px] text-slate-400">v3.2.0 (Stable)</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;