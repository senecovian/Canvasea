import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const net = join(process.env.WINDIR, "Microsoft.NET", "Framework64", "v4.0.30319");
const file = (...parts) => join(root, "installer", ...parts);
const refs = ["PresentationCore", "PresentationFramework", "WindowsBase"].map(n => join(net, "WPF", `${n}.dll`)).concat(["System.Xaml", "System.IO.Compression", "System.IO.Compression.FileSystem"].map(n => join(net, `${n}.dll`)));

execFileSync(
  join(net, "csc.exe"),
  [
    "/nologo",
    "/target:winexe",
    "/optimize+",
    "/platform:anycpu",
    `/out:${file("CanvasfoxSetup.exe")}`,
    `/win32icon:${file("canvasfox.ico")}`,
    `/win32manifest:${file("setup", "app.manifest")}`,
    `/resource:${file("canvasfox.ico")},icon.ico`,
    `/resource:${file("setup", "window.xaml")},window.xaml`,
    `/resource:${file("setup", "Setup.cs")},Setup.cs`,
    ...refs.map(r => `/reference:${r}`),
    file("setup", "Setup.cs"),
  ],
  { stdio: "inherit" }
);
