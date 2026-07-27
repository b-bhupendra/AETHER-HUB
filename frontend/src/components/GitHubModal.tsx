import React, { useState } from 'react';
import { Key, ExternalLink, Save, X } from 'lucide-react';

interface GitHubModalProps {
  isOpen: boolean;
  currentToken: string;
  onClose: () => void;
  onSaveToken: (token: string) => void;
  onOpenURL: (url: string) => void;
}

export default function GitHubModal({
  isOpen,
  currentToken,
  onClose,
  onSaveToken,
  onOpenURL,
}: GitHubModalProps) {
  const [tokenInput, setTokenInput] = useState(currentToken);

  if (!isOpen) return null;

  const handleOpenDirectPATLink = () => {
    const directURL = 'https://github.com/settings/tokens/new?scopes=repo,user&description=WinManager+Project+Hub';
    onOpenURL(directURL);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="w-[480px] bg-neutral-900 border border-white/20 rounded-2xl p-6 shadow-2xl flex flex-col gap-5">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">GitHub Account Setup</h2>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-white/70 leading-relaxed">
          Enter your GitHub Personal Access Token (PAT) to enable online repo fetching, automatic repo creation, and PAT-authenticated <code className="text-cyan-300">git push</code>.
        </p>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-white/80">GitHub Personal Access Token (PAT):</label>
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            className="w-full h-9 px-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 font-mono"
          />
        </div>

        {/* Direct Link Button */}
        <button
          onClick={handleOpenDirectPATLink}
          className="w-full py-2.5 px-3 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-cyan-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all"
        >
          <ExternalLink className="w-4 h-4" />
          Open GitHub.com PAT Creation Page (Direct Link)
        </button>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white/70 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10"
          >
            Cancel
          </button>
          <button
            onClick={() => { onSaveToken(tokenInput); onClose(); }}
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-lg flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Save Token & Connect
          </button>
        </div>
      </div>
    </div>
  );
}
