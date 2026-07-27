package github

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os/exec"
	"strings"
	"time"
)

type User struct {
	Login string `json:"login"`
	Name  string `json:"name"`
}

type Repository struct {
	ID            int64     `json:"id"`
	Name          string    `json:"name"`
	FullName      string    `json:"full_name"`
	HTMLURL       string    `json:"html_url"`
	CloneURL      string    `json:"clone_url"`
	Description   string    `json:"description"`
	Private       bool      `json:"private"`
	Fork          bool      `json:"fork"`
	Stargazers    int       `json:"stargazers_count"`
	ForksCount    int       `json:"forks_count"`
	OpenIssues    int       `json:"open_issues_count"`
	Language      string    `json:"language"`
	DefaultBranch string    `json:"default_branch"`
	PushedAt      time.Time `json:"pushed_at"`
}

type Client struct {
	token string
}

func NewClient(token string) *Client {
	return &Client{token: token}
}

func (c *Client) GetAuthenticatedUser() (*User, error) {
	if c.token == "" {
		return nil, fmt.Errorf("github PAT token is missing")
	}

	req, err := http.NewRequest("GET", "https://api.github.com/user", nil)
	if err != nil {
		return nil, err
	}

	req.Header.Set("Accept", "application/vnd.github.v3+json")
	req.Header.Set("Authorization", "token "+c.token)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("github authentication failed (HTTP %d)", resp.StatusCode)
	}

	var u User
	if err := json.NewDecoder(resp.Body).Decode(&u); err != nil {
		return nil, err
	}

	return &u, nil
}

func (c *Client) GetUserRepos() ([]Repository, error) {
	req, err := http.NewRequest("GET", "https://api.github.com/user/repos?sort=updated&per_page=100", nil)
	if err != nil {
		return nil, err
	}

	req.Header.Set("Accept", "application/vnd.github.v3+json")
	if c.token != "" {
		req.Header.Set("Authorization", "token "+c.token)
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("github request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("github api returned status %d", resp.StatusCode)
	}

	var repos []Repository
	if err := json.NewDecoder(resp.Body).Decode(&repos); err != nil {
		return nil, err
	}

	return repos, nil
}

func (c *Client) CreateRemoteRepo(repoName string, isPrivate bool) (*Repository, error) {
	if c.token == "" {
		return nil, fmt.Errorf("github personal access token required to upload local project")
	}

	cleanName := strings.ReplaceAll(repoName, " ", "-")

	payload := map[string]interface{}{
		"name":        cleanName,
		"private":     isPrivate,
		"auto_init":   false,
		"description": "Uploaded via WinManager Project Hub",
	}

	jsonBytes, _ := json.Marshal(payload)
	req, err := http.NewRequest("POST", "https://api.github.com/user/repos", bytes.NewBuffer(jsonBytes))
	if err != nil {
		return nil, err
	}

	req.Header.Set("Accept", "application/vnd.github.v3+json")
	req.Header.Set("Authorization", "token "+c.token)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusUnprocessableEntity {
		user, uErr := c.GetAuthenticatedUser()
		if uErr == nil {
			return &Repository{
				Name:     cleanName,
				HTMLURL:  fmt.Sprintf("https://github.com/%s/%s", user.Login, cleanName),
				CloneURL: fmt.Sprintf("https://github.com/%s/%s.git", user.Login, cleanName),
			}, nil
		}
	}

	if resp.StatusCode != http.StatusCreated && resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("failed to create repo on GitHub (HTTP %d)", resp.StatusCode)
	}

	var repo Repository
	if err := json.NewDecoder(resp.Body).Decode(&repo); err != nil {
		return nil, err
	}

	return &repo, nil
}

func UploadAndPushToGitHub(token string, repoName string, dirPath string) (string, error) {
	client := NewClient(token)

	user, err := client.GetAuthenticatedUser()
	if err != nil {
		return "", fmt.Errorf("authentication error: %w", err)
	}

	repo, err := client.CreateRemoteRepo(repoName, false)
	if err != nil {
		return "", err
	}
	_ = repo

	cmdInit := exec.Command("git", "init")
	cmdInit.Dir = dirPath
	_ = cmdInit.Run()

	cleanName := strings.ReplaceAll(repoName, " ", "-")
	authenticatedRemoteURL := fmt.Sprintf("https://%s@github.com/%s/%s.git", token, user.Login, cleanName)
	cleanPublicURL := fmt.Sprintf("https://github.com/%s/%s", user.Login, cleanName)

	_ = exec.Command("git", "remote", "remove", "origin").Run()
	cmdRemote := exec.Command("git", "remote", "add", "origin", authenticatedRemoteURL)
	cmdRemote.Dir = dirPath
	_ = cmdRemote.Run()

	cmdSetRemote := exec.Command("git", "remote", "set-url", "origin", authenticatedRemoteURL)
	cmdSetRemote.Dir = dirPath
	_ = cmdSetRemote.Run()

	cmdAdd := exec.Command("git", "add", ".")
	cmdAdd.Dir = dirPath
	_ = cmdAdd.Run()

	cmdCommit := exec.Command("git", "commit", "-m", "Upload project via WinManager")
	cmdCommit.Dir = dirPath
	_ = cmdCommit.Run()

	cmdBranch := exec.Command("git", "branch", "-M", "main")
	cmdBranch.Dir = dirPath
	_ = cmdBranch.Run()

	cmdPush := exec.Command("git", "push", "-u", "origin", "main")
	cmdPush.Dir = dirPath
	out, err := cmdPush.CombinedOutput()
	if err != nil {
		cmdPushAlt := exec.Command("git", "push", "origin", "HEAD")
		cmdPushAlt.Dir = dirPath
		outAlt, errAlt := cmdPushAlt.CombinedOutput()
		if errAlt != nil {
			return "", fmt.Errorf("git push failed: %s | %s", string(out), string(outAlt))
		}
	}

	return cleanPublicURL, nil
}

func CloneRepo(repoURL string, targetParentDir string) error {
	cmd := exec.Command("git", "clone", repoURL)
	cmd.Dir = targetParentDir
	return cmd.Run()
}
