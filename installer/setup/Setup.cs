using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Markup;
using System.Windows.Media.Imaging;
using Microsoft.Win32;

[assembly: AssemblyTitle("Canvasfox Setup")]
[assembly: AssemblyProduct("Canvasfox")]
[assembly: AssemblyVersion("1.0.0.0")]

class Setup
{
    const string Archive = "https://codeload.github.com/senecovian/Canvasfox/zip/refs/heads/main";
    const string ReleaseKey = "mU73nSwgcCKUR12EwZsM26XB7vOZtjascXkH5uWEAHJDOjq3LGbu6Es9+2wF3famVbGhrKHBdQtSqWbscHErq+Uzb9Pq5spY7a26eG8sIRd+UBmOZpwuY2T+UkpZamzeZsJo2SvuErNEFmh2Aeq+DvFRtCgoeM0lRzjmq24riFRo1l29t7n/L17GhyiD0z7zqh7xKTT+/zmtor4DClR7hPUphyzGEo8+hr83mtg6G+G/J7ZpkcH+WM6gRDZaJ9fCPh/QFkQU8Fu3Xq64dMAOuFIQ/+qbrsmpcGHbxQdmy47wNAs8QeQMlUN1bLW2dLWeM8rNhtBuuE2Rvs8KIrkU8Sigge/uBRAcEPsctMCNLVi50tMyw+vjdRM8R6v13jwuQla9ACOXU+LajAgECgXj1Nrkld6Nf6cgpgvfo49X8DuUO3XwD6gKR4VeesYjuL+iWzowmxTumuMoErHd2IXuccCUjH2Qy727UZUcCZoYmZXPW8pMAF/Z0JdMDeEwru31";
    const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Canvasfox";
    static readonly string Dest = Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA"), "Canvasfox");
    static readonly string Kept = Path.Combine(Dest, "CanvasfoxSetup.exe");
    static readonly string Self = Assembly.GetExecutingAssembly().Location;

    readonly Window window;
    readonly TextBlock heading, message;
    readonly ProgressBar progress;
    readonly StackPanel buttons;
    string temp, source, newest, copy, firefox, error;
    string[] open;
    readonly List<string> added = new List<string>();
    Process running;
    bool busy;

    [STAThread]
    static void Main(string[] args)
    {
        var removing = args.Contains("/remove");
        if (removing && string.Equals(Self, Kept, StringComparison.OrdinalIgnoreCase))
        {
            var moved = Path.Combine(Path.GetTempPath(), "CanvasfoxSetup-remove.exe");
            File.Copy(Self, moved, true);
            Process.Start(new ProcessStartInfo(moved, "/remove") { UseShellExecute = false });
            return;
        }
        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
        var setup = new Setup();
        setup.window.Loaded += async (s, e) => await setup.Start(removing);
        new Application().Run(setup.window);
        setup.Clean();
    }

    static Stream Resource(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }

    Setup()
    {
        window = (Window)XamlReader.Load(Resource("window.xaml"));
        heading = (TextBlock)window.FindName("Heading");
        message = (TextBlock)window.FindName("Message");
        progress = (ProgressBar)window.FindName("Progress");
        buttons = (StackPanel)window.FindName("Buttons");
        var icon = BitmapDecoder.Create(Resource("icon.ico"), BitmapCreateOptions.None, BitmapCacheOption.OnLoad);
        ((Image)window.FindName("Logo")).Source = icon.Frames.OrderByDescending(f => f.PixelWidth).First();
        window.Icon = icon.Frames.OrderBy(f => Math.Abs(f.PixelWidth - 32)).First();
        window.Closing += (s, e) =>
        {
            if (busy && MessageBox.Show(window, "Setup is still working. Stop it?", "Canvasfox Setup", MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No) != MessageBoxResult.Yes) e.Cancel = true;
        };
    }

    void Clean()
    {
        try { if (running != null && !running.HasExited) { running.Kill(); running.WaitForExit(3000); } } catch (Exception) { }
        try { if (temp != null) Directory.Delete(temp, true); } catch (Exception) { }
    }

    void Show(string title, string text)
    {
        heading.Text = title;
        message.Text = text;
        progress.Visibility = busy ? Visibility.Visible : Visibility.Collapsed;
        buttons.Children.Clear();
    }

    void Add(string label, Action action, bool main = false)
    {
        var button = new Button { Content = label, Style = (Style)window.FindResource(main ? "Main" : "Other"), IsDefault = main };
        button.Click += (s, e) => action();
        buttons.Children.Add(button);
        if (main) button.Focus();
    }

    async Task Start(bool removing = false)
    {
        busy = true;
        Show("Canvasfox", "Getting the latest version\u2026");
        if (!Environment.Is64BitOperatingSystem) { Fail("Canvasfox needs 64-bit Windows.", null); return; }
        try { await Fetch(); }
        catch (Exception problem)
        {
            Fail("Could not download Canvasfox. Check your internet connection.\n" + problem.Message, async () => await Start(removing));
            return;
        }
        newest = copy = firefox = null;
        open = null;
        added.Clear();
        message.Text = "Looking for Canvasfox on this computer\u2026";
        if (!await Run("-Mode check")) { Fail(error, async () => await Start(removing)); return; }
        busy = false;
        if (removing) ConfirmRemove(); else Home();
    }

    async Task Fetch()
    {
        if (source != null) return;
        var local = Environment.GetEnvironmentVariable("CANVASFOX_SOURCE");
        if (!string.IsNullOrEmpty(local)) { source = local; return; }
        if (temp == null) temp = Path.Combine(Path.GetTempPath(), "canvasfox-setup-" + Guid.NewGuid().ToString("N"));
        if (Directory.Exists(temp)) Directory.Delete(temp, true);
        Directory.CreateDirectory(temp);
        var zip = Path.Combine(temp, "canvasfox.zip");
        using (var client = new WebClient()) await client.DownloadFileTaskAsync(Archive, zip);
        await Task.Run(() => ZipFile.ExtractToDirectory(zip, Path.Combine(temp, "out")));
        var root = Directory.GetDirectories(Path.Combine(temp, "out")).Single();
        await Task.Run(() => Verify(root));
        source = root;
    }

    static void Verify(string root)
    {
        if (ReleaseKey.Length == 0) return;
        var bad = new Exception("The download is not signed by the Canvasfox release key.");
        var manifest = Path.Combine(root, "release.txt");
        var signature = Path.Combine(root, "release.sig");
        if (!File.Exists(manifest) || !File.Exists(signature)) throw bad;
        var bytes = File.ReadAllBytes(manifest);
        using (var rsa = new RSACryptoServiceProvider())
        using (var sha = SHA256.Create())
        {
            rsa.FromXmlString("<RSAKeyValue><Modulus>" + ReleaseKey + "</Modulus><Exponent>AQAB</Exponent></RSAKeyValue>");
            if (!rsa.VerifyData(bytes, "SHA256", Convert.FromBase64String(File.ReadAllText(signature)))) throw bad;
            var listed = Encoding.UTF8.GetString(bytes).Split('\n').Where(l => l.Length > 66).ToDictionary(l => l.Substring(66), l => l.Substring(0, 64));
            foreach (var entry in listed)
            {
                var path = Path.Combine(root, entry.Key.Replace('/', '\\'));
                if (!File.Exists(path) || BitConverter.ToString(sha.ComputeHash(File.ReadAllBytes(path))).Replace("-", "").ToLowerInvariant() != entry.Value) throw bad;
            }
            foreach (var folder in new[] { "src", "loader" })
                foreach (var file in Directory.GetFiles(Path.Combine(root, folder), "*", SearchOption.AllDirectories))
                    if (!listed.ContainsKey(file.Substring(root.Length + 1).Replace('\\', '/'))) throw bad;
        }
    }

    async Task<bool> Run(string arguments)
    {
        error = null;
        var system = Environment.GetFolderPath(Environment.SpecialFolder.System);
        var script = Path.Combine(source, "installer", "windows.ps1");
        var info = new ProcessStartInfo(Path.Combine(system, @"WindowsPowerShell\v1.0\powershell.exe"), "-NoProfile -ExecutionPolicy Bypass -File \"" + script + "\" -Ui " + arguments)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8,
        };
        info.EnvironmentVariables["CANVASFOX_SOURCE"] = source;
        var problems = new StringBuilder();
        try
        {
            running = Process.Start(info);
            running.ErrorDataReceived += (s, e) => { if (e.Data != null) problems.AppendLine(e.Data); };
            running.BeginErrorReadLine();
            string line;
            while ((line = await running.StandardOutput.ReadLineAsync()) != null) await Hear(line.Trim());
            await Task.Run(() => running.WaitForExit());
            if (running.ExitCode == 0) return true;
        }
        catch (Exception problem) { problems.AppendLine(problem.Message); }
        if (error == null) error = problems.Length > 0 ? problems.ToString().Trim() : "Setup stopped unexpectedly.";
        return false;
    }

    async Task Hear(string line)
    {
        if (line == "") return;
        if (line[0] != '@') { message.Text = line; return; }
        var part = line.Substring(1).Split('|');
        switch (part[0])
        {
            case "newest": newest = part[1]; break;
            case "copy": copy = part[1]; break;
            case "added": added.Add(part[1]); break;
            case "firefox": firefox = part[1]; break;
            case "open": open = part.Skip(1).ToArray(); break;
            case "error": error = part[1]; break;
            case "ask": running.StandardInput.WriteLine(await Ask(part[1], part.Skip(2).ToArray())); break;
        }
    }

    Task<int> Ask(string question, string[] options)
    {
        var answer = new TaskCompletionSource<int>();
        var title = heading.Text;
        Show(title, question);
        progress.Visibility = Visibility.Collapsed;
        for (var i = 0; i < options.Length; i++)
        {
            var number = i + 1;
            Add(options[i], () => { Show(title, "Working\u2026"); answer.TrySetResult(number); }, i == 0);
        }
        return answer.Task;
    }

    void Fail(string text, Action again)
    {
        busy = false;
        Show("That did not work", text);
        if (again != null) Add("Try again", again, true);
        Add("Close", window.Close);
    }

    void Home()
    {
        var versions = added.Concat(new[] { copy }).Where(v => v != null).ToList();
        if (versions.Count == 0)
        {
            Show("Install Canvasfox", "Your tabs on an infinite canvas.\nIt comes with its own copy of Firefox, so the Firefox you use now stays as it is.");
            Add("Install", () => Do("Installing Canvasfox", "-Mode new"), true);
        }
        else if (versions.All(v => v == newest))
        {
            Show("Canvasfox is up to date", "You have version " + newest + ".");
            if (open != null) Add("Open Canvasfox", Open, true); else Add("Close", window.Close, true);
        }
        else
        {
            var old = versions.First(v => v != newest);
            Show("Update Canvasfox", "You have " + old + ". Version " + newest + " is ready.\nYour tabs, notes and bookmarks stay.");
            Add("Update", () => Do("Updating Canvasfox", "-Mode update"), true);
        }
        Add("More options", More);
    }

    void More()
    {
        Show("More options", "Pick one, or go back.");
        if (copy != null || added.Count > 0) Add("Reinstall Canvasfox", () => Do("Reinstalling Canvasfox", "-Mode update"));
        if (copy == null && added.Count > 0) Add("Install a separate copy", () => Do("Installing Canvasfox", "-Mode new"));
        if (firefox != null) Add("Add Canvasfox to my own Firefox", () => Confirm("Change your own Firefox?", "Canvasfox will show in every profile of " + firefox + ". You can remove it here later.", "Add it", "Adding Canvasfox", "-Mode existing"));
        if (copy != null || added.Count > 0) Add("Remove Canvasfox", ConfirmRemove);
        Add("Back", Home);
    }

    void Confirm(string title, string text, string label, string working, string arguments)
    {
        Show(title, text);
        Add(label, () => Do(working, arguments), true);
        Add("Cancel", Home);
    }

    void ConfirmRemove() { Confirm("Remove Canvasfox?", "You can choose to keep your bookmarks, history and passwords.", "Remove", "Removing Canvasfox", "-Mode remove"); }

    async void Do(string title, string arguments)
    {
        busy = true;
        open = null;
        Show(title, "This can take a few minutes\u2026");
        if (!await Run(arguments)) { Fail(error, () => Do(title, arguments)); return; }
        busy = false;
        if (arguments == "-Mode remove") { Show("Canvasfox is removed", "Thanks for trying it."); Add("Close", window.Close, true); return; }
        if (open == null) { Show("Canvasfox is ready", "Restart Firefox to see it."); Add("Close", window.Close, true); return; }
        Register();
        Show("Canvasfox is ready", "Find it on your desktop and in the Start menu.");
        Add("Open Canvasfox", Open, true);
        Add("Close", window.Close);
    }

    void Register()
    {
        try
        {
            if (!string.Equals(Self, Kept, StringComparison.OrdinalIgnoreCase)) File.Copy(Self, Kept, true);
            if (!string.IsNullOrEmpty(Environment.GetEnvironmentVariable("CANVASFOX_NO_SHORTCUTS"))) return;
            using (var key = Registry.CurrentUser.CreateSubKey(UninstallKey))
            {
                key.SetValue("DisplayName", "Canvasfox");
                key.SetValue("DisplayIcon", Path.Combine(Dest, "Canvasfox.ico"));
                key.SetValue("Publisher", "senecovian");
                key.SetValue("ModifyPath", "\"" + Kept + "\"");
                key.SetValue("UninstallString", "\"" + Kept + "\" /remove");
            }
        }
        catch (Exception problem) { Trace.WriteLine(problem); }
    }

    void Open()
    {
        Process.Start(new ProcessStartInfo(open[0], "-profile \"" + open[1] + "\"") { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(open[0]) });
        window.Close();
    }
}
