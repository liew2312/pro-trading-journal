using System;
using System.Drawing;
using System.Drawing.Drawing2D;

public static class CapybaraArt
{
    static void Oval(Graphics g, Brush fill, Pen line, float x, float y, float w, float h)
    { g.FillEllipse(fill, x, y, w, h); if (line != null) g.DrawEllipse(line, x, y, w, h); }
    public static void Draw(Graphics g, double phase, int direction, bool resting)
    {
        GraphicsState saved = g.Save();
        g.SmoothingMode = SmoothingMode.AntiAlias;
        if (direction < 0) { g.TranslateTransform(96, 0); g.ScaleTransform(-1, 1); }
        float breathe = (float)Math.Sin(phase * 2.5) * 0.7f;
        float step = resting ? 0 : (float)Math.Sin(phase * 13) * 3;
        using (Brush fur = new SolidBrush(Color.FromArgb(229, 195, 150)))
        using (Brush cream = new SolidBrush(Color.FromArgb(251, 233, 200)))
        using (Brush caramel = new SolidBrush(Color.FromArgb(194, 148, 107)))
        using (Brush blush = new SolidBrush(Color.FromArgb(238, 166, 154)))
        using (Brush ink = new SolidBrush(Color.FromArgb(98, 76, 59)))
        using (Brush green = new SolidBrush(Color.FromArgb(133, 167, 102)))
        using (Pen outline = new Pen(Color.FromArgb(139, 109, 80), 1.8f))
        using (Pen face = new Pen(Color.FromArgb(98, 76, 59), 1.7f))
        {
            face.StartCap = face.EndCap = LineCap.Round;
            if (resting)
            {
                // A soft curled bean, tucked paws and a low resting face.
                Oval(g, fur, outline, 13, 35 + breathe, 68, 36 - breathe);
                Oval(g, caramel, null, 18, 57, 13, 9);
                Oval(g, fur, outline, 48, 45 + breathe, 35, 25);
                Oval(g, fur, outline, 51, 41 + breathe, 11, 11);
                Oval(g, cream, null, 63, 57 + breathe, 18, 11);
                g.DrawArc(face, 58, 53 + breathe, 8, 6, 0, 165);
                Oval(g, ink, null, 77, 57 + breathe, 4, 3);
                Oval(g, blush, null, 55, 61 + breathe, 7, 4);
                g.DrawArc(outline, 28, 49, 22, 15, 250, 230);
                Oval(g, fur, outline, 62, 66, 14, 5);
            }
            else
            {
                g.TranslateTransform(0, -(float)Math.Abs(Math.Sin(phase * 13)) * 1.3f);
                Oval(g, caramel, null, 27 - step, 59, 12, 11);
                Oval(g, caramel, null, 59 + step, 59, 12, 11);
                Oval(g, fur, outline, 14, 29, 62, 37);
                Oval(g, cream, null, 28, 45, 36, 17);
                Oval(g, fur, outline, 21 + step, 58, 14, 13);
                Oval(g, fur, outline, 55 - step, 58, 14, 13);
                Oval(g, fur, outline, 39, 20, 43, 37);
                Oval(g, fur, outline, 43, 15, 12, 13);
                Oval(g, caramel, null, 47, 19, 5, 6);
                // Broad horizontal snout and tiny bead eyes; no cat features.
                Oval(g, cream, null, 60, 37, 23, 16);
                Oval(g, ink, null, 61, 32, 4, 5);
                Oval(g, ink, null, 78, 39, 5, 3);
                g.DrawArc(face, 72, 43, 8, 5, 15, 130);
                Oval(g, blush, null, 54, 42, 9, 5);
            }
            // Two little leaves make this character recognizable at tiny sizes.
            float leafX = resting ? 41 : 56;
            float leafY = resting ? 33 + breathe : 17;
            using (GraphicsPath leaf = new GraphicsPath())
            {
                leaf.AddBezier(leafX, leafY, leafX - 14, leafY - 1, leafX - 12, leafY - 11, leafX, leafY);
                leaf.AddBezier(leafX, leafY, leafX + 1, leafY - 12, leafX + 14, leafY - 9, leafX, leafY);
                g.FillPath(green, leaf);
            }
        }
        g.Restore(saved);
        if (resting)
        {
            using (Font font = new Font("Segoe UI", 10, FontStyle.Bold))
            using (Brush z = new SolidBrush(Color.FromArgb(166, 185, 155)))
                g.DrawString("z", font, z, 72, 20 + breathe);
        }
    }
}
