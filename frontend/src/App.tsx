import { useState, useEffect } from 'react';
import FluentTitlebar from './components/FluentTitlebar';
import FluentTile, { ProjectData } from './components/FluentTile';
import GitHubModal from './components/GitHubModal';
import {
  GetProjects,
  GetScanRoots,
  RunAutoScan,
  ToggleFavorite,
  InitGitAndIgnore,
  UploadAndPushToGitHub,
  FetchGitHubRepos,
  CloneCloudRepo,
  OpenInEditor,
  OpenInExplorer,
  OpenInTerminal,
  OpenURL,
  GetSetting,
  SetSetting,
  GetSystemStats,
} from '../wailsjs/go/main/App';
import { LayoutGrid, Star, GitBranch, Cloud, Code, FolderPlus, Cpu, HardDrive, Globe, Laptop, Flower2, Sparkles } from 'lucide-react';

export default function App() {
  const [appName, setAppName] = useState<string>('AETHER HUB'); // Cool default app name
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [scanRoots, setScanRoots] = useState<any[]>([]);
  const [cloudRepos, setCloudRepos] = useState<any[]>([]);
  const [currentFilter, setCurrentFilter] = useState<'all' | 'favorites' | 'git'>('all');
  const [sourceFilter, setSourceFilter] = useState<'both' | 'local' | 'github'>('both');
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusText, setStatusText] = useState<string>('System Ready • AETHER HUB Rose Quartz Glass');
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState<boolean>(false);
  const [githubToken, setGithubToken] = useState<string>('');
  const [stats, setStats] = useState({ cpuUsage: 24, memoryUsage: '16.4 GB', uptime: 'Active', totalRepos: 0 });

  useEffect(() => {
    loadData();
    fetchStats();
  }, []);

  const loadData = async () => {
    try {
      const pList = await GetProjects();
      setProjects(pList || []);
      const rList = await GetScanRoots();
      setScanRoots(rList || []);
      const token = await GetSetting('github_token');
      setGithubToken(token || '');
      if (token) {
        handleFetchGitHubRepos(token);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStats = async () => {
    try {
      const s = await GetSystemStats();
      setStats(s);
    } catch (e) {}
  };

  const handleRunAutoScan = async () => {
    setStatusText('Scanning filesystem directories for code projects...');
    try {
      const summary = await RunAutoScan();
      setStatusText(`Scan complete! Discovered ${summary.projectsCount} projects in ${summary.durationMs}ms.`);
      await loadData();
    } catch (e) {
      setStatusText('Scan failed or cancelled.');
    }
  };

  const handleToggleFav = async (id: number) => {
    await ToggleFavorite(id);
    await loadData();
  };

  const handleInitGit = async (path: string, lang: string) => {
    setStatusText(`Initializing Git & generating intelligent regex .gitignore for ${path}...`);
    const success = await InitGitAndIgnore(path, lang);
    if (success) {
      setStatusText('Git initialized with intelligent regex .gitignore!');
      await handleRunAutoScan();
    } else {
      setStatusText('Git initialization failed.');
    }
  };

  const handlePushGitHub = async (name: string, path: string) => {
    if (!githubToken) {
      setIsGitHubModalOpen(true);
      return;
    }
    setStatusText(`Uploading and pushing ${name} to GitHub.com...`);
    const result = await UploadAndPushToGitHub(githubToken, name, path);
    if (result.startsWith('Error')) {
      setStatusText(result);
    } else {
      setStatusText(`Successfully uploaded and pushed ${name} to ${result}!`);
      await handleRunAutoScan();
    }
  };

  const handleFetchGitHubRepos = async (overrideToken?: string) => {
    const activeToken = overrideToken || githubToken;
    if (!activeToken) {
      setIsGitHubModalOpen(true);
      return;
    }
    setStatusText('Fetching online GitHub repositories...');
    try {
      const repos = await FetchGitHubRepos();
      setCloudRepos(repos || []);
      setStatusText(`Successfully synced ${repos.length} online GitHub repositories!`);
    } catch (e) {
      setStatusText('Failed to fetch GitHub repos.');
    }
  };

  const handleCloneCloud = async (url: string) => {
    setStatusText(`Cloning repository ${url}...`);
    const ok = await CloneCloudRepo(url);
    if (ok) {
      setStatusText('Successfully cloned repository!');
      await handleRunAutoScan();
    } else {
      setStatusText('Clone failed.');
    }
  };

  const handleOpenAntigravity = (path: string) => {
    OpenInEditor('antigravity', path);
    setStatusText(`Opened project in Antigravity IDE: ${path}`);
  };

  const handleSaveToken = async (token: string) => {
    await SetSetting('github_token', token);
    setGithubToken(token);
    setStatusText('GitHub PAT Token saved successfully!');
    handleFetchGitHubRepos(token);
  };

  const cloudProjectObjects: ProjectData[] = cloudRepos.map((repo) => ({
    id: -(repo.id || Math.random()),
    name: repo.name,
    path: repo.html_url,
    primaryLanguage: repo.language || 'Code',
    projectType: 'GitHub Online Repo',
    version: 'v1.0.0',
    gitRemoteUrl: repo.html_url,
    gitBranch: repo.default_branch || 'main',
    syncStatus: 'Online (GitHub Remote)',
    isFavorite: false,
    lastModified: repo.pushed_at ? new Date(repo.pushed_at).toISOString().slice(0, 16).replace('T', ' ') : 'Remote',
  }));

  let unifiedList: { project: ProjectData; isCloudRepo: boolean }[] = [];

  if (sourceFilter === 'local' || sourceFilter === 'both') {
    projects.forEach((p) => unifiedList.push({ project: p, isCloudRepo: false }));
  }
  if (sourceFilter === 'github' || sourceFilter === 'both') {
    cloudProjectObjects.forEach((cp) => {
      const existsLocal = projects.some((p) => p.gitRemoteUrl && p.gitRemoteUrl.toLowerCase().includes(cp.name.toLowerCase()));
      if (!existsLocal || sourceFilter === 'github') {
        unifiedList.push({ project: cp, isCloudRepo: true });
      }
    });
  }

  const filteredUnified = unifiedList.filter(({ project: p }) => {
    if (currentFilter === 'favorites' && !p.isFavorite) return false;
    if (currentFilter === 'git' && !p.gitBranch && !p.gitRemoteUrl) return false;
    if (selectedLang !== 'all' && p.primaryLanguage !== selectedLang) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchLang = p.primaryLanguage.toLowerCase().includes(q);
      const matchPath = p.path.toLowerCase().includes(q);
      const matchStatus = p.syncStatus.toLowerCase().includes(q);
      if (!matchName && !matchLang && !matchPath && !matchStatus) return false;
    }
    return true;
  });

  const groups: { [key: string]: { project: ProjectData; isCloudRepo: boolean }[] } = {};
  filteredUnified.forEach((item) => {
    const key = item.project.primaryLanguage || 'Other';
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  });

  const languages = ['all', ...Array.from(new Set(projects.map((p) => p.primaryLanguage)))];

  return (
    <div className="h-screen w-screen bg-transparent text-white flex flex-col font-sans overflow-hidden relative">
      {/* Background Ambient SVG Rose Petals & Rose Quartz Art */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-15 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-rose-500/30 via-pink-600/20 to-transparent blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-gradient-to-tl from-pink-500/30 via-rose-600/20 to-transparent blur-3xl" />
        <Flower2 className="absolute top-20 right-20 w-96 h-96 text-rose-300/10 rotate-12" />
        <Flower2 className="absolute bottom-10 left-10 w-80 h-80 text-pink-300/10 -rotate-45" />
      </div>

      {/* Titlebar */}
      <FluentTitlebar
        appName={appName}
        onAppNameChange={setAppName}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRunScan={handleRunAutoScan}
        onAddFolder={() => setStatusText('Click Add Folder in Sidebar')}
        onOpenGitHubModal={() => setIsGitHubModalOpen(true)}
      />

      {/* Body Area */}
      <div className="flex flex-1 overflow-hidden h-[calc(100vh-3.25rem-1.75rem)] z-10">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-black/60 backdrop-blur-2xl border-r border-rose-500/20 p-4 flex flex-col justify-between overflow-y-auto">
          <div className="flex flex-col gap-6">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-300/50 uppercase px-2">
                WORKSPACE NAV
              </span>
              <div className="flex flex-col gap-1 mt-2">
                <button
                  onClick={() => { setCurrentFilter('all'); setSelectedLang('all'); }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    currentFilter === 'all' ? 'bg-rose-600/30 text-rose-100 border border-rose-500/40 shadow-lg' : 'text-white/70 hover:bg-rose-500/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-rose-400" /> All Workspace
                  </span>
                  <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full">{projects.length}</span>
                </button>

                <button
                  onClick={() => { setCurrentFilter('favorites'); setSelectedLang('all'); }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    currentFilter === 'favorites' ? 'bg-rose-600/30 text-rose-100 border border-rose-500/40 shadow-lg' : 'text-white/70 hover:bg-rose-500/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-400" /> Favorites
                  </span>
                  <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full">
                    {projects.filter((p) => p.isFavorite).length}
                  </span>
                </button>

                <button
                  onClick={() => { setCurrentFilter('git'); setSelectedLang('all'); }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    currentFilter === 'git' ? 'bg-rose-600/30 text-rose-100 border border-rose-500/40 shadow-lg' : 'text-white/70 hover:bg-rose-500/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-cyan-400" /> Git Repos
                  </span>
                  <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full">
                    {projects.filter((p) => p.gitBranch || p.gitRemoteUrl).length}
                  </span>
                </button>
              </div>
            </div>

            {/* Language Filter Pills */}
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-300/50 uppercase px-2">
                LANGUAGES
              </span>
              <div className="flex flex-wrap gap-1.5 mt-2 px-1">
                {languages.map((l) => (
                  <button
                    key={l}
                    onClick={() => setSelectedLang(l)}
                    className={`text-[11px] px-2.5 py-1 rounded-xl border font-semibold transition-all ${
                      selectedLang === l
                        ? 'bg-rose-600 text-white border-rose-400 shadow-md shadow-rose-900/50'
                        : 'bg-white/5 text-white/70 border-white/10 hover:bg-rose-500/10 hover:border-rose-500/20'
                    }`}
                  >
                    {l === 'all' ? 'All' : l}
                  </button>
                ))}
              </div>
            </div>

            {/* Scan Roots */}
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-300/50 uppercase px-2">
                SCAN DIRECTORIES
              </span>
              <div className="flex flex-col gap-1 mt-2">
                {scanRoots.map((r) => (
                  <div key={r.id} className="text-[11px] bg-white/5 border border-rose-500/20 rounded-xl px-2.5 py-1.5 text-white/70 truncate" title={r.path}>
                    {r.path}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="text-[10px] text-rose-200/50 border-t border-rose-500/20 pt-3 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-rose-400 animate-spin" />
            <span>Floral Glass Translucency Active</span>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 bg-black/20 backdrop-blur-xl h-full">
          {/* Top Control Bar: Source Filter Tabs */}
          <div className="flex justify-between items-center bg-black/40 border border-rose-500/20 rounded-2xl p-4 backdrop-blur-xl shadow-xl">
            <div>
              <h1 className="text-xl font-black text-white tracking-wider flex items-center gap-2">
                <Flower2 className="w-5 h-5 text-rose-400" /> {appName}
              </h1>
              <p className="text-xs text-rose-200/60 mt-0.5">Unified Developer Hub • Local & Online GitHub Repositories</p>
            </div>

            {/* Source Filter Switcher Pills */}
            <div className="flex bg-white/5 p-1 rounded-xl border border-rose-500/20">
              <button
                onClick={() => setSourceFilter('both')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  sourceFilter === 'both' ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white shadow-lg shadow-rose-900/40' : 'text-white/60 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Both (Unified)
              </button>
              <button
                onClick={() => setSourceFilter('local')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  sourceFilter === 'local' ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white shadow-lg shadow-rose-900/40' : 'text-white/60 hover:text-white'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" /> Local Only ({projects.length})
              </button>
              <button
                onClick={() => { setSourceFilter('github'); if (cloudRepos.length === 0) handleFetchGitHubRepos(); }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  sourceFilter === 'github' ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white shadow-lg shadow-rose-900/40' : 'text-white/60 hover:text-white'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" /> GitHub Online ({cloudRepos.length})
              </button>
            </div>
          </div>

          {/* Live Metro Stats Header Widget */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-black/40 backdrop-blur-xl border border-rose-500/20 rounded-2xl p-4 flex items-center justify-between shadow-xl">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-rose-300/50 tracking-wider">System CPU</p>
                <p className="text-2xl font-bold text-white mt-0.5">{stats.cpuUsage}%</p>
              </div>
              <Cpu className="w-7 h-7 text-rose-400 opacity-80" />
            </div>

            <div className="bg-black/40 backdrop-blur-xl border border-rose-500/20 rounded-2xl p-4 flex items-center justify-between shadow-xl">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-rose-300/50 tracking-wider">Memory</p>
                <p className="text-2xl font-bold text-white mt-0.5">{stats.memoryUsage}</p>
              </div>
              <HardDrive className="w-7 h-7 text-pink-400 opacity-80" />
            </div>

            <div className="bg-black/40 backdrop-blur-xl border border-rose-500/20 rounded-2xl p-4 flex items-center justify-between shadow-xl">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-rose-300/50 tracking-wider">Local Projects</p>
                <p className="text-2xl font-bold text-white mt-0.5">{projects.length}</p>
              </div>
              <Code className="w-7 h-7 text-emerald-400 opacity-80" />
            </div>

            <div className="bg-black/40 backdrop-blur-xl border border-rose-500/20 rounded-2xl p-4 flex items-center justify-between shadow-xl">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-rose-300/50 tracking-wider">GitHub Repos</p>
                <p className="text-2xl font-bold text-white mt-0.5">{cloudRepos.length}</p>
              </div>
              <Cloud className="w-7 h-7 text-cyan-400 opacity-80" />
            </div>
          </div>

          {/* Segregated Cards Grid (Scrollable) */}
          <div className="flex flex-col gap-8 pb-10">
            {Object.keys(groups).length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 bg-black/30 border border-rose-500/20 rounded-2xl text-center">
                <Flower2 className="w-12 h-12 text-rose-400/30 mb-3" />
                <h3 className="text-base font-bold text-white/70">No projects found matching filter</h3>
                <p className="text-xs text-white/40 mt-1">Try switching to 'Both (Unified)' or click Auto Scan.</p>
              </div>
            ) : (
              Object.keys(groups).map((groupLang) => (
                <div key={groupLang} className="flex flex-col gap-4">
                  <div className="flex items-center gap-3 border-b border-rose-500/20 pb-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <h2 className="text-lg font-bold text-white tracking-wide">{groupLang}</h2>
                    <span className="text-xs font-semibold text-rose-300/50">({groups[groupLang].length} projects)</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {groups[groupLang].map(({ project: proj, isCloudRepo }) => (
                      isCloudRepo ? (
                        /* Remote GitHub Online Card */
                        <div
                          key={proj.id}
                          className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-rose-950/20 backdrop-blur-xl p-5 shadow-2xl flex flex-col justify-between min-h-[230px]"
                        >
                          <div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-600/80 text-rose-100 border border-rose-400/40 uppercase">
                                {proj.primaryLanguage}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                                <Cloud className="w-3 h-3" /> GitHub Cloud
                              </span>
                            </div>
                            <h3 className="text-lg font-bold text-white mt-3 truncate" title={proj.name}>
                              {proj.name}
                            </h3>
                            <p className="text-xs text-white/60 font-medium">GitHub Remote Repository</p>
                            <p className="text-[11px] font-mono text-rose-300/80 truncate mt-1" title={proj.path}>
                              {proj.path}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-rose-500/20">
                            <button
                              onClick={() => handleCloneCloud(proj.path)}
                              className="w-full py-2 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-rose-900/40 transition-all"
                            >
                              <FolderPlus className="w-4 h-4" /> Clone to Local Workspace
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Local Project Card */
                        <FluentTile
                          key={proj.id}
                          project={proj}
                          onOpenAntigravity={handleOpenAntigravity}
                          onOpenVSCode={(path) => OpenInEditor('code', path)}
                          onOpenExplorer={(path) => OpenInExplorer(path)}
                          onOpenTerminal={(path) => OpenInTerminal(path)}
                          onToggleFav={handleToggleFav}
                          onInitGit={handleInitGit}
                          onPushGitHub={handlePushGitHub}
                        />
                      )
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      </div>

      {/* Status Footer Bar */}
      <footer className="h-7 bg-black/70 backdrop-blur-2xl border-t border-rose-500/20 px-4 flex items-center justify-between text-[11px] text-rose-200/50 select-none z-10">
        <span>{statusText}</span>
        <span>{appName} • Wails v2 Floral Quartz Edition</span>
      </footer>

      {/* GitHub Account Setup Modal */}
      <GitHubModal
        isOpen={isGitHubModalOpen}
        currentToken={githubToken}
        onClose={() => setIsGitHubModalOpen(false)}
        onSaveToken={handleSaveToken}
        onOpenURL={(url) => OpenURL(url)}
      />
    </div>
  );
}
