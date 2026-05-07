export const AnimatedBackground = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
    <div className="absolute inset-0 bg-grid bg-grid-fade" />
    <div className="orb animate-float-slow" style={{ top: "-10%", left: "-10%", width: 480, height: 480, background: "hsl(var(--foreground))" }} />
    <div className="orb animate-float-slower" style={{ bottom: "-15%", right: "-10%", width: 520, height: 520, background: "hsl(var(--muted-foreground))" }} />
    <div className="orb animate-float-slow" style={{ top: "40%", left: "55%", width: 320, height: 320, background: "hsl(var(--foreground))", opacity: 0.25 }} />
  </div>
);
