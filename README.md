# AETHER HUB 🌸

> **The Next-Gen Translucent Desktop Workspace & Project Management Engine for Developers**

[![Go](https://img.shields.io/badge/Go-1.26+-00ADD8?style=for-the-badge&logo=go&logoColor=white)](https://go.dev/)
[![Wails v2](https://img.shields.io/badge/Wails-v2.13-red?style=for-the-badge&logo=wails&logoColor=white)](https://wails.io/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Windows 11](https://img.shields.io/badge/Windows_11-Mica_Glass-0078D4?style=for-the-badge&logo=windows11&logoColor=white)](https://microsoft.com/windows)

---

## 🌟 Overview

**AETHER HUB** is a high-performance desktop application built using **Go**, **Wails v2**, **Vite**, **React**, **TypeScript**, **Tailwind CSS**, and **Framer Motion**. It transforms how developers organize, track, scan, and sync their projects locally and on GitHub.com.

Featuring a **Rose Quartz Glassmorphism UI** with hardware-accelerated **Windows 11 Mica backdrop translucency**, mouse-tracking **Fluent Reveal Spotlights**, and a 1-click **Antigravity IDE Launcher**, AETHER HUB provides an unparalleled aesthetic and workflow experience.

---

## ✨ Key Features

- 🌸 **Hardware-Accelerated Translucent Glass**: Native Windows 11 Mica glass backdrop (`WindowsIsTranslucent: true`) combined with ambient SVG Rose Quartz background artwork.
- ✨ **Fluent "Reveal Spotlight" Physics**: Interactive radial cursor-tracking spotlight built with `framer-motion` that lights up tile borders and backgrounds dynamically as your mouse moves.
- 🚀 **1-Click Antigravity IDE Launcher**: Instantly open any project directly in **Antigravity IDE**, **VS Code**, **File Explorer**, or **PowerShell Terminal**.
- ⚡ **Multi-Threaded Code Scanner**: Goroutine-powered directory crawler automatically identifies:
  - 🦀 **Rust** (`Cargo.toml`)
  - 🐹 **Go** (`go.mod`)
  - 🟦 **TypeScript / JavaScript** (`package.json`, `next.config.js`, `vite.config.ts`)
  - 🐍 **Python** (`pyproject.toml`, `requirements.txt`)
  - ⚡ **Zig** (`build.zig`)
  - ⚡ **C / C++** (`CMakeLists.txt`, `Makefile`)
  - ☕ **Java / Kotlin** (`pom.xml`, `build.gradle`)
  - 🔷 **.NET / C#** (`.csproj`, `.sln`)
  - 🐳 **Docker Container Stacks** (`Dockerfile`, `docker-compose.yml`)
- ☁ **PAT-Authenticated GitHub Remote Push**: 
  - Automatically creates remote repositories on GitHub.com via REST API.
  - Sets authenticated remote origin (`https://<TOKEN>@github.com/<USER>/<REPO>.git`).
  - Stages, commits, and pushes code seamlessly with 0 credential prompts.
- 📊 **Real-time Online Sync Metrics**: Calculates Git branch status against GitHub `origin`:
  - `Online (Forward +X)` — Local commits waiting to be pushed.
  - `Online (Lagging -Y)` — Remote GitHub commits waiting to be pulled.
  - `Online (Synced ✓)` — Repository is 100% up to date.
- 🧠 **Intelligent Regex `.gitignore` Generator**: Scans project files using regex rules to auto-detect logs, binaries, secrets (`.env`), build directories, and editor noise before running `git init`.
- 🌐 **Unified Workspace Dashboard**: View local projects and online GitHub repositories side-by-side with source filter tabs (`Both (Unified)`, `Local Only`, `GitHub Online`).
- 🎭 **Workspace Identity Dropdown**: Switch on-the-fly between curated Greek & Sanskrit workspace titles (*AETHER HUB*, *KRONOS FORGE*, *SUTRA ENGINE*, *KALPA*, *PRAPANCHA*).

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Language & Core Engine** | Go 1.26+ |
| **Desktop Application Framework** | Wails v2 (`github.com/wailsapp/wails/v2`) |
| **Database** | Pure Go SQLite (`modernc.org/sqlite`) |
| **Frontend UI Framework** | React 19 + TypeScript |
| **Styling & Design System** | Tailwind CSS v4 + PostCSS |
| **Animations & Motion Physics** | Framer Motion |
| **Icons & Visual Assets** | Lucide React |

---

## 🚀 Getting Started

### Prerequisites
Make sure you have installed:
- [Go 1.20+](https://go.dev/dl/)
- [Node.js 18+](https://nodejs.org/)
- [Wails v2 CLI](https://wails.io/docs/gettingstarted/installation) (`go install github.com/wailsapp/wails/v2/cmd/wails@latest`)

### 1. Clone the Repository
```bash
git clone https://github.com/b-bhupendra/AETHER-HUB.git
cd AETHER-HUB
```

### 2. Run in Live-Reload Development Mode
```bash
wails dev
```
This launches the native desktop window with instant Hot Module Replacement (HMR) for React edits and automatic re-compilation for Go backend changes.

### 3. Build Production Executable (.exe)
```bash
wails build
```
The compiled standalone executable binary will be generated at:
`build/bin/AETHER-HUB.exe` (or `project-manager-fluent.exe`).

---

## 📖 Directory Structure

```
AETHER-HUB/
├── app.go                  # Go Backend App controller exposed to Wails bindings
├── main.go                 # Application entry point with Windows Mica configuration
├── pkg/
│   ├── db/                 # SQLite database storage & schema migration
│   ├── github/             # GitHub API client & PAT remote authentication
│   ├── gitignore/          # Intelligent regex .gitignore generator & git init
│   ├── scanner/            # Multi-threaded recursive folder scanner
│   └── system/             # Cross-platform IDE & terminal launcher
├── frontend/
│   ├── src/
│   │   ├── App.tsx         # Main Unified Workspace Dashboard
│   │   ├── components font/# FluentTile, FluentTitlebar, GitHubModal
│   │   └── style.css       # Tailwind directives & Acrylic scrollbars
│   ├── package.json        # Frontend dependencies
│   └── vite.config.ts      # Vite configuration
└── README.md
```

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

Developed with ❤️ using **Go** and **Wails v2**.
