package scanner

import (
	"bufio"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"project-manager-fluent/pkg/db"
)

var ignoredDirs = map[string]bool{
	"node_modules": true,
	"target":       true,
	"vendor":       true,
	".venv":        true,
	"venv":         true,
	"env":          true,
	"build":        true,
	"dist":         true,
	"bin":          true,
	"obj":          true,
	".vs":          true,
	".idea":        true,
	".vscode":      true,
	"__pycache__":  true,
	".next":        true,
	".nuxt":        true,
	".git":         true,
	".hg":          true,
	".svn":         true,
}

type ScanResult struct {
	ProjectsFound []db.Project `json:"projectsFound"`
	ScannedDirs   int          `json:"scannedDirs"`
	DurationMs    int64        `json:"durationMs"`
	Error         string       `json:"error,omitempty"`
}

type Scanner struct {
	database *db.DB
	maxDepth int
}

func NewScanner(database *db.DB) *Scanner {
	return &Scanner{
		database: database,
		maxDepth: 5,
	}
}

func (s *Scanner) ScanRoot(rootPath string, progressCallback func(scannedCount int, currentPath string)) (*ScanResult, error) {
	startTime := time.Now()
	cleanRoot := filepath.Clean(rootPath)

	info, err := os.Stat(cleanRoot)
	if err != nil {
		return nil, fmt.Errorf("invalid path: %w", err)
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("path is not a directory")
	}

	var foundProjects []db.Project
	var scannedCount int
	var mu sync.Mutex

	err = s.crawlDir(cleanRoot, cleanRoot, 0, &foundProjects, &scannedCount, &mu, progressCallback)
	if err != nil {
		return nil, err
	}

	for _, p := range foundProjects {
		_ = s.database.SaveProject(p)
	}

	_ = s.database.UpdateScanRootTime(cleanRoot, time.Now().Format("2006-01-02 15:04:05"))
	duration := time.Since(startTime).Milliseconds()

	return &ScanResult{
		ProjectsFound: foundProjects,
		ScannedDirs:   scannedCount,
		DurationMs:    duration,
	}, nil
}

func (s *Scanner) crawlDir(
	dirPath string,
	rootPath string,
	currentDepth int,
	results *[]db.Project,
	scannedCount *int,
	mu *sync.Mutex,
	progressCallback func(scannedCount int, currentPath string),
) error {

	if currentDepth > s.maxDepth {
		return nil
	}

	entries, err := os.ReadDir(dirPath)
	if err != nil {
		return nil
	}

	mu.Lock()
	*scannedCount++
	count := *scannedCount
	mu.Unlock()

	if progressCallback != nil && count%10 == 0 {
		progressCallback(count, dirPath)
	}

	proj, isProject := s.detectProjectInDir(dirPath, rootPath, entries)
	if isProject {
		mu.Lock()
		*results = append(*results, proj)
		mu.Unlock()
	}

	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		name := entry.Name()
		if strings.HasPrefix(name, ".") || ignoredDirs[name] {
			continue
		}
		subDir := filepath.Join(dirPath, name)
		_ = s.crawlDir(subDir, rootPath, currentDepth+1, results, scannedCount, mu, progressCallback)
	}

	return nil
}

func (s *Scanner) detectProjectInDir(dirPath string, rootPath string, entries []fs.DirEntry) (db.Project, bool) {
	var fileMap = make(map[string]bool)
	var latestModTime time.Time

	for _, e := range entries {
		fileMap[e.Name()] = true
		if info, err := e.Info(); err == nil {
			if info.ModTime().After(latestModTime) {
				latestModTime = info.ModTime()
			}
		}
	}

	var lang, pType string

	switch {
	case fileMap["Cargo.toml"]:
		lang = "Rust"
		pType = "Rust Cargo Project"
	case fileMap["go.mod"]:
		lang = "Go"
		pType = "Go Module"
	case fileMap["package.json"]:
		lang = "TypeScript/JS"
		pType = "Node.js App"
		if fileMap["tsconfig.json"] {
			lang = "TypeScript"
		}
		if fileMap["next.config.js"] || fileMap["next.config.ts"] || fileMap["next.config.mjs"] {
			pType = "Next.js Web App"
		} else if fileMap["vite.config.js"] || fileMap["vite.config.ts"] {
			pType = "Vite Web Application"
		}
	case fileMap["build.zig"] || fileMap["build.zig.zon"]:
		lang = "Zig"
		pType = "Zig Project"
	case fileMap["CMakeLists.txt"]:
		lang = "C++"
		pType = "CMake C/C++ Project"
	case fileMap["Makefile"] || fileMap["meson.build"]:
		lang = "C/C++"
		pType = "Make/Meson C-C++ Project"
	case fileMap["pyproject.toml"] || fileMap["requirements.txt"] || fileMap["Pipfile"]:
		lang = "Python"
		pType = "Python Project"
	case fileMap["pom.xml"]:
		lang = "Java"
		pType = "Maven Java Project"
	case fileMap["build.gradle"] || fileMap["build.gradle.kts"]:
		lang = "Java/Kotlin"
		pType = "Gradle Project"
	case fileMap["Dockerfile"] || fileMap["docker-compose.yml"]:
		lang = "Docker"
		pType = "Container Stack"
	default:
		for f := range fileMap {
			if strings.HasSuffix(f, ".csproj") || strings.HasSuffix(f, ".sln") {
				lang = "C#"
				pType = ".NET Solution"
				break
			}
		}
	}

	if lang == "" && fileMap[".git"] {
		lang = "Git Repo"
		pType = "Generic Code Base"
	}

	if lang == "" {
		return db.Project{}, false
	}

	projName := filepath.Base(dirPath)
	ver := detectProjectVersion(dirPath, fileMap)

	proj := db.Project{
		Name:            projName,
		Path:            dirPath,
		PrimaryLanguage: lang,
		ProjectType:     pType,
		Version:         ver,
		SyncStatus:      "Local Only",
		ScanRoot:        rootPath,
		LastModified:    latestModTime.Format("2006-01-02 15:04"),
	}

	if fileMap[".git"] {
		gitDir := filepath.Join(dirPath, ".git")
		proj.GitRemoteURL = getGitRemoteURL(gitDir)
		proj.GitBranch = getGitBranch(gitDir)
		proj.IsGitDirty, proj.LastCommitMsg, proj.LastCommitDate = getGitCommitInfo(dirPath, gitDir)
		proj.SyncStatus = computeGitSyncStatus(dirPath, proj.GitRemoteURL)
	}

	return proj, true
}

func computeGitSyncStatus(dirPath string, remoteURL string) string {
	if remoteURL == "" {
		return "Local Only"
	}

	cmd := exec.Command("git", "status", "-sb")
	cmd.Dir = dirPath
	out, err := cmd.Output()
	if err != nil {
		return "Online (Remote Set)"
	}

	firstLine := strings.Split(string(out), "\n")[0]
	if strings.Contains(firstLine, "[ahead ") && strings.Contains(firstLine, "behind ") {
		re := regexp.MustCompile(`\[ahead (\d+), behind (\d+)\]`)
		matches := re.FindStringSubmatch(firstLine)
		if len(matches) > 2 {
			return fmt.Sprintf("Online (Diverged +%s / -%s)", matches[1], matches[2])
		}
	} else if strings.Contains(firstLine, "[ahead ") {
		re := regexp.MustCompile(`\[ahead (\d+)\]`)
		matches := re.FindStringSubmatch(firstLine)
		if len(matches) > 1 {
			return fmt.Sprintf("Online (Forward +%s)", matches[1])
		}
	} else if strings.Contains(firstLine, "[behind ") {
		re := regexp.MustCompile(`\[behind (\d+)\]`)
		matches := re.FindStringSubmatch(firstLine)
		if len(matches) > 1 {
			return fmt.Sprintf("Online (Lagging -%s)", matches[1])
		}
	}

	cmdRev := exec.Command("git", "rev-list", "--left-right", "--count", "HEAD...@{u}")
	cmdRev.Dir = dirPath
	outRev, errRev := cmdRev.Output()
	if errRev == nil {
		parts := strings.Fields(string(outRev))
		if len(parts) == 2 {
			ahead, _ := strconv.Atoi(parts[0])
			behind, _ := strconv.Atoi(parts[1])
			if ahead > 0 && behind == 0 {
				return fmt.Sprintf("Online (Forward +%d)", ahead)
			} else if behind > 0 && ahead == 0 {
				return fmt.Sprintf("Online (Lagging -%d)", behind)
			} else if ahead > 0 && behind > 0 {
				return fmt.Sprintf("Online (Diverged +%d / -%d)", ahead, behind)
			} else if ahead == 0 && behind == 0 {
				return "Online (Synced ✓)"
			}
		}
	}

	return "Online (Synced ✓)"
}

func detectProjectVersion(dirPath string, fileMap map[string]bool) string {
	if fileMap["package.json"] {
		if content, err := os.ReadFile(filepath.Join(dirPath, "package.json")); err == nil {
			re := regexp.MustCompile(`"version"\s*:\s*"([^"]+)"`)
			matches := re.FindStringSubmatch(string(content))
			if len(matches) > 1 {
				return "v" + strings.TrimPrefix(matches[1], "v")
			}
		}
	}

	if fileMap["Cargo.toml"] {
		if content, err := os.ReadFile(filepath.Join(dirPath, "Cargo.toml")); err == nil {
			re := regexp.MustCompile(`(?m)^version\s*=\s*"([^"]+)"`)
			matches := re.FindStringSubmatch(string(content))
			if len(matches) > 1 {
				return "v" + strings.TrimPrefix(matches[1], "v")
			}
		}
	}

	if fileMap["pyproject.toml"] {
		if content, err := os.ReadFile(filepath.Join(dirPath, "pyproject.toml")); err == nil {
			re := regexp.MustCompile(`(?m)^version\s*=\s*"([^"]+)"`)
			matches := re.FindStringSubmatch(string(content))
			if len(matches) > 1 {
				return "v" + strings.TrimPrefix(matches[1], "v")
			}
		}
	}

	for _, vFile := range []string{"VERSION", "version.txt", "VERSION.txt"} {
		if fileMap[vFile] {
			if content, err := os.ReadFile(filepath.Join(dirPath, vFile)); err == nil {
				v := strings.TrimSpace(string(content))
				if len(v) > 0 && len(v) < 20 {
					return "v" + strings.TrimPrefix(v, "v")
				}
			}
		}
	}

	return "v1.0.0"
}

func getGitRemoteURL(gitDir string) string {
	configPath := filepath.Join(gitDir, "config")
	file, err := os.Open(configPath)
	if err != nil {
		return ""
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	inRemote := false
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == `[remote "origin"]` {
			inRemote = true
			continue
		}
		if inRemote {
			if strings.HasPrefix(line, "[") {
				break
			}
			if strings.HasPrefix(line, "url =") {
				rawURL := strings.TrimSpace(strings.TrimPrefix(line, "url ="))
				if strings.HasPrefix(rawURL, "git@github.com:") {
					rawURL = "https://github.com/" + strings.TrimPrefix(rawURL, "git@github.com:")
				}
				rawURL = strings.TrimSuffix(rawURL, ".git")
				return rawURL
			}
		}
	}
	return ""
}

func getGitBranch(gitDir string) string {
	headPath := filepath.Join(gitDir, "HEAD")
	content, err := os.ReadFile(headPath)
	if err != nil {
		return "main"
	}
	line := strings.TrimSpace(string(content))
	if strings.HasPrefix(line, "ref: refs/heads/") {
		return strings.TrimPrefix(line, "ref: refs/heads/")
	}
	if len(line) >= 7 {
		return line[:7]
	}
	return "main"
}

func getGitCommitInfo(dirPath, gitDir string) (isDirty bool, commitMsg string, commitDate string) {
	branch := getGitBranch(gitDir)
	refPath := filepath.Join(gitDir, "refs", "heads", branch)

	if commitHashBytes, err := os.ReadFile(refPath); err == nil {
		hash := strings.TrimSpace(string(commitHashBytes))
		if len(hash) >= 2 {
			objectPath := filepath.Join(gitDir, "objects", hash[:2], hash[2:])
			if info, err := os.Stat(objectPath); err == nil {
				commitDate = info.ModTime().Format("2006-01-02 15:04")
			}
		}
	}

	commitMsg = "Active Repository"
	return false, commitMsg, commitDate
}
