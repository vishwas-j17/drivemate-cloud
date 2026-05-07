import { Link } from "react-router-dom";
import { Cloud, Upload, Share2, Folder, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { ThemeToggle } from "@/components/ThemeToggle";

const features = [
  { icon: Upload, title: "Drag & drop uploads", desc: "Drop any file straight into your drive." },
  { icon: Folder, title: "Nested folders", desc: "Organize work the way you think." },
  { icon: Share2, title: "Share via link", desc: "Send a secure link in one click." },
  { icon: Search, title: "Instant search", desc: "Find files and folders in milliseconds." },
  { icon: Trash2, title: "Trash & restore", desc: "Nothing is lost. Restore anytime." },
  { icon: Cloud, title: "Encrypted at rest", desc: "Your files, your eyes only." },
];

const Index = () => {
  const { user } = useAuth();
  return (
    <div className="relative min-h-screen">
      <AnimatedBackground />
      <header className="container flex items-center justify-between py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center shadow-elegant">
            <Cloud className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl">Cloudify</span>
        </Link>
        <div className="flex gap-2 items-center">
          <ThemeToggle />
          {user ? (
            <Button asChild><Link to="/drive">Open Drive</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button>
              <Button asChild><Link to="/auth">Get started</Link></Button>
            </>
          )}
        </div>
      </header>

      <main className="container py-20 md:py-32">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-medium mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" /> Cloud storage, reimagined
          </div>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-[1.05]">
            Your files,{" "}
            <span className="bg-gradient-primary bg-clip-text text-transparent">everywhere</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            Cloudify is a fast, secure, modern cloud drive. Upload, organize, preview, and share — without the bloat.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="shadow-elegant">
              <Link to={user ? "/drive" : "/auth"}>{user ? "Open your drive" : "Start for free"}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#features">Learn more</a>
            </Button>
          </div>
        </div>

        <section id="features" className="mt-32 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="p-6 rounded-2xl bg-card border shadow-card hover:shadow-elegant transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-accent-foreground" />
              </div>
              <h3 className="font-display font-semibold text-lg mb-1">{f.title}</h3>
              <p className="text-muted-foreground text-sm">{f.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="container py-10 text-center text-sm text-muted-foreground border-t">
        Built with Lovable Cloud · © {new Date().getFullYear()} Cloudify
      </footer>
    </div>
  );
};

export default Index;
