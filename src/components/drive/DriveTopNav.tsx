import { NavLink } from "@/components/NavLink";
import { Cloud, HardDrive, Share2, Trash2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { formatBytes } from "@/lib/format";
import { ThemeToggle } from "@/components/ThemeToggle";

// Storage limit from environment variable (in MB)
const STORAGE_LIMIT_MB = parseInt(import.meta.env.VITE_STORAGE_LIMIT_MB || "50", 10);
const STORAGE_LIMIT = STORAGE_LIMIT_MB * 1024 * 1024; // Convert MB to bytes

const items = [
  { to: "/drive", label: "My Drive", icon: HardDrive, end: true },
  { to: "/drive/shared", label: "Shared", icon: Share2 },
  { to: "/drive/trash", label: "Trash", icon: Trash2 },
];

interface Props {
  storageUsed: number;
}

export const DriveTopNav = ({ storageUsed }: Props) => {
  const { user, signOut } = useAuth();
  const pct = Math.min(100, (storageUsed / STORAGE_LIMIT) * 100);

  return (
    <header className="border-b bg-background sticky top-0 z-30">
      <div className="px-4 md:px-6 h-16 flex items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
            <Cloud className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-lg">Cloudify</span>
        </div>

        <nav className="flex items-center gap-1 ml-2 overflow-x-auto">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors whitespace-nowrap"
              activeClassName="bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
            >
              <it.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{it.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 ml-auto min-w-[200px]">
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Storage</span>
              <span>{formatBytes(storageUsed)} / {STORAGE_LIMIT_MB} MB</span>
            </div>
            <Progress value={pct} className="h-1.5" />
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto md:ml-0">
          <span className="hidden lg:inline text-sm text-muted-foreground truncate max-w-[160px]">{user?.email}</span>
          <ThemeToggle />
          <Button size="icon" variant="ghost" onClick={signOut} title="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};
