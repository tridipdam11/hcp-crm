import React from 'react';
import { useAppDispatch } from '../store/hooks';
import { resetForm, addMessage } from '../store/interactionSlice';
import { RefreshCw, Sparkles } from 'lucide-react';

export const Header: React.FC = () => {
  const dispatch = useAppDispatch();

  const handleReset = () => {
    dispatch(resetForm());
    dispatch(
      addMessage({
        sender: 'ai',
        text: 'System state initialized. Ready to transcribe and parse your next HCP interaction.',
      })
    );
  };

  return (
    <header className="glass-panel-light border-b border-slate-200/80 text-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-sm backdrop-blur-md">
      {/* Left side: Breadcrumb & Context */}
      <div className="flex flex-col space-y-1">
        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <span>Workspace</span>
          <span>/</span>
          <span>HCP Management</span>
          <span>/</span>
          <span className="text-sky-600 font-medium">AI Copilot</span>
        </div>
        <div className="flex items-center space-x-2.5">
          <h1 className="text-lg font-bold tracking-tight text-slate-900 m-0 font-sans">
            AI Co-Pilot Logger
          </h1>
          <span className="bg-sky-50/80 text-sky-700 border border-sky-200 text-[10px] px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-600 animate-pulse" /> Active Session
          </span>
        </div>
      </div>

      {/* Right side: Real-time Stats & Actions */}
      <div className="flex flex-wrap items-center gap-4">
        {/* Action Controls */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleReset}
            className="flex items-center space-x-2 text-slate-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 active:bg-sky-200 px-3.5 py-2 rounded-xl border border-sky-200 transition-all duration-200 text-xs font-semibold shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-600" />
            <span>Reset Workspace</span>
          </button>

          {/* User Profile Info */}
          <div className="flex items-center space-x-2.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <div className="h-6 w-6 rounded-lg bg-gradient-to-tr from-sky-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shadow-md">
              AC
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-800 m-0 leading-none">Alex Carter</p>
              <p className="text-[9px] text-slate-500 m-0 mt-0.5 leading-none">Oncology Division</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
