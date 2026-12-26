using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace FileCrateDesktop
{
    static class Program
    {
        private static string SpoolDir;
        private static string WatchDir;
        private static string QueueDir;
        private static string WebRoot;
        private static int Port;
        private static HttpListener Listener;
        private static NotifyIcon TrayIcon;
        private static volatile bool Running = true;
        private static int JobCounter = 0;
        private static readonly HashSet<string> SeenWatchFiles = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        [STAThread]
        static void Main(string[] args)
        {
            bool createdNew;
            using (Mutex mutex = new Mutex(true, "FileCrateDesktopCollectorMutex", out createdNew))
            {
                if (!createdNew)
                {
                    MessageBox.Show(
                        "FileCrate Desktop Print Collector is already running in your Windows system tray (bottom-right).",
                        "FileCrate Desktop",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                    return;
                }

                string localApp = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "FileCrate");
                SpoolDir = Path.Combine(localApp, "Spool");
                QueueDir = Path.Combine(localApp, "Queue");
                WatchDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "FileCrate AutoCAD Plots");

                string exeDir = AppDomain.CurrentDomain.BaseDirectory;
                WebRoot = Directory.Exists(Path.Combine(exeDir, "web"))
                    ? Path.Combine(exeDir, "web")
                    : exeDir;

                Directory.CreateDirectory(SpoolDir);
                Directory.CreateDirectory(QueueDir);
                Directory.CreateDirectory(WatchDir);

                bool headlessTest = Array.Exists(args, a => a.Equals("--test", StringComparison.OrdinalIgnoreCase));
                int forcedPort = 0;
                foreach (string a in args)
                {
                    if (a.StartsWith("--port=", StringComparison.OrdinalIgnoreCase))
                        int.TryParse(a.Substring(7), out forcedPort);
                }
                Port = forcedPort > 0 ? forcedPort : GetFreeTcpPort();
                StartHttpServer();

                Thread watcherThread = new Thread(PollSpoolAndWatchFolder);
                watcherThread.IsBackground = true;
                watcherThread.Start();

                if (headlessTest)
                {
                    Thread.Sleep(10000);
                    Running = false;
                    try { Listener.Stop(); } catch { }
                    return;
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                ContextMenu menu = new ContextMenu();
                menu.MenuItems.Add("Open FileCrate Print Collector", (s, e) => OpenCollectorWindow());
                menu.MenuItems.Add("Open AutoCAD Watch Folder", (s, e) => Process.Start("explorer.exe", WatchDir));
                menu.MenuItems.Add("Clear Print Queue", (s, e) => ClearQueue());
                menu.MenuItems.Add("-");
                menu.MenuItems.Add("Exit FileCrate Desktop", (s, e) => {
                    Running = false;
                    try { Listener.Stop(); } catch { }
                    TrayIcon.Visible = false;
                    Application.Exit();
                });

                TrayIcon = new NotifyIcon();
                TrayIcon.Icon = SystemIcons.Application;
                TrayIcon.Text = "FileCrate Print Collector (AutoCAD Ready)";
                TrayIcon.ContextMenu = menu;
                TrayIcon.Visible = true;
                TrayIcon.DoubleClick += (s, e) => OpenCollectorWindow();

                OpenCollectorWindow();
                Application.Run();
            }
        }

        private static int GetFreeTcpPort()
        {
            TcpListener l = new TcpListener(IPAddress.Loopback, 0);
            l.Start();
            int p = ((IPEndPoint)l.LocalEndpoint).Port;
            l.Stop();
            return p;
        }

        private static void StartHttpServer()
        {
            Listener = new HttpListener();
            Listener.Prefixes.Add("http://127.0.0.1:" + Port + "/");
            Listener.Start();

            Thread serverThread = new Thread(() =>
            {
                while (Running)
                {
                    try
                    {
                        HttpListenerContext ctx = Listener.GetContext();
                        ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx));
                    }
                    catch
                    {
                        if (!Running) break;
                    }
                }
            });
            serverThread.IsBackground = true;
            serverThread.Start();
        }

        private static void HandleRequest(HttpListenerContext ctx)
        {
            try
            {
                string rawPath = Uri.UnescapeDataString(ctx.Request.Url.AbsolutePath ?? "/");
                ctx.Response.Headers.Add("Cache-Control", "no-store");

                if (rawPath == "/api/jobs" && ctx.Request.HttpMethod == "GET")
                {
                    string json = BuildJobsJson();
                    byte[] data = Encoding.UTF8.GetBytes(json);
                    ctx.Response.ContentType = "application/json; charset=utf-8";
                    ctx.Response.ContentLength64 = data.Length;
                    ctx.Response.OutputStream.Write(data, 0, data.Length);
                    ctx.Response.Close();
                    return;
                }

                if (rawPath.StartsWith("/api/jobs/") && ctx.Request.HttpMethod == "GET")
                {
                    string id = Path.GetFileName(rawPath.Substring("/api/jobs/".Length));
                    string filePath = Path.Combine(QueueDir, id);
                    if (!File.Exists(filePath))
                    {
                        ctx.Response.StatusCode = 404;
                        ctx.Response.Close();
                        return;
                    }
                    byte[] pdfBytes = File.ReadAllBytes(filePath);
                    ctx.Response.ContentType = "application/pdf";
                    ctx.Response.ContentLength64 = pdfBytes.Length;
                    ctx.Response.OutputStream.Write(pdfBytes, 0, pdfBytes.Length);
                    ctx.Response.Close();
                    return;
                }

                if (rawPath == "/api/clear" && ctx.Request.HttpMethod == "POST")
                {
                    ClearQueue();
                    byte[] ok = Encoding.UTF8.GetBytes("{\"cleared\":true}");
                    ctx.Response.ContentType = "application/json";
                    ctx.Response.OutputStream.Write(ok, 0, ok.Length);
                    ctx.Response.Close();
                    return;
                }

                string rel = rawPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                if (string.IsNullOrEmpty(rel)) rel = "autocad-print-collector.html";
                string full = Path.GetFullPath(Path.Combine(WebRoot, rel));
                if (!full.StartsWith(Path.GetFullPath(WebRoot), StringComparison.OrdinalIgnoreCase) || !File.Exists(full))
                {
                    ctx.Response.StatusCode = 404;
                    ctx.Response.Close();
                    return;
                }

                byte[] fileBytes = File.ReadAllBytes(full);
                ctx.Response.ContentType = GetMimeType(full);
                ctx.Response.ContentLength64 = fileBytes.Length;
                ctx.Response.OutputStream.Write(fileBytes, 0, fileBytes.Length);
                ctx.Response.Close();
            }
            catch
            {
                try { ctx.Response.StatusCode = 500; ctx.Response.Close(); } catch { }
            }
        }

        private static string GetMimeType(string file)
        {
            string ext = Path.GetExtension(file).ToLowerInvariant();
            switch (ext)
            {
                case ".html": return "text/html; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".js": return "application/javascript; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".svg": return "image/svg+xml";
                case ".pdf": return "application/pdf";
                default: return "application/octet-stream";
            }
        }

        private static string BuildJobsJson()
        {
            DirectoryInfo di = new DirectoryInfo(QueueDir);
            FileInfo[] files = di.GetFiles("*.pdf");
            Array.Sort(files, (a, b) => a.CreationTimeUtc.CompareTo(b.CreationTimeUtc));

            StringBuilder sb = new StringBuilder();
            sb.Append("[");
            for (int i = 0; i < files.Length; i++)
            {
                FileInfo f = files[i];
                if (i > 0) sb.Append(",");
                sb.Append("{");
                sb.Append("\"id\":\"").Append(EscapeJson(f.Name)).Append("\",");
                sb.Append("\"name\":\"").Append(EscapeJson(f.Name)).Append("\",");
                sb.Append("\"size\":").Append(f.Length);
                sb.Append("}");
            }
            sb.Append("]");
            return sb.ToString();
        }

        private static string EscapeJson(string s)
        {
            return (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"");
        }

        private static void ClearQueue()
        {
            try
            {
                foreach (string f in Directory.GetFiles(QueueDir, "*.pdf"))
                {
                    try { File.Delete(f); } catch { }
                }
            }
            catch { }
        }

        private static void PollSpoolAndWatchFolder()
        {
            string incoming = Path.Combine(SpoolDir, "incoming.pdf");
            while (Running)
            {
                try
                {
                    // 1. Check virtual printer spool file incoming.pdf
                    if (File.Exists(incoming) && IsPdfReady(incoming))
                    {
                        int n = Interlocked.Increment(ref JobCounter);
                        string destName = string.Format("PrintSheet-{0:yyyyMMdd-HHmmss}-{1:000}.pdf", DateTime.Now, n);
                        string dest = Path.Combine(QueueDir, destName);
                        File.Move(incoming, dest);
                        NotifyNewSheet(destName);
                    }

                    // 2. Check AutoCAD Watched Folder (for zero-admin / DWG To PDF.pc3 workflow)
                    foreach (string wf in Directory.GetFiles(WatchDir, "*.pdf"))
                    {
                        FileInfo fi = new FileInfo(wf);
                        string sig = fi.Name + "|" + fi.Length + "|" + fi.LastWriteTimeUtc.Ticks;
                        if (!SeenWatchFiles.Contains(sig) && IsPdfReady(wf))
                        {
                            SeenWatchFiles.Add(sig);
                            int n = Interlocked.Increment(ref JobCounter);
                            string destName = string.Format("{0}-{1:000}.pdf", Path.GetFileNameWithoutExtension(fi.Name), n);
                            string dest = Path.Combine(QueueDir, destName);
                            File.Copy(wf, dest, true);
                            NotifyNewSheet(fi.Name);
                        }
                    }
                }
                catch { }
                Thread.Sleep(600);
            }
        }

        private static bool IsPdfReady(string path)
        {
            try
            {
                FileInfo fi = new FileInfo(path);
                if (!fi.Exists || fi.Length < 100) return false;
                long size1 = fi.Length;
                Thread.Sleep(250);
                fi.Refresh();
                if (!fi.Exists || fi.Length != size1) return false;

                using (FileStream fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.None))
                {
                    byte[] head = new byte[5];
                    int read = fs.Read(head, 0, 5);
                    if (read < 5 || Encoding.ASCII.GetString(head) != "%PDF-") return false;
                }
                return true;
            }
            catch
            {
                return false;
            }
        }

        private static void NotifyNewSheet(string name)
        {
            try
            {
                if (TrayIcon != null)
                {
                    TrayIcon.ShowBalloonTip(
                        2500,
                        "FileCrate Print Collector",
                        "Captured sheet: " + name + " (ready to reorder & merge)",
                        ToolTipIcon.Info
                    );
                }
            }
            catch { }
        }

        private static void OpenCollectorWindow()
        {
            string url = "http://127.0.0.1:" + Port + "/autocad-print-collector.html?desktop=1";
            try
            {
                string edgeX86 = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe");
                string edge64 = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe");
                string edge = File.Exists(edgeX86) ? edgeX86 : (File.Exists(edge64) ? edge64 : null);

                if (edge != null)
                {
                    Process.Start(edge, "--app=\"" + url + "\" --window-size=1180,820");
                    return;
                }
            }
            catch { }

            try { Process.Start(url); } catch { }
        }
    }
}
