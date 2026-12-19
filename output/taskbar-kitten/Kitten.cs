using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

public static class AutoStart
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    const string ValueName = "MinionMischief";
    static string Command { get { return "\"" + Application.ExecutablePath + "\""; } }
    public static bool IsEnabled()
    {
        using (RegistryKey key = Registry.CurrentUser.OpenSubKey(RunKey))
            return key != null && string.Equals(key.GetValue(ValueName) as string, Command, StringComparison.OrdinalIgnoreCase);
    }
    public static void SetEnabled(bool enabled)
    {
        using (RegistryKey key = Registry.CurrentUser.CreateSubKey(RunKey))
        {
            if (enabled) key.SetValue(ValueName, Command, RegistryValueKind.String);
            else key.DeleteValue(ValueName, false);
        }
    }
}

public class Motion
{
    public double X;
    public int Direction = 1;
    public double Speed = 40;
    public void Step(double seconds, double left, double right)
    {
        right = Math.Max(left, right);
        X += Direction * Speed * seconds;
        if (X >= right) { X = right; Direction = -1; }
        if (X <= left) { X = left; Direction = 1; }
    }
}

public class NapCycle
{
    double until, next = 15;
    public void SleepNow(double now) { until = now + 8; next = until + 20; }
    public bool IsSleeping(double now)
    {
        if (now >= next) SleepNow(now);
        return now < until;
    }
}

public class CornerRest
{
    bool latched;
    double until;
    public bool IsSitting { get; private set; }
    public void Update(double time, double x, double left, double right, bool eligible)
    {
        if (IsSitting)
        {
            if (time >= until) IsSitting = false;
            return;
        }
        bool atEdge = x <= left + 0.1 || x >= right - 0.1;
        if (!atEdge) latched = false;
        if (eligible && atEdge && !latched)
        {
            IsSitting = true; latched = true; until = time + 8;
        }
    }
}

public class CapybaraWindow : Form
{
    readonly Motion motion = new Motion();
    readonly Stopwatch clock = Stopwatch.StartNew();
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    readonly NapCycle naps = new NapCycle();
    readonly CornerRest corner = new CornerRest();
    readonly ToolStripMenuItem pause = new ToolStripMenuItem("Pause / Resume");
    double last, sceneTime, activeTime;
    bool paused;
    int frameCount;
    readonly bool smoke;
    public CapybaraWindow(bool smokeTest)
    {
        smoke = smokeTest;
        Text = "Minion Mischief Duo";
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false; TopMost = true; DoubleBuffered = true;
        AutoScaleMode = AutoScaleMode.None;
        ClientSize = new Size(96, 36);
        BackColor = Color.Magenta; TransparencyKey = Color.Magenta;
        StartPosition = FormStartPosition.Manual;
        Rectangle area = Screen.PrimaryScreen.WorkingArea;
        motion.X = area.Left + area.Width * 0.65;
        if (smoke) motion.X = area.Right - Width;
        Location = new Point((int)motion.X, area.Bottom - Height);
        ContextMenuStrip menu = new ContextMenuStrip();
        pause.Click += delegate { paused = !paused; pause.Checked = paused; };
        menu.Items.Add(pause);
        ToolStripMenuItem slow = new ToolStripMenuItem("Slow stroll");
        slow.Click += delegate { motion.Speed = 24; }; menu.Items.Add(slow);
        ToolStripMenuItem normal = new ToolStripMenuItem("Normal run");
        normal.Click += delegate { motion.Speed = 40; }; menu.Items.Add(normal);
        ToolStripMenuItem fast = new ToolStripMenuItem("Zoomies!");
        fast.Click += delegate { motion.Speed = 70; }; menu.Items.Add(fast);
        menu.Items.Add("Sleep for 8 seconds", null, delegate { naps.SleepNow(clock.Elapsed.TotalSeconds); });
        menu.Items.Add(new ToolStripSeparator());
        ToolStripMenuItem settings = new ToolStripMenuItem("ตั้งค่า");
        ToolStripMenuItem autoStart = new ToolStripMenuItem("เปิดอัตโนมัติเมื่อเข้า Windows");
        autoStart.Checked = AutoStart.IsEnabled();
        autoStart.Click += delegate
        {
            try
            {
                AutoStart.SetEnabled(!AutoStart.IsEnabled());
                autoStart.Checked = AutoStart.IsEnabled();
            }
            catch (Exception error)
            {
                MessageBox.Show("บันทึกการตั้งค่าไม่สำเร็จ: " + error.Message, "Minion Mischief");
            }
        };
        settings.DropDownItems.Add(autoStart);
        menu.Opening += delegate { autoStart.Checked = AutoStart.IsEnabled(); };
        menu.Items.Add(settings);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Exit minions", null, delegate { Close(); });
        ContextMenuStrip = menu;
        MouseDoubleClick += delegate { naps.SleepNow(clock.Elapsed.TotalSeconds); };
        timer.Interval = 33;
        timer.Tick += TickFrame;
        Shown += delegate { timer.Start(); };
        FormClosed += delegate { timer.Stop(); timer.Dispose(); menu.Dispose(); };
    }
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams
    {
        get { CreateParams p = base.CreateParams; p.ExStyle |= 0x08000000 | 0x00000080; return p; }
    }
    void TickFrame(object sender, EventArgs e)
    {
        double now = clock.Elapsed.TotalSeconds;
        double elapsed = Math.Min(0.1, now - last); last = now;

        Rectangle area = Screen.PrimaryScreen.WorkingArea;
        bool stopped = paused || ContextMenuStrip.Visible;
        if (!stopped) activeTime += elapsed;
        bool wasSitting = corner.IsSitting;
        corner.Update(activeTime, motion.X, area.Left, area.Right - Width, !stopped);
        if (wasSitting && !corner.IsSitting) sceneTime = 0;
        bool resting = stopped || (!corner.IsSitting && naps.IsSleeping(now));
        if (!resting && !corner.IsSitting) sceneTime += elapsed;
        motion.Step(resting || corner.IsSitting || DuoBehavior.Stationary(sceneTime) ? 0 : elapsed, area.Left, area.Right - Width);
        corner.Update(activeTime, motion.X, area.Left, area.Right - Width, !resting);
        int desiredHeight = corner.IsSitting ? 48 : 36;
        if (Height != desiredHeight) ClientSize = new Size(96, desiredHeight);
        int displayBottom = Screen.PrimaryScreen.Bounds.Bottom;
        Location = new Point((int)motion.X, Math.Min(area.Bottom - 36, displayBottom - Height));
        Invalidate();
        frameCount++;
        if (smoke && now > 2)
        {
            File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "smoke-result.txt"),
                "PASS: window displayed; frames=" + frameCount + "; x=" + Left + "; y=" + Top + "; sitting=" + corner.IsSitting + "; height=" + Height + "; autoStart=" + AutoStart.IsEnabled());
            Close();
        }
    }
    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        bool resting = paused || naps.IsSleeping(clock.Elapsed.TotalSeconds) || ContextMenuStrip.Visible;
        e.Graphics.ScaleTransform(0.375f, 0.375f);
        if (corner.IsSitting) CapybaraArt.DrawSitting(e.Graphics, activeTime);
        else CapybaraArt.Draw(e.Graphics, resting ? activeTime : sceneTime, motion.Direction, resting);
    }
}

public static class Program
{
    [STAThread]
    public static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--enable-autostart") { AutoStart.SetEnabled(true); return; }
        if (args.Length > 0 && args[0] == "--disable-autostart") { AutoStart.SetEnabled(false); return; }
        bool created;
        using (Mutex single = new Mutex(true, "Local\\TinyTaskbarKitten.Preeya", out created))
        {
            if (!created) return;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new CapybaraWindow(args.Length > 0 && args[0] == "--smoke"));
        }
    }
}
