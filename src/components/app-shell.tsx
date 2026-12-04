import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { actions, useStore, type Role } from "@/lib/store";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  exact?: boolean;
}

export function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
      <img src="/logo.png" alt="IskoEase logo" className="h-9 w-9 shrink-0 rounded-full object-contain" />
      {!collapsed && (
        <div className="leading-tight">
          <div className="text-base font-semibold tracking-tight text-foreground">ISKOEASE</div>
          <div className="text-xs text-muted-foreground">Scholarship Portal</div>
        </div>
      )}
    </div>
  );
}

export function AppShell({
  role,
  nav,
  userLabel,
  userSub,
}: {
  role: Exclude<Role, null>;
  nav: NavItem[];
  userLabel: string;
  userSub: string;
}) {
  const current = useStore((s) => s.role);
  const loaded = useStore((s) => s.loaded);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (loaded && current !== role) navigate({ to: "/", replace: true });
  }, [loaded, current, role, navigate]);

  const logout = async () => {
    await actions.logout();
    navigate({ to: "/", replace: true });
  };

  const renderNavItems = (isCollapsed: boolean) => (
    <nav className="flex-1 space-y-1 px-2.5 py-4">
      {nav.map((n) => (
        <Link
          key={n.to}
          to={n.to}
          onClick={() => setOpen(false)}
          activeOptions={{ exact: !!n.exact }}
          title={isCollapsed ? n.label : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
            isCollapsed && "justify-center px-2",
          )}
          activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary" }}
        >
          <n.icon className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span className="truncate whitespace-nowrap">{n.label}</span>}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Full-width Top Header above Sidebar and Content */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-xs sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setOpen(true)}
            className="rounded-md p-1.5 text-foreground lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Brand />
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeToggle />
          {role === "student" ? (
            <Link
              to="/student/profile"
              className="flex items-center gap-2.5 rounded-full border border-border bg-background px-2.5 py-1 text-left transition-colors hover:bg-accent sm:px-3 sm:py-1.5"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {(userLabel[0] ?? "S").toUpperCase()}
              </div>
              <div className="hidden leading-tight sm:block">
                <div className="text-xs font-medium text-foreground">{userLabel || "Student"}</div>
                <div className="text-[11px] text-muted-foreground">{userSub}</div>
              </div>
            </Link>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          )}
        </div>
      </header>

      {/* Desktop Hover-Expandable Sidebar (Supabase-style) */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "fixed top-16 bottom-0 left-0 z-30 hidden flex-col overflow-hidden border-r border-sidebar-border bg-sidebar transition-[width,box-shadow] duration-200 lg:flex",
          hovered ? "w-60 shadow-lg" : "w-[68px]",
        )}
      >
        {renderNavItems(!hovered)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {open && <div className="fixed inset-0 z-40 bg-foreground/30 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-sidebar-border bg-sidebar transition-transform lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-3.5">
          <Brand />
          <button
            className="rounded-md p-1 text-muted-foreground"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {renderNavItems(false)}
      </aside>

      {/* Main Content */}
      <main className="lg:pl-[68px]">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8 xl:px-12 2xl:max-w-[1440px]">
          {loaded && current === role ? (
            <Outlet />
          ) : (
            <div className="py-20 text-center text-sm text-muted-foreground">Loading...</div>
          )}
        </div>
      </main>
    </div>
  );
}
