using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ElmStudio;

internal sealed class MainForm : Form
{
    private const string AppHost = "appassets.local";
    private const string AppUrl = $"https://{AppHost}/index.html";

    private readonly WebView2 _webView = new();
    private readonly string? _initialTab;
    private readonly string _stateDir;
    private readonly string _stateFile;

    internal MainForm(string? initialTab)
    {
        _initialTab = initialTab;
        _stateDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ElmStudio");
        Directory.CreateDirectory(_stateDir);
        _stateFile = Path.Combine(_stateDir, "window.json");

        Text = "ELM Studio — PvZ2 关卡工坊";
        MinimumSize = new Size(720, 560);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(8, 13, 22);
        Icon = LoadIcon();
        RestoreWindowBounds();

        _webView.Dock = DockStyle.Fill;
        _webView.DefaultBackgroundColor = Color.FromArgb(8, 13, 22);
        Controls.Add(_webView);

        BuildMenu();
        Load += async (_, _) => await InitializeAsync();
        HandleCreated += (_, _) => ApplyDarkTitleBar();
        FormClosing += (_, _) => SaveBounds();
    }

    [System.Runtime.InteropServices.DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);

    /// <summary>Ask DWM for the immersive dark title bar (Windows 10 1809+).</summary>
    private void ApplyDarkTitleBar()
    {
        try
        {
            int enabled = 1;
            bool ok = DwmSetWindowAttribute(Handle, 20 /* DWMWA_USE_IMMERSIVE_DARK_MODE */, ref enabled, sizeof(int)) == 0;
            if (!ok)
            {
                ok = DwmSetWindowAttribute(Handle, 19 /* pre-20H1 build */, ref enabled, sizeof(int)) == 0;
            }

            // Windows 11 also tints the caption with the system accent colour, so pin
            // the caption/text colours to the app palette (COLORREF = 0x00BBGGRR).
            if (ok)
            {
                int caption = 0x0020120B; // #0b1220
                int text = 0x00F7EDE6;    // #e6edf7
                if (DwmSetWindowAttribute(Handle, 35 /* DWMWA_CAPTION_COLOR */, ref caption, sizeof(int)) != 0)
                {
                    int border = 0x00202C1F; // #1f2c20-ish border for older builds
                    DwmSetWindowAttribute(Handle, 34 /* DWMWA_BORDER_COLOR */, ref border, sizeof(int));
                }
                DwmSetWindowAttribute(Handle, 36 /* DWMWA_TEXT_COLOR */, ref text, sizeof(int));
            }
        }
        catch
        {
            /* older Windows — keep the default chrome */
        }
    }

    private void BuildMenu()
    {
        var menu = new MenuStrip
        {
            BackColor = Color.FromArgb(14, 21, 36),
            ForeColor = Color.FromArgb(230, 237, 247),
            Renderer = new ToolStripProfessionalRenderer(new DarkMenuColors()),
            Padding = new Padding(6, 2, 0, 2),
        };

        var file = new ToolStripMenuItem("&File");
        file.DropDownItems.Add(NewItem("&New level", Keys.Control | Keys.N, () => SendHost("new")));
        file.DropDownItems.Add(NewItem("&Open…", Keys.Control | Keys.O, () => SendHost("open")));
        file.DropDownItems.Add(NewItem("&Save as…", Keys.Control | Keys.S, () => SendHost("save")));
        file.DropDownItems.Add(new ToolStripSeparator());
        file.DropDownItems.Add(NewItem("E&xit", Keys.Alt | Keys.F4, Close));

        var edit = new ToolStripMenuItem("&Edit");
        edit.DropDownItems.Add(NewItem("&Undo", Keys.Control | Keys.Z, () => SendRaw("document.execCommand && window.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true}))")));
        edit.DropDownItems.Add(NewItem("&Redo", Keys.Control | Keys.Y, () => SendRaw("window.dispatchEvent(new KeyboardEvent('keydown',{key:'y',ctrlKey:true}))")));

        var view = new ToolStripMenuItem("&View");
        view.DropDownItems.Add(NewItem("&Reload", Keys.F5, () => _webView.CoreWebView2?.Reload()));
        view.DropDownItems.Add(NewItem("Developer &tools", Keys.F12, OpenDevTools));
        view.DropDownItems.Add(new ToolStripSeparator());
        view.DropDownItems.Add(NewItem("Zoom &in", Keys.Control | Keys.Oemplus, () => _webView.ZoomFactor = Math.Min(3, _webView.ZoomFactor + 0.1f)));
        view.DropDownItems.Add(NewItem("Zoom &out", Keys.Control | Keys.OemMinus, () => _webView.ZoomFactor = Math.Max(0.5, _webView.ZoomFactor - 0.1f)));
        view.DropDownItems.Add(NewItem("&Reset zoom", Keys.Control | Keys.D0, () => _webView.ZoomFactor = 1f));

        var help = new ToolStripMenuItem("&Help");
        help.DropDownItems.Add(NewItem("&About", Keys.None, ShowAbout));
        help.DropDownItems.Add(NewItem("&Open data folder", Keys.None, () => OpenPath(_stateDir)));

        menu.Items.AddRange(new ToolStripItem[] { file, edit, view, help });
        MainMenuStrip = menu;
        Controls.Add(menu);
    }

    private static ToolStripMenuItem NewItem(string text, Keys keys, Action action)
    {
        var item = new ToolStripMenuItem(text) { ShortcutKeys = keys, ShowShortcutKeys = keys != Keys.None };
        item.Click += (_, _) => action();
        return item;
    }

    private async System.Threading.Tasks.Task InitializeAsync()
    {
        var webRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        if (!File.Exists(Path.Combine(webRoot, "index.html")))
        {
            MessageBox.Show(
                $"The web bundle is missing:\n{webRoot}\n\nRun `npm run build` and rebuild the desktop app.",
                "ELM Studio", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
            return;
        }

        try
        {
            var userData = Path.Combine(_stateDir, "WebView2");
            Directory.CreateDirectory(userData);
            var env = await CoreWebView2Environment.CreateAsync(null, userData);
            await _webView.EnsureCoreWebView2Async(env);
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "WebView2 runtime is required.\n\nIt ships with Windows 10/11 and Microsoft Edge; " +
                "install the Evergreen runtime from https://developer.microsoft.com/microsoft-edge/webview2/ " +
                $"if this persists.\n\n{ex.Message}",
                "ELM Studio", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
            return;
        }

        var core = _webView.CoreWebView2;
        core.Settings.AreDevToolsEnabled = true;
        core.Settings.AreDefaultContextMenusEnabled = true;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsZoomControlEnabled = true;
        core.Settings.AreBrowserAcceleratorKeysEnabled = true;
        core.SetVirtualHostNameToFolderMapping(AppHost, webRoot, CoreWebView2HostResourceAccessKind.Allow);
        core.WebMessageReceived += OnWebMessage;
        core.NewWindowRequested += (_, e) =>
        {
            e.Handled = true;
            OpenPath(e.Uri);
        };
        core.DocumentTitleChanged += (_, _) =>
        {
            var title = core.DocumentTitle;
            if (!string.IsNullOrWhiteSpace(title)) Text = title.Replace(" · ", " — ");
        };

        _webView.Source = new Uri(_initialTab is null ? AppUrl : $"{AppUrl}#{_initialTab}");
    }

    private void OnWebMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(e.WebMessageAsJson);
        }
        catch
        {
            return;
        }

        using (doc)
        {
            var root = doc.RootElement;
            if (!root.TryGetProperty("cmd", out var cmdProp)) return;
            var cmd = cmdProp.GetString();
            var id = root.TryGetProperty("id", out var idProp) ? idProp.GetString() ?? "" : "";

            switch (cmd)
            {
                case "save-file":
                {
                    var name = root.TryGetProperty("name", out var n) ? n.GetString() ?? "level.json" : "level.json";
                    var content = root.TryGetProperty("content", out var c) ? c.GetString() ?? "" : "";
                    using var dialog = new SaveFileDialog
                    {
                        Title = "Save level",
                        FileName = name,
                        Filter = "Level JSON (*.json)|*.json|All files (*.*)|*.*",
                        DefaultExt = "json",
                        AddExtension = true,
                        OverwritePrompt = true,
                    };
                    if (dialog.ShowDialog(this) != DialogResult.OK)
                    {
                        Reply(id, false, "");
                        return;
                    }
                    try
                    {
                        File.WriteAllText(dialog.FileName, content, new UTF8Encoding(false));
                        Reply(id, true, dialog.FileName);
                    }
                    catch (Exception ex)
                    {
                        MessageBox.Show(this, ex.Message, "Could not save", MessageBoxButtons.OK, MessageBoxIcon.Error);
                        Reply(id, false, "");
                    }
                    return;
                }
                case "save-binary":
                {
                    var name = root.TryGetProperty("name", out var n) ? n.GetString() ?? "level.rton" : "level.rton";
                    var base64 = root.TryGetProperty("base64", out var b) ? b.GetString() ?? "" : "";
                    using var dialog = new SaveFileDialog
                    {
                        Title = "Save RTON level",
                        FileName = name,
                        Filter = "RTON (*.rton)|*.rton|All files (*.*)|*.*",
                        DefaultExt = "rton",
                        AddExtension = true,
                        OverwritePrompt = true,
                    };
                    if (dialog.ShowDialog(this) != DialogResult.OK)
                    {
                        Reply(id, false, "");
                        return;
                    }
                    try
                    {
                        // RTON export: the web layer sends raw bytes as base64.
                        File.WriteAllBytes(dialog.FileName, Convert.FromBase64String(base64));
                        Reply(id, true, dialog.FileName);
                    }
                    catch (Exception ex)
                    {
                        MessageBox.Show(this, ex.Message, "Could not save", MessageBoxButtons.OK, MessageBoxIcon.Error);
                        Reply(id, false, "");
                    }
                    return;
                }
                case "open-file":
                {
                    using var dialog = new OpenFileDialog
                    {
                        Title = "Open level",
                        Filter = "Level files (*.json;*.rton)|*.json;*.rton|All files (*.*)|*.*",
                        CheckFileExists = true,
                    };
                    if (dialog.ShowDialog(this) != DialogResult.OK)
                    {
                        Reply(id, false, "");
                        return;
                    }
                    try
                    {
                        // Level files may be binary (PvZ2 .rton), so always hand the web
                        // layer raw bytes as base64 inside a JSON string payload.
                        var bytes = File.ReadAllBytes(dialog.FileName);
                        var payload = JsonSerializer.Serialize(new
                        {
                            name = Path.GetFileName(dialog.FileName),
                            base64 = Convert.ToBase64String(bytes),
                        });
                        Reply(id, true, payload);
                    }
                    catch (Exception ex)
                    {
                        MessageBox.Show(this, ex.Message, "Could not open", MessageBoxButtons.OK, MessageBoxIcon.Error);
                        Reply(id, false, "");
                    }
                    return;
                }
            }
        }
    }

    private void Reply(string id, bool ok, string payload)
    {
        if (_webView.CoreWebView2 is null) return;
        var script = $"window.__elmNativeReply({JsonSerializer.Serialize(id)}, {(ok ? "true" : "false")}, {JsonSerializer.Serialize(payload)})";
        _webView.CoreWebView2.ExecuteScriptAsync(script);
    }

    private void SendHost(string cmd)
    {
        var script = $"window.postMessage({{__host:{{cmd:{JsonSerializer.Serialize(cmd)}}}}}, '*')";
        _webView.CoreWebView2?.ExecuteScriptAsync(script);
    }

    private void SendRaw(string script) => _webView.CoreWebView2?.ExecuteScriptAsync(script);

    private void OpenDevTools()
    {
        if (_webView.CoreWebView2 is not null) _webView.CoreWebView2.OpenDevToolsWindow();
    }

    private void ShowAbout()
    {
        MessageBox.Show(this,
            "ELM Studio 1.0.0\n\nA cross-platform Plants vs. Zombies 2 level editor.\n" +
            "Level data and format follow ELM (Easy Level Maker) Ver-10.3 and blazingzephyr/level-editor.\n\n" +
            "MIT License · https://github.com/apples1949/elm-studio",
            "About ELM Studio", MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    private static void OpenPath(string path)
    {
        try
        {
            Process.Start(new ProcessStartInfo(path) { UseShellExecute = true });
        }
        catch
        {
            /* ignore */
        }
    }

    private static Icon LoadIcon()
    {
        try
        {
            var exe = Environment.ProcessPath;
            if (!string.IsNullOrEmpty(exe))
            {
                var icon = Icon.ExtractAssociatedIcon(exe);
                if (icon is not null) return icon;
            }
        }
        catch
        {
            /* fall through */
        }
        return SystemIcons.Application;
    }

    private void RestoreWindowBounds()
    {
        try
        {
            if (!File.Exists(_stateFile)) return;
            var json = File.ReadAllText(_stateFile);
            var b = JsonSerializer.Deserialize<SavedWindowState>(json);
            if (b is null) return;
            if (b.Width >= MinimumSize.Width && b.Height >= MinimumSize.Height)
            {
                StartPosition = FormStartPosition.Manual;
                Bounds = new Rectangle(b.X, b.Y, b.Width, b.Height);
            }
            if (b.Maximized) WindowState = FormWindowState.Maximized;
        }
        catch
        {
            /* ignore corrupt state */
        }
    }

    private void SaveBounds()
    {
        try
        {
            var b = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var state = new SavedWindowState
            {
                X = b.X, Y = b.Y, Width = b.Width, Height = b.Height,
                Maximized = WindowState == FormWindowState.Maximized,
            };
            File.WriteAllText(_stateFile, JsonSerializer.Serialize(state));
        }
        catch
        {
            /* ignore */
        }
    }

    private sealed class SavedWindowState
    {
        public int X { get; set; }
        public int Y { get; set; }
        public int Width { get; set; }
        public int Height { get; set; }
        public bool Maximized { get; set; }
    }

    private sealed class DarkMenuColors : ProfessionalColorTable
    {
        public override Color MenuItemSelected => Color.FromArgb(26, 38, 58);
        public override Color MenuItemSelectedGradientBegin => Color.FromArgb(26, 38, 58);
        public override Color MenuItemSelectedGradientEnd => Color.FromArgb(26, 38, 58);
        public override Color MenuItemBorder => Color.FromArgb(44, 61, 92);
        public override Color MenuBorder => Color.FromArgb(31, 44, 68);
        public override Color ToolStripDropDownBackground => Color.FromArgb(14, 21, 36);
        public override Color ImageMarginGradientBegin => Color.FromArgb(14, 21, 36);
        public override Color ImageMarginGradientMiddle => Color.FromArgb(14, 21, 36);
        public override Color ImageMarginGradientEnd => Color.FromArgb(14, 21, 36);
        public override Color SeparatorDark => Color.FromArgb(31, 44, 68);
        public override Color SeparatorLight => Color.FromArgb(31, 44, 68);
    }
}
