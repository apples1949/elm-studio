using System;
using System.Windows.Forms;

namespace ElmStudio;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        Application.ThreadException += (_, e) =>
            MessageBox.Show(e.Exception.ToString(), "ELM Studio — unexpected error",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
        AppDomain.CurrentDomain.UnhandledException += (_, e) =>
            MessageBox.Show(e.ExceptionObject?.ToString() ?? "unknown error", "ELM Studio — fatal error",
                MessageBoxButtons.OK, MessageBoxIcon.Error);

        // Optional deep link into a tab, e.g. ElmStudio.exe --tab waves
        string? initialTab = null;
        for (int i = 0; i < args.Length - 1; i++)
        {
            if (args[i] is "--tab" or "-t") initialTab = args[i + 1];
        }

        Application.Run(new MainForm(initialTab));
    }
}
