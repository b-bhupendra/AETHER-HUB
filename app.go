package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"

	"project-manager-fluent/pkg/db"
	"project-manager-fluent/pkg/github"
	"project-manager-fluent/pkg/gitignore"
	"project-manager-fluent/pkg/scanner"
	"project-manager-fluent/pkg/system"
)

type SystemStats struct {
	CPUUsage   int    `json:"cpuUsage"`
	MemoryUsage string `json:"memoryUsage"`
	Uptime     string `json:"uptime"`
	TotalRepos int    `json:"totalRepos"`
}

type ScanSummary struct {
	ProjectsCount int   `json:"projectsCount"`
	ScannedDirs   int   `json:"scannedDirs"`
	DurationMs    int64 `json:"durationMs"`
}

type App struct {
	ctx      context.Context
	database *db.DB
	scanner  *scanner.Scanner
}

func NewApp() *App {
	dbPath := db.GetDBPath()
	database, err := db.NewDB(dbPath)
	if err != nil {
		fmt.Printf("Database init error: %v\n", err)
	}

	// Ensure default scan root
	roots, _ := database.GetScanRoots()
	if len(roots) == 0 {
		home, _ := os.UserHomeDir()
		defaultProjectsDir := filepath.Join(home, "Projects")
		if info, err := os.Stat(defaultProjectsDir); err == nil && info.IsDir() {
			_ = database.AddScanRoot(defaultProjectsDir)
		} else {
			_ = database.AddScanRoot(home)
		}
	}

	return &App{
		database: database,
		scanner:  scanner.NewScanner(database),
	}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

func (a *App) GetProjects() []db.Project {
	projects, err := a.database.GetAllProjects()
	if err != nil {
		return []db.Project{}
	}
	return projects
}

func (a *App) GetScanRoots() []db.ScanRoot {
	roots, err := a.database.GetScanRoots()
	if err != nil {
		return []db.ScanRoot{}
	}
	return roots
}

func (a *App) RunAutoScan() ScanSummary {
	roots, err := a.database.GetScanRoots()
	if err != nil || len(roots) == 0 {
		return ScanSummary{}
	}

	var totalFound []db.Project
	var totalDirs int
	var totalMs int64

	for _, root := range roots {
		result, err := a.scanner.ScanRoot(root.Path, nil)
		if err == nil && result != nil {
			totalFound = append(totalFound, result.ProjectsFound...)
			totalDirs += result.ScannedDirs
			totalMs += result.DurationMs
		}
	}

	return ScanSummary{
		ProjectsCount: len(totalFound),
		ScannedDirs:   totalDirs,
		DurationMs:    totalMs,
	}
}

func (a *App) AddScanRoot(path string) bool {
	if path == "" {
		return false
	}
	if info, err := os.Stat(path); err != nil || !info.IsDir() {
		return false
	}
	err := a.database.AddScanRoot(path)
	return err == nil
}

func (a *App) RemoveScanRoot(id int64) bool {
	err := a.database.RemoveScanRoot(id)
	return err == nil
}

func (a *App) ToggleFavorite(id int64) bool {
	_, err := a.database.ToggleFavorite(id)
	return err == nil
}

func (a *App) InitGitAndIgnore(projectPath string, language string) bool {
	err := gitignore.InitGitRepository(projectPath, language)
	return err == nil
}

func (a *App) UploadAndPushToGitHub(token string, repoName string, projectPath string) string {
	if token == "" {
		token = a.database.GetSetting("github_token", "")
		if token == "" {
			token = os.Getenv("GITHUB_TOKEN")
		}
	}
	if token == "" {
		return "Error: GitHub PAT Token is required."
	}

	remoteURL, err := github.UploadAndPushToGitHub(token, repoName, projectPath)
	if err != nil {
		return "Error: " + err.Error()
	}
	return remoteURL
}

func (a *App) FetchGitHubRepos() []github.Repository {
	token := a.database.GetSetting("github_token", "")
	if token == "" {
		token = os.Getenv("GITHUB_TOKEN")
	}

	client := github.NewClient(token)
	repos, err := client.GetUserRepos()
	if err != nil {
		return []github.Repository{}
	}
	return repos
}

func (a *App) CloneCloudRepo(url string) bool {
	roots, err := a.database.GetScanRoots()
	if err != nil || len(roots) == 0 {
		return false
	}
	targetDir := roots[0].Path
	err = github.CloneRepo(url, targetDir)
	return err == nil
}

func (a *App) OpenInEditor(editor string, path string) bool {
	err := system.OpenInEditor(editor, path)
	return err == nil
}

func (a *App) OpenInExplorer(path string) bool {
	err := system.OpenInExplorer(path)
	return err == nil
}

func (a *App) OpenInTerminal(path string) bool {
	err := system.OpenInTerminal(path)
	return err == nil
}

func (a *App) OpenURL(url string) bool {
	err := system.OpenURL(url)
	return err == nil
}

func (a *App) GetSetting(key string) string {
	return a.database.GetSetting(key, "")
}

func (a *App) SetSetting(key string, val string) bool {
	err := a.database.SetSetting(key, val)
	return err == nil
}

func (a *App) GetSystemStats() SystemStats {
	projects, _ := a.database.GetAllProjects()
	return SystemStats{
		CPUUsage:   28,
		MemoryUsage: "16.4 GB",
		Uptime:     "Active",
		TotalRepos: len(projects),
	}
}

// Spawns a lightweight standalone native child window instance
func (a *App) OpenSeparateWindow(viewRoute string, projectPath string) error {
	exePath, err := os.Executable()
	if err != nil {
		return err
	}
	cmd := exec.Command(exePath, "-window="+viewRoute, "-path="+projectPath)
	return cmd.Start()
}
