package system

import (
	"fmt"
	"os/exec"
	"runtime"
)

func OpenInEditor(editor string, path string) error {
	var cmd *exec.Cmd

	switch editor {
	case "antigravity":
		if runtime.GOOS == "windows" {
			cmd = exec.Command("cmd.exe", "/c", "start", "antigravity", path)
		} else {
			cmd = exec.Command("antigravity", path)
		}
	case "cursor":
		cmd = exec.Command("cursor", path)
	case "notepad":
		if runtime.GOOS == "windows" {
			cmd = exec.Command("notepad", path)
		} else {
			cmd = exec.Command("gedit", path)
		}
	default: // "code"
		cmd = exec.Command("code", path)
	}

	return cmd.Start()
}

func OpenInExplorer(path string) error {
	var cmd *exec.Cmd

	if runtime.GOOS == "windows" {
		cmd = exec.Command("explorer.exe", path)
	} else {
		cmd = exec.Command("xdg-open", path)
	}

	return cmd.Start()
}

func OpenInTerminal(path string) error {
	var cmd *exec.Cmd

	if runtime.GOOS == "windows" {
		cmd = exec.Command("cmd.exe", "/c", "start", "powershell", "-NoExit", "-Command", fmt.Sprintf("Set-Location -Path '%s'", path))
	} else {
		cmd = exec.Command("x-terminal-emulator", "--working-directory="+path)
	}

	return cmd.Start()
}

func OpenURL(url string) error {
	var cmd *exec.Cmd

	if runtime.GOOS == "windows" {
		cmd = exec.Command("cmd.exe", "/c", "start", "", url)
	} else if runtime.GOOS == "darwin" {
		cmd = exec.Command("open", url)
	} else {
		cmd = exec.Command("xdg-open", url)
	}

	return cmd.Start()
}
