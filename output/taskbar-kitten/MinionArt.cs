using System;
using System.Drawing;
using System.Drawing.Drawing2D;

public static class DuoBehavior
{
    public static bool Swapped(double time) { return ((int)(time / 8) % 2) != 0; }
    public static double Chase(double time) { return Math.Max(0, Math.Sin((time % 8) / 8 * Math.PI)); }
    public static bool Tagged(double time) { return time % 8 > 3.2 && time % 8 < 4.8; }
    public static bool Stationary(double time) { double t = time % 8; return t >= 4.8 && t < 7; }
    public static bool Laughing(double time) { double t = time % 8; return t >= 5.2 && t < 6.6; }
    public static double FallAngle(double time)
    {
        double t = time % 8;
        if (t < 4.8 || t >= 7) return 0;
        if (t < 5.2) return (t - 4.8) / 0.4 * 90;
        if (t < 6.6) return 90;
        return (7 - t) / 0.4 * 90;
    }
}

public static class CapybaraArt
{
    static readonly Color Ink = Color.FromArgb(66, 56, 43);
    static readonly Color Yellow = Color.FromArgb(255, 218, 59);
    static readonly Color Blue = Color.FromArgb(63, 126, 185);
    static void Box(Graphics g, Color c, int x, int y, int w, int h)
    { using (Brush b = new SolidBrush(c)) g.FillRectangle(b, x, y, w, h); }
    static void Oval(Graphics g, Color c, int x, int y, int w, int h)
    { using (Brush b = new SolidBrush(c)) g.FillEllipse(b, x, y, w, h); }
    static Bitmap Sprite(double phase, bool oneEye, bool reaching, bool sleeping, bool laughing = false)
    {
        Bitmap b = new Bitmap(32, 44);
        using (Graphics g = Graphics.FromImage(b))
        {
            g.Clear(Color.Transparent);
            int stride = Math.Sin(phase * 17) > 0 ? 1 : -1;
            if (sleeping || laughing) stride = 0;
            // A yellow capsule, denim overalls, silver goggles and black gloves.
            Oval(g, Ink, 7, 5, 20, 31);
            Oval(g, Yellow, 8, 6, 18, 28);
            Box(g, Yellow, 8, 15, 18, 12);
            Box(g, Color.FromArgb(232, 185, 35), 8, 18, 2, 9);
            Box(g, Ink, 7, 14, 20, 3);
            if (oneEye)
            {
                Oval(g, Ink, 12, 10, 13, 13);
                Oval(g, Color.FromArgb(176, 187, 191), 13, 11, 11, 11);
                Oval(g, Color.White, 15, 13, 7, 7);
                if (sleeping || laughing) Box(g, Ink, 16, 16, 5, 1);
                else { Oval(g, Color.FromArgb(141, 92, 49), 18, 14, 3, 5); Box(g, Ink, 19, 15, 2, 3); }
            }
            else
            {
                for (int x = 8; x <= 18; x += 10)
                {
                    Oval(g, Ink, x, 10, 11, 12);
                    Oval(g, Color.FromArgb(176, 187, 191), x + 1, 11, 9, 10);
                    Oval(g, Color.White, x + 2, 13, 7, 6);
                    if (sleeping || laughing) Box(g, Ink, x + 3, 16, 5, 1);
                    else { Oval(g, Color.FromArgb(141, 92, 49), x + 5, 14, 3, 4); Box(g, Ink, x + 6, 15, 1, 2); }
                }
            }
            Box(g, Ink, 17, 24, 5, 1); Box(g, Ink, 16, 23, 1, 1); Box(g, Ink, 22, 23, 1, 1);
            if (laughing)
            {
                Oval(g, Ink, 15, 22, 9, 5);
                Box(g, Color.White, 17, 22, 5, 1);
            }
            Box(g, Blue, 8, 29, 18, 7); Box(g, Blue, 12, 26, 10, 7);
            Box(g, Blue, 8, 26, 3, 4); Box(g, Blue, 24, 26, 2, 4);
            Box(g, Ink, 13, 28, 1, 1); Box(g, Ink, 21, 28, 1, 1);
            Box(g, Color.FromArgb(41, 94, 154), 15, 30, 5, 3);
            Box(g, Blue, 10 - stride, 35, 5, 3); Box(g, Blue, 21 + stride, 35, 5, 3);
            Box(g, Ink, 8 - stride, 38, 7, 3); Box(g, Ink, 21 + stride, 38, 8, 3);
            Box(g, Yellow, 5, 23 + stride, 3, 9); Box(g, Ink, 4, 30 + stride, 4, 4);
            if (reaching) { Box(g, Yellow, 25, 24, 6, 3); Box(g, Ink, 29, 23, 3, 5); }
            else { Box(g, Yellow, 26, 24 - stride, 3, 7); Box(g, Ink, 26, 30 - stride, 4, 4); }
            Box(g, Ink, 15, 3, 1, 3); Box(g, Ink, 19, 2, 1, 4); Box(g, Ink, 23, 4, 1, 3);
            if (laughing)
            {
                Box(g, Yellow, 3, 21, 5, 3); Box(g, Ink, 2, 19, 4, 4);
                Box(g, Yellow, 26, 21, 4, 3); Box(g, Ink, 28, 18, 4, 5);
            }
        }
        return b;
    }
    public static void DrawSitting(Graphics g, double phase)
    {
        GraphicsState saved = g.Save();
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        for (int actor = 0; actor < 2; actor++)
        {
            int x = 30 + actor * 122;
            using (Bitmap sprite = Sprite(0, actor == 1, false, false))
                g.DrawImage(sprite, new Rectangle(x, 26, 64, 70), 0, 0, 32, 35, GraphicsUnit.Pixel);
            int sway = (int)(Math.Sin(phase * 4 + actor * 1.2) * 4);
            // Thighs sit on the edge; calves and boots hang below it.
            Box(g, Blue, x + 19, 91, 12, 9);
            Box(g, Blue, x + 41, 91, 12, 9);
            Box(g, Blue, x + 20 + sway, 98, 9, 13);
            Box(g, Blue, x + 42 - sway, 98, 9, 13);
            Box(g, Ink, x + 17 + sway, 110, 14, 7);
            Box(g, Ink, x + 41 - sway, 110, 14, 7);
            Box(g, Color.FromArgb(94, 98, 100), x + 18 + sway, 111, 8, 2);
            Box(g, Color.FromArgb(94, 98, 100), x + 42 - sway, 111, 8, 2);
        }
        g.Restore(saved);
    }
    public static void DrawSleeping(Graphics g, double phase)
    {
        GraphicsState saved = g.Save();
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        for (int actor = 0; actor < 2; actor++)
        {
            int x = 24 + actor * 122;
            int breathe = (int)(Math.Sin(phase * 2 + actor) * 1.2);
            using (Bitmap sprite = Sprite(0, actor == 1, false, true))
            {
                GraphicsState body = g.Save();
                g.TranslateTransform(x + 32, 79);
                g.RotateTransform((float)Math.Sin(phase * 1.8 + actor) * 2);
                g.DrawImage(sprite, new Rectangle(-32, -70 + breathe, 64, 70), 0, 0, 32, 35, GraphicsUnit.Pixel);
                g.Restore(body);
            }
            // Bent knees and forward-facing boots form a seated silhouette.
            Oval(g, Blue, x + 15, 72, 17, 15);
            Oval(g, Blue, x + 38, 72, 17, 15);
            Oval(g, Ink, x + 12, 82, 22, 10);
            Oval(g, Ink, x + 38, 82, 22, 10);
            Box(g, Color.FromArgb(94, 98, 100), x + 15, 84, 12, 2);
            Box(g, Color.FromArgb(94, 98, 100), x + 41, 84, 12, 2);
            using (Font zFont = new Font("Consolas", 10, FontStyle.Bold))
            using (Brush zBrush = new SolidBrush(Color.FromArgb(255, 236, 130)))
            {
                float rise = (float)((phase + actor * 0.7) % 2.5) * 4;
                g.DrawString("z", zFont, zBrush, x + 63, 18 - rise);
                g.DrawString("Z", zFont, zBrush, x + 73, 8 - rise * 0.5f);
            }
        }
        g.Restore(saved);
    }
    public static void Draw(Graphics g, double phase, int direction, bool resting)
    {
        if (resting) { DrawSleeping(g, phase); return; }
        GraphicsState saved = g.Save();
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        if (direction < 0) { g.TranslateTransform(256, 0); g.ScaleTransform(-1, 1); }
        double chase = resting ? 0 : DuoBehavior.Chase(phase);
        bool tagged = !resting && DuoBehavior.Tagged(phase);
        float jump = tagged ? (float)Math.Sin((phase % 8 - 3.2) / 1.6 * Math.PI) * 12 : 0;
        int rearX = 10 + (int)(chase * 52);
        int frontX = 142;
        int bob = resting ? 0 : (int)(Math.Abs(Math.Sin(phase * 17)) * 3);
        bool swapped = DuoBehavior.Swapped(phase);
        bool laughing = !resting && DuoBehavior.Laughing(phase);
        double fall = resting ? 0 : DuoBehavior.FallAngle(phase);
        if (!resting && DuoBehavior.Stationary(phase)) { rearX = 60; bob = 0; }
        using (Bitmap rear = Sprite(phase, swapped, chase > 0.8 && !resting && fall == 0, resting, laughing))
        using (Bitmap front = Sprite(phase + 0.15, !swapped, false, resting))
        {
            {
                GraphicsState actor = g.Save();
                g.TranslateTransform(rearX + 32, 95);
                if (laughing) g.RotateTransform((float)Math.Sin(phase * 24) * 7);
                g.DrawImage(rear, new Rectangle(-32, -88 - bob, 64, 88));
                g.Restore(actor);
                actor = g.Save();
                g.TranslateTransform(frontX + 32 - (float)(fall / 90 * 25), 95 - (float)(fall / 90 * 30));
                g.RotateTransform((float)fall);
                g.DrawImage(front, new Rectangle(-32, -88 - bob - (int)jump, 64, 88));
                g.Restore(actor);
            }
        }
        if (tagged)
        {
            using (Brush spark = new SolidBrush(Color.FromArgb(255, 236, 130)))
            { g.FillRectangle(spark, 133, 30, 5, 3); g.FillRectangle(spark, 137, 19, 3, 6); }
        }
        if (laughing)
        {
            using (Font font = new Font("Consolas", 9, FontStyle.Bold))
            using (Brush ha = new SolidBrush(Color.FromArgb(255, 236, 130)))
                g.DrawString("HA!", font, ha, 19, 2 + (float)Math.Sin(phase * 24) * 2);
        }
        g.Restore(saved);
    }
}
