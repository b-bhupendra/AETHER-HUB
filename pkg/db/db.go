package db

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

type Project struct {
	ID              int64  `json:"id"`
	Name            string `json:"name"`
	Path            string `json:"path"`
	PrimaryLanguage string `json:"primaryLanguage"`
	ProjectType     string `json:"projectType"`
	Version         string `json:"version"`
	GitRemoteURL    string `json:"gitRemoteUrl"`
	GitBranch       string `json:"gitBranch"`
	SyncStatus      string `json:"syncStatus"`
	IsGitDirty      bool   `json:"isGitDirty"`
	LastCommitMsg   string `json:"lastCommitMsg"`
	LastCommitDate  string `json:"lastCommitDate"`
	IsFavorite      bool   `json:"isFavorite"`
	Tags            string `json:"tags"`
	ScanRoot        string `json:"scanRoot"`
	LastModified    string `json:"lastModified"`
	CreatedAt       string `json:"createdAt"`
}

type ScanRoot struct {
	ID           int64  `json:"id"`
	Path         string `json:"path"`
	IsActive     bool   `json:"isActive"`
	LastScanned  string `json:"lastScanned"`
	ProjectCount int    `json:"projectCount"`
}

type DB struct {
	conn *sql.DB
}

func GetDBPath() string {
	homeDir, err := os.UserHomeDir()
	if err != nil {
		return "projects.db"
	}
	appDir := filepath.Join(homeDir, ".project-manager")
	_ = os.MkdirAll(appDir, 0755)
	return filepath.Join(appDir, "projects.db")
}

func NewDB(dbPath string) (*DB, error) {
	if dbPath == "" {
		dbPath = GetDBPath()
	}

	conn, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, fmt.Errorf("failed to open sqlite database: %w", err)
	}

	db := &DB{conn: conn}
	if err := db.initSchema(); err != nil {
		conn.Close()
		return nil, fmt.Errorf("failed to init schema: %w", err)
	}

	return db, nil
}

func (d *DB) Close() error {
	if d.conn != nil {
		return d.conn.Close()
	}
	return nil
}

func (d *DB) initSchema() error {
	schema := `
	CREATE TABLE IF NOT EXISTS scan_roots (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		path TEXT UNIQUE NOT NULL,
		is_active INTEGER DEFAULT 1,
		last_scanned TEXT DEFAULT ''
	);

	CREATE TABLE IF NOT EXISTS projects (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		path TEXT UNIQUE NOT NULL,
		primary_language TEXT NOT NULL,
		project_type TEXT NOT NULL,
		version TEXT DEFAULT 'v1.0.0',
		git_remote_url TEXT DEFAULT '',
		git_branch TEXT DEFAULT '',
		sync_status TEXT DEFAULT 'Local Only',
		is_git_dirty INTEGER DEFAULT 0,
		last_commit_msg TEXT DEFAULT '',
		last_commit_date TEXT DEFAULT '',
		is_favorite INTEGER DEFAULT 0,
		tags TEXT DEFAULT '',
		scan_root TEXT DEFAULT '',
		last_modified TEXT DEFAULT '',
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);

	CREATE TABLE IF NOT EXISTS settings (
		key TEXT PRIMARY KEY,
		value TEXT NOT NULL
	);
	`
	_, err := d.conn.Exec(schema)
	_, _ = d.conn.Exec(`ALTER TABLE projects ADD COLUMN sync_status TEXT DEFAULT 'Local Only';`)
	_, _ = d.conn.Exec(`ALTER TABLE projects ADD COLUMN version TEXT DEFAULT 'v1.0.0';`)

	return err
}

func (d *DB) SaveProject(p Project) error {
	query := `
	INSERT INTO projects (
		name, path, primary_language, project_type, version, git_remote_url,
		git_branch, sync_status, is_git_dirty, last_commit_msg, last_commit_date,
		scan_root, last_modified, updated_at
	) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
	ON CONFLICT(path) DO UPDATE SET
		name = excluded.name,
		primary_language = excluded.primary_language,
		project_type = excluded.project_type,
		version = excluded.version,
		git_remote_url = excluded.git_remote_url,
		git_branch = excluded.git_branch,
		sync_status = excluded.sync_status,
		is_git_dirty = excluded.is_git_dirty,
		last_commit_msg = excluded.last_commit_msg,
		last_commit_date = excluded.last_commit_date,
		scan_root = excluded.scan_root,
		last_modified = excluded.last_modified,
		updated_at = CURRENT_TIMESTAMP;
	`
	isDirty := 0
	if p.IsGitDirty {
		isDirty = 1
	}

	if p.Version == "" {
		p.Version = "v1.0.0"
	}
	if p.SyncStatus == "" {
		p.SyncStatus = "Local Only"
	}

	_, err := d.conn.Exec(query,
		p.Name, p.Path, p.PrimaryLanguage, p.ProjectType, p.Version, p.GitRemoteURL,
		p.GitBranch, p.SyncStatus, isDirty, p.LastCommitMsg, p.LastCommitDate,
		p.ScanRoot, p.LastModified,
	)
	return err
}

func (d *DB) GetAllProjects() ([]Project, error) {
	query := `SELECT id, name, path, primary_language, project_type, version, git_remote_url,
		git_branch, sync_status, is_git_dirty, last_commit_msg, last_commit_date, is_favorite,
		tags, scan_root, last_modified, created_at FROM projects ORDER BY is_favorite DESC, updated_at DESC`

	rows, err := d.conn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []Project
	for rows.Next() {
		var p Project
		var isDirty, isFav int
		err := rows.Scan(
			&p.ID, &p.Name, &p.Path, &p.PrimaryLanguage, &p.ProjectType, &p.Version,
			&p.GitRemoteURL, &p.GitBranch, &p.SyncStatus, &isDirty, &p.LastCommitMsg,
			&p.LastCommitDate, &isFav, &p.Tags, &p.ScanRoot, &p.LastModified, &p.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		p.IsGitDirty = (isDirty == 1)
		p.IsFavorite = (isFav == 1)
		list = append(list, p)
	}

	return list, nil
}

func (d *DB) ToggleFavorite(projectID int64) (bool, error) {
	var current int
	err := d.conn.QueryRow(`SELECT is_favorite FROM projects WHERE id = ?`, projectID).Scan(&current)
	if err != nil {
		return false, err
	}

	newValue := 0
	if current == 0 {
		newValue = 1
	}

	_, err = d.conn.Exec(`UPDATE projects SET is_favorite = ? WHERE id = ?`, newValue, projectID)
	return newValue == 1, err
}

func (d *DB) DeleteProject(projectID int64) error {
	_, err := d.conn.Exec(`DELETE FROM projects WHERE id = ?`, projectID)
	return err
}

func (d *DB) AddScanRoot(path string) error {
	_, err := d.conn.Exec(`INSERT OR IGNORE INTO scan_roots (path, is_active) VALUES (?, 1)`, path)
	return err
}

func (d *DB) RemoveScanRoot(id int64) error {
	_, err := d.conn.Exec(`DELETE FROM scan_roots WHERE id = ?`, id)
	return err
}

func (d *DB) GetScanRoots() ([]ScanRoot, error) {
	query := `
	SELECT sr.id, sr.path, sr.is_active, sr.last_scanned, COUNT(p.id)
	FROM scan_roots sr
	LEFT JOIN projects p ON p.scan_root = sr.path
	GROUP BY sr.id
	ORDER BY sr.id DESC`

	rows, err := d.conn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var roots []ScanRoot
	for rows.Next() {
		var r ScanRoot
		var isActive int
		if err := rows.Scan(&r.ID, &r.Path, &isActive, &r.LastScanned, &r.ProjectCount); err != nil {
			return nil, err
		}
		r.IsActive = (isActive == 1)
		roots = append(roots, r)
	}
	return roots, nil
}

func (d *DB) UpdateScanRootTime(path string, timestamp string) error {
	_, err := d.conn.Exec(`UPDATE scan_roots SET last_scanned = ? WHERE path = ?`, timestamp, path)
	return err
}

func (d *DB) GetSetting(key string, defaultValue string) string {
	var val string
	err := d.conn.QueryRow(`SELECT value FROM settings WHERE key = ?`, key).Scan(&val)
	if err != nil {
		return defaultValue
	}
	return val
}

func (d *DB) SetSetting(key string, value string) error {
	_, err := d.conn.Exec(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, key, value)
	return err
}
