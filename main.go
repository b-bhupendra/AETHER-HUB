package main

import (
	"embed"
	"flag"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/mac"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	windowView := flag.String("window", "main", "Specifies UI view")
	flag.Parse()

	width, height := 1240, 780
	title := "WinManager - Fluent Metro Project Hub"

	if *windowView != "main" {
		width, height = 450, 550
		title = "WinManager - Standalone Tile View"
	}

	app := NewApp()

	err := wails.Run(&options.App{
		Title:             title,
		Width:             width,
		Height:            height,
		Assets:            assets,
		Frameless:         true,
		CSSDragProperty:   "--wails-draggable",
		CSSDragValue:      "drag",
		BackgroundColour: &options.RGBA{R: 0, G: 0, B: 0, A: 0},

		Windows: &windows.Options{
			WebviewIsTransparent: true,
			WindowIsTranslucent:  true,
			BackdropType:         windows.Mica,
			DisableWindowIcon:    false,
		},
		Mac: &mac.Options{
			TitleBar: &mac.TitleBar{
				TitlebarAppearsTransparent: true,
				HideTitle:                  true,
				FullSizeContent:            true,
			},
			WebviewIsTransparent: true,
			WindowIsTranslucent:  true,
		},
		OnStartup: app.startup,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
