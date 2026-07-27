import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, GitBranch, Folder, Code, Terminal, Rocket, UploadCloud, RefreshCw } from 'lucide-react';

export interface ProjectData {
  id: number;
  name: string;
  path: string;
  primaryLanguage: string;
  projectType: string;
  version: string;
  gitRemoteUrl: string;
  gitBranch: string;
  syncStatus: string;
  isFavorite: boolean;
  lastModified: string;
}

interface FluentTileProps {
  project: ProjectData;
  onOpenAntigravity: (path: string) => void;
  onOpenVSCode: (path: string) => void;
  onOpenExplorer: (path: string) => void;
  onOpenTerminal: (path: string) => void;
  onToggleFav: (id: number) => void;
  onInitGit: (path: string, lang: string) => void;
  onPushGitHub: (name: string, path: string) => void;
}

export default function FluentTile({
  project,
  onOpenAntigravity,
  onOpenVSCode,
  onOpenExplorer,
  onOpenTerminal,
  onToggleFav,
  onInitGit,
  onPushGitHub,
}: FluentTileProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const getLangBadgeStyle = (lang: string) => {
    const l = lang.toLowerCase();
    if (l.includes('rust')) return 'bg-rose-600/80 text-rose-100 border-rose-400/40';
    if (l.includes('go')) return 'bg-cyan-600/80 text-cyan-100 border-cyan-400/40';
    if (l.includes('typescript') || l.includes('javascript')) return 'bg-blue-600/80 text-blue-100 border-blue-400/40';
    if (l.includes('c++') || l.includes('c/c++')) return 'bg-pink-600/80 text-pink-100 border-pink-400/40';
    if (l.includes('python')) return 'bg-teal-600/80 text-teal-100 border-teal-400/40';
    if (l.includes('zig')) return 'bg-amber-600/80 text-amber-100 border-amber-400/40';
    if (l.includes('java')) return 'bg-yellow-700/80 text-yellow-100 border-yellow-400/40';
    return 'bg-emerald-600/80 text-emerald-100 border-emerald-400/40';
  };

  const getSyncBadge = (status: string) => {
    if (status.includes('Forward')) return { bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', text: status };
    if (status.includes('Lagging')) return { bg: 'bg-amber-500/20 text-amber-300 border-amber-500/30', text: status };
    if (status.includes('Diverged')) return { bg: 'bg-rose-500/20 text-rose-300 border-rose-500/30', text: status };
    if (status.includes('Synced')) return { bg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', text: status };
    return { bg: 'bg-white/10 text-white/50 border-white/10', text: status || 'Local Only' };
  };

  const syncBadge = getSyncBadge(project.syncStatus);

  return (
    <motion.div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="relative overflow-hidden rounded-2xl border border-rose-500/20 bg-black/40 backdrop-blur-xl p-5 shadow-2xl transition-all duration-300 hover:border-rose-400/50 flex flex-col justify-between min-h-[230px]"
    >
      {/* Rose & Floral Quartz Cursor Spotlight (Fluent Reveal) */}
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 rounded-2xl"
        style={{
          opacity,
          background: `radial-gradient(450px circle at ${position.x}px ${position.y}px, rgba(244, 63, 94, 0.25), transparent 40%)`,
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 flex justify-between items-start">
        <div className="flex gap-2 items-center">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border uppercase tracking-wider ${getLangBadgeStyle(project.primaryLanguage)}`}>
            {project.primaryLanguage}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-rose-200 border border-rose-500/20">
            {project.version || 'v1.0.0'}
          </span>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onToggleFav(project.id); }}
          className="text-white/40 hover:text-amber-400 transition-colors p-1"
          title="Toggle Favorite"
        >
          <Star className={`w-4 h-4 ${project.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
        </button>
      </div>

      {/* Body Information */}
      <div className="relative z-10 my-3">
        <h3 className="text-lg font-bold text-white tracking-wide truncate" title={project.name}>
          {project.name}
        </h3>
        <p className="text-xs text-white/60 font-medium">{project.projectType}</p>
        <p className="text-[11px] font-mono text-rose-200/50 truncate mt-1" title={project.path}>
          {project.path}
        </p>

        {/* Sync Status Badge */}
        <div className="mt-3 flex items-center justify-between">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${syncBadge.bg}`}>
            {syncBadge.text}
          </span>
          {project.gitBranch && (
            <span className="text-[10px] text-cyan-400 font-semibold flex items-center gap-1">
              <GitBranch className="w-3 h-3" /> {project.gitBranch}
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons Toolbar */}
      <div className="relative z-10 pt-3 border-t border-rose-500/20 flex flex-col gap-2">
        <div className="flex gap-1.5">
          <button
            onClick={() => onOpenAntigravity(project.path)}
            className="flex-1 text-[11px] font-bold py-1.5 px-2 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-500 hover:to-pink-500 text-white rounded-lg flex items-center justify-center gap-1 shadow-md shadow-rose-900/40 border border-rose-400/30 transition-all"
            title="Open directly in Antigravity IDE"
          >
            <Rocket className="w-3.5 h-3.5" /> Antigravity
          </button>
          <button
            onClick={() => onOpenVSCode(project.path)}
            className="text-[11px] font-medium py-1.5 px-2 bg-white/5 hover:bg-white/15 text-white/90 rounded-lg border border-white/10 flex items-center justify-center gap-1 transition-all"
            title="Open in VS Code"
          >
            <Code className="w-3.5 h-3.5" /> VS Code
          </button>
          <button
            onClick={() => onOpenExplorer(project.path)}
            className="text-[11px] font-medium py-1.5 px-2 bg-white/5 hover:bg-white/15 text-white/90 rounded-lg border border-white/10 flex items-center justify-center transition-all"
            title="Open Folder"
          >
            <Folder className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onOpenTerminal(project.path)}
            className="text-[11px] font-medium py-1.5 px-2 bg-white/5 hover:bg-white/15 text-white/90 rounded-lg border border-white/10 flex items-center justify-center transition-all"
            title="Open Terminal"
          >
            <Terminal className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-1.5">
          <button
            onClick={() => onInitGit(project.path, project.primaryLanguage)}
            className="flex-1 text-[10px] font-medium py-1 px-2 bg-white/5 hover:bg-white/10 text-white/70 rounded-lg border border-white/10 flex items-center justify-center gap-1"
          >
            <RefreshCw className="w-3 h-3" /> Git Init + Ignore
          </button>
          <button
            onClick={() => onPushGitHub(project.name, project.path)}
            className="flex-1 text-[10px] font-semibold py-1 px-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-lg border border-rose-500/30 flex items-center justify-center gap-1"
          >
            <UploadCloud className="w-3 h-3" /> Push GitHub
          </button>
        </div>
      </div>
    </motion.div>
  );
}
