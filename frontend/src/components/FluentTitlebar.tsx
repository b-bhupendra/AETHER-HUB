import React from 'react';
import { Search, RefreshCw, FolderPlus, Key, Minus, Square, X, Flower2, ChevronDown, Sparkles } from 'lucide-react';
import { WindowMinimise, WindowToggleMaximise, WindowHide } from '../../wailsjs/runtime/runtime';

interface FluentTitlebarProps {
  appName: string;
  onAppNameChange: (name: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onRunScan: () => void;
  onAddFolder: () => void;
  onOpenGitHubModal: () => void;
}

export default function FluentTitlebar({
  appName,
  onAppNameChange,
  searchQuery,
  onSearchChange,
  onRunScan,
  onAddFolder,
  onOpenGitHubModal,
}: FluentTitlebarProps) {
  const [isNameDropdownOpen, setIsNameDropdownOpen] = React.useState(false);

  const coolNameOptions = [
    { label: 'AETHER HUB', desc: 'The Realm of Infinite Creation (Recommended 🔥)', tag: 'Coolest' },
    { label: 'KRONOS FORGE', desc: 'Master of Project Timelines & Git Repositories', tag: 'Epic' },
    { label: 'NEBULA ARCHIVE', desc: 'Cosmic Hub for High-Performance Codebases', tag: 'Sci-Fi' },
    { label: 'NEXUS LABS', desc: 'Central Convergence of Local & GitHub Workspaces', tag: 'Futuristic' },
    { label: 'SUTRA ENGINE (सूत्र)', desc: 'Sanskrit Thread of Universal Creation', tag: 'Sanskrit' },
    { label: 'VALKYRIE FORGE', desc: 'Cyber-Command Center for Developers', tag: 'Mythic' },
    { label: 'PRAPANCHA (प्रपञ्च)', desc: 'Sanskrit Realm of Manifested Works', tag: 'Sanskrit' },
    { label: 'Project Manager', desc: 'Standard Functional Title', tag: 'Default' },
  ];

  return (
    <header
      className="h-13 w-full bg-black/75 backdrop-blur-2xl border-b border-rose-500/30 flex items-center justify-between px-4 z-50 select-none shadow-2xl"
      style={{ '--wails-draggable': 'drag' } as React.CSSProperties}
    >
      {/* Rose & Floral Branding */}
      <div className="flex items-center gap-3 relative" style={{ '--wails-draggable': 'no-drag' } as React.CSSProperties}>
        {/* SVG Blooming Rose Icon */}
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-600 via-pink-500 to-amber-400 flex items-center justify-center shadow-lg shadow-rose-900/60 border border-rose-400/40">
          <Flower2 className="w-5 h-5 text-white animate-pulse" />
        </div>

        {/* App Name Dropdown Selector */}
        <div className="relative">
          <button
            onClick={() => setIsNameDropdownOpen(!isNameDropdownOpen)}
            className="flex items-center gap-2 text-base font-black text-white hover:text-rose-300 transition-colors tracking-wider"
          >
            <span className="bg-gradient-to-r from-rose-200 via-pink-100 to-amber-200 bg-clip-text text-transparent drop-shadow">
              {appName}
            </span>
            <ChevronDown className="w-4 h-4 text-rose-400" />
          </button>

          {isNameDropdownOpen && (
            <div className="absolute left-0 mt-2 w-80 bg-neutral-900/95 border border-rose-500/40 rounded-2xl p-2 shadow-2xl backdrop-blur-2xl z-50 flex flex-col gap-1">
              <div className="flex items-center justify-between px-3 py-1 border-b border-rose-500/20 mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" /> Select Cool App Identity
                </span>
              </div>
              {coolNameOptions.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => {
                    onAppNameChange(opt.label);
                    setIsNameDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs flex justify-between items-center transition-all ${
                    appName === opt.label ? 'bg-rose-600/40 text-rose-100 border border-rose-500/50 font-bold shadow-md' : 'text-white/80 hover:bg-rose-500/10'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-extrabold text-rose-100">{opt.label}</span>
                    <span className="text-[10px] text-white/50">{opt.desc}</span>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {opt.tag}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Search Input Bar */}
      <div
        className="relative w-96 flex items-center"
        style={{ '--wails-draggable': 'no-drag' } as React.CSSProperties}
      >
        <Search className="absolute left-3 w-4 h-4 text-rose-300/50" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search projects by name, language, path... (Ctrl+K)"
          className="w-full h-8 pl-9 pr-12 bg-white/5 border border-rose-500/20 rounded-xl text-xs text-white placeholder-rose-200/30 focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400 transition-all"
        />
        <span className="absolute right-2.5 text-[10px] text-rose-200/40 bg-white/5 px-1.5 py-0.5 rounded border border-rose-500/20">
          Ctrl+K
        </span>
      </div>

      {/* Action Buttons & OS Controls */}
      <div
        className="flex items-center gap-2"
        style={{ '--wails-draggable': 'no-drag' } as React.CSSProperties}
      >
        <button
          onClick={onRunScan}
          className="h-8 px-3.5 text-xs font-bold bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl flex items-center gap-1.5 shadow-lg shadow-rose-900/40 border border-rose-400/30 transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Auto Scan
        </button>

        <button
          onClick={onAddFolder}
          className="h-8 px-3 text-xs font-semibold bg-white/5 hover:bg-rose-500/10 text-rose-100 rounded-xl border border-rose-500/20 flex items-center gap-1.5 transition-all"
        >
          <FolderPlus className="w-3.5 h-3.5 text-rose-400" /> Add Folder
        </button>

        <button
          onClick={onOpenGitHubModal}
          className="h-8 px-3 text-xs font-semibold bg-white/5 hover:bg-rose-500/10 text-rose-100 rounded-xl border border-rose-500/20 flex items-center gap-1.5 transition-all"
        >
          <Key className="w-3.5 h-3.5 text-amber-400" /> GitHub Token
        </button>

        {/* Window Controls */}
        <div className="flex items-center ml-2 border-l border-rose-500/20 pl-2 gap-1">
          <button
            onClick={() => WindowMinimise()}
            className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 rounded-md transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => WindowToggleMaximise()}
            className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 rounded-md transition-colors"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            onClick={() => WindowHide()}
            className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-rose-200 hover:bg-rose-600/80 rounded-md transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
