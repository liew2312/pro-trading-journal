using System;
using System.Drawing;
using System.Drawing.Drawing2D;

public static class CapybaraArt
{
    static readonly Color Outline = Color.FromArgb(88, 52, 37);
    static readonly Color Fur = Color.FromArgb(241, 174, 106);
    static readonly Color Shade = Color.FromArgb(197, 128, 77);
    static readonly Color Cream = Color.FromArgb(246, 220, 174);
    static void Oval(Graphics g, Color c, int x, int y, int w, int h)
    { using (Brush b = new SolidBrush(c)) g.FillEllipse(b, x, y, w, h); }
    static void Box(Graphics g, Color c, int x, int y, int w, int h)
    { using (Brush b = new SolidBrush(c)) g.FillRectangle(b, x, y, w, h); }
    static void Poly(Graphics g, Color c, params Point[] points)
    { using (Brush b = new SolidBrush(c)) g.FillPolygon(b, points); }
    static void Headset(Graphics g, int x, int y, int w, int h)
    {
        using (Pen edge = new Pen(Outline, 3)) g.DrawArc(edge, x, y, w, h, 180, 180);
        using (Pen band = new Pen(Cream, 1)) g.DrawArc(band, x, y, w, h, 180, 180);
        Oval(g, Outline, x - 2, y + h / 2 - 1, 6, 9);
        Oval(g, Cream, x - 1, y + h / 2, 4, 7);
        Oval(g, Outline, x + w - 3, y + h / 2 - 1, 6, 9);
        Oval(g, Cream, x + w - 2, y + h / 2, 4, 7);
        Box(g, Shade, x + w, y + h / 2 + 2, 1, 4);
    }
    public static void Draw(Graphics target, double phase, int direction, bool resting)
    {
        using (Bitmap sprite = new Bitmap(32, 40))
        using (Graphics g = Graphics.FromImage(sprite))
        {
            g.Clear(Color.Transparent);
            g.SmoothingMode = SmoothingMode.None;
            if (resting)
            {
                int breath = Math.Sin(phase * 2) > 0.5 ? 1 : 0;
                Oval(g, Outline, 2, 25 - breath, 27, 14 + breath);
                Oval(g, Fur, 3, 26 - breath, 25, 12 + breath);
                Poly(g, Color.FromArgb(87, 106, 52), new Point(16, 28), new Point(23, 30), new Point(18, 35), new Point(12, 31));
                Oval(g, Outline, 17, 24, 13, 13);
                Oval(g, Fur, 18, 25, 11, 11);
                Oval(g, Shade, 23, 29, 5, 5);
                Box(g, Outline, 21, 28, 3, 1);
                Box(g, Outline, 26, 30, 2, 1);
                Box(g, Color.FromArgb(238, 138, 109), 20, 31, 2, 2);
                Headset(g, 18, 20, 11, 10);
                Box(g, Cream, 26, 12, 4, 1); Box(g, Cream, 28, 13, 1, 1);
                Box(g, Cream, 27, 14, 1, 1); Box(g, Cream, 26, 15, 4, 1);
                Box(g, Shade, 13, 35, 5, 2);
            }
            else
            {
                int stride = Math.Sin(phase * 12) >= 0 ? 1 : -1;
                int bob = Math.Sin(phase * 24) > 0 ? 1 : 0;
                g.TranslateTransform(0, -bob);
                Oval(g, Outline, 6, 16, 22, 22);
                Oval(g, Fur, 7, 17, 20, 20);
                Box(g, Outline, 9 - stride, 34, 5, 5);
                Box(g, Fur, 10 - stride, 34, 3, 4);
                Box(g, Outline, 21 + stride, 34, 5, 5);
                Box(g, Fur, 22 + stride, 34, 3, 4);
                Oval(g, Shade, 6, 23 + stride, 5, 8);
                Oval(g, Fur, 7, 23 + stride, 3, 7);
                Poly(g, Outline, new Point(7, 20), new Point(27, 20), new Point(20, 29), new Point(10, 24));
                Poly(g, Color.FromArgb(87, 106, 52), new Point(9, 21), new Point(25, 21), new Point(20, 27), new Point(11, 23));
                Oval(g, Outline, 7, 5, 22, 19);
                Oval(g, Fur, 8, 6, 20, 17);
                Oval(g, Outline, 10, 4, 5, 6);
                Oval(g, Shade, 11, 5, 3, 4);
                Oval(g, Outline, 23, 5, 4, 5);
                Oval(g, Shade, 24, 6, 2, 3);
                Oval(g, Fur, 11, 8, 15, 10);
                Oval(g, Shade, 18, 13, 7, 8);
                Box(g, Outline, 13, 13, 2, 1); Box(g, Outline, 25, 13, 2, 1);
                Box(g, Outline, 21, 15, 2, 1); Box(g, Outline, 21, 16, 1, 3);
                Box(g, Outline, 19, 18, 5, 1);
                Box(g, Color.FromArgb(238, 138, 109), 11, 16, 3, 2);
                Box(g, Color.FromArgb(238, 138, 109), 26, 16, 2, 2);
                Headset(g, 6, 2, 23, 19);
            }
            if (direction < 0) sprite.RotateFlip(RotateFlipType.RotateNoneFlipX);
            GraphicsState saved = target.Save();
            target.InterpolationMode = InterpolationMode.NearestNeighbor;
            target.PixelOffsetMode = PixelOffsetMode.Half;
            target.DrawImage(sprite, new Rectangle(18, 0, 60, 75), 0, 0, 32, 40, GraphicsUnit.Pixel);
            target.Restore(saved);
        }
    }
}
