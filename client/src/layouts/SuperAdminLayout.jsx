import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { APP_NAME } from "../config";
import { Avatar } from "../components/ui";
import Icon from "../components/Icon";

const NAV = [
  { to: "/super-admin", label: "Dashboard", icon: "grid_view", end: true },
];

export default function SuperAdminLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="fixed top-0 left-0 right-0 h-20 bg-primary-container z-50 shadow-[0_1px_8px_rgba(0,0,0,0.12)]">
        <div className="h-full px-4 lg:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-secondary-container flex items-center justify-center">
              <Icon name="admin" className="text-on-secondary-container" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline-sm text-headline-sm text-on-primary font-bold tracking-tight leading-tight">{APP_NAME}</span>
              <span className="font-label-sm text-label-sm text-secondary-fixed font-semibold tracking-wider uppercase opacity-90">Platform Admin</span>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-5">
            <div className="flex items-center gap-3 bg-primary/40 px-3 py-2 rounded-xl border border-outline/20">
              <div className="hidden md:flex flex-col text-right">
                <span className="font-label-lg text-label-lg text-on-primary font-bold leading-tight">{user.name}</span>
                <div className="flex items-center justify-end gap-1.5 mt-0.5">
                  <span className="px-1.5 py-0.5 rounded font-label-sm text-label-sm font-bold bg-secondary-container text-on-secondary-container leading-none uppercase">Platform Owner</span>
                </div>
              </div>
              <Avatar name={user.name} size="w-8 h-8" avatarUrl={user.avatarUrl} />
              <button onClick={logout} aria-label="Sign out" className="text-on-primary-container hover:text-on-primary">
                <Icon name="logout" className="text-[20px]" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex fixed left-0 top-20 bottom-0 w-64 bg-primary-container z-40 flex-col py-6 overflow-y-auto border-t border-outline/10">
        <p className="px-6 mb-4 font-label-sm text-label-sm uppercase text-on-primary-container tracking-wider font-bold">Platform Management</p>
        <nav className="flex-1 px-3 space-y-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${
                  isActive
                    ? "bg-surface-container-lowest/10 text-secondary-fixed border-l-4 border-secondary-container font-bold"
                    : "text-on-primary-container hover:bg-surface-container-lowest/5 hover:text-on-primary"
                }`}
            >
              <Icon name={n.icon} className="text-[20px]" />
              <span className="font-label-lg text-label-lg">{n.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <main className="pt-20 pb-20 lg:pb-12 min-h-screen px-4 lg:px-8">
          <div className="pt-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
