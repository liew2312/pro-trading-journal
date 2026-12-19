using System;
using System.Drawing;
using System.IO;

class KittenTests
{
    static void Check(bool condition, string message) { if (!condition) throw new Exception(message); }
    static void Main()
    {
        CornerRest corner = new CornerRest();
        corner.Update(0, 150, 100, 200, true);
        Check(!corner.IsSitting, "Does not sit in the middle");
        corner.Update(1, 200, 100, 200, true);
        Check(corner.IsSitting, "Sits on reaching a corner");
        corner.Update(8.99, 200, 100, 200, true);
        Check(corner.IsSitting, "Rests for the full eight seconds");
        corner.Update(9, 200, 100, 200, true);
        Check(!corner.IsSitting, "Stands up after eight seconds without retriggering");
        corner.Update(10, 150, 100, 200, true);
        corner.Update(11, 100, 100, 200, true);
        Check(corner.IsSitting, "Can rest again at the opposite corner");
        Check(!DuoBehavior.Swapped(0) && DuoBehavior.Swapped(8), "They swap chasing roles");
        Check(DuoBehavior.Chase(4) > DuoBehavior.Chase(0), "Chaser catches up");
        Check(DuoBehavior.Tagged(4) && !DuoBehavior.Tagged(6), "Tag and jump have a limited duration");
        Check(DuoBehavior.FallAngle(4.7) == 0, "Stays upright before tripping");
        Check(DuoBehavior.FallAngle(5) > 0 && DuoBehavior.FallAngle(5) < 90, "Falls progressively");
        Check(DuoBehavior.FallAngle(5.8) == 90, "Lies on the ground");
        Check(DuoBehavior.Laughing(5.8) && !DuoBehavior.Laughing(7.1), "Partner laughs then stops");
        Check(DuoBehavior.FallAngle(6.8) > 0 && DuoBehavior.FallAngle(6.8) < 90, "Gets up progressively");
        Check(DuoBehavior.FallAngle(7.1) == 0 && !DuoBehavior.Stationary(7.1), "Resumes running");
        Check(DuoBehavior.Stationary(5.8), "Both stop moving across the screen during the gag");
        NapCycle nap = new NapCycle();
        Check(!nap.IsSleeping(0), "Starts awake");
        Check(nap.IsSleeping(15), "Takes an automatic nap");
        Check(!nap.IsSleeping(24), "Wakes up after nap");
        nap.SleepNow(25);
        Check(nap.IsSleeping(26), "Manual nap starts immediately");
        Check(!nap.IsSleeping(34), "Manual nap finishes");
        Motion m = new Motion();
        m.X = 195; m.Direction = 1;
        m.Step(1, 100, 200);
        Check(m.X == 200 && m.Direction == -1, "Must turn at the right edge");
        m.X = 102; m.Direction = -1;
        m.Step(1, 100, 200);
        Check(m.X == 100 && m.Direction == 1, "Must turn at the left edge");
        m.X = 150; m.Step(0.1, 100, 200);
        Check(m.X > 150 && m.X < 200, "Must move with elapsed time");
        m.X = 500; m.Step(0, 100, 120);
        Check(m.X >= 100 && m.X <= 120, "Must recover when screen size changes");
        using (Bitmap b = new Bitmap(1024, 96))
        using (Graphics g = Graphics.FromImage(b))
        {
            g.Clear(Color.FromArgb(32, 42, 49));
            CapybaraArt.Draw(g, 4, 1, false);
            g.TranslateTransform(256, 0);
            CapybaraArt.Draw(g, 5, 1, false);
            g.TranslateTransform(256, 0);
            CapybaraArt.Draw(g, 5.8, 1, false);
            g.TranslateTransform(256, 0);
            CapybaraArt.Draw(g, 6.8, 1, false);
            b.Save(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "preview-minions-prank.png"));
        }
        using (Bitmap b = new Bitmap(512, 128))
        using (Graphics g = Graphics.FromImage(b))
        {
            g.Clear(Color.FromArgb(32, 42, 49));
            using (Brush bar = new SolidBrush(Color.FromArgb(75, 87, 98))) g.FillRectangle(bar, 0, 96, 512, 32);
            CapybaraArt.DrawSitting(g, 1);
            g.TranslateTransform(256, 0);
            CapybaraArt.DrawSitting(g, 1.5);
            b.Save(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "preview-minions-sitting.png"));
        }
        Console.WriteLine("PASS: 24 behavior checks; prank and sitting previews rendered.");
        using (Bitmap b = new Bitmap(512, 96))
        using (Graphics g = Graphics.FromImage(b))
        {
            g.Clear(Color.FromArgb(32, 42, 49));
            CapybaraArt.Draw(g, 0.3, 1, true);
            g.TranslateTransform(256, 0);
            CapybaraArt.Draw(g, 1.5, -1, true);
            b.Save(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "preview-minions-seated-sleep.png"));
        }
    }
}
