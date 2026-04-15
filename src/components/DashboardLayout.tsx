import { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NavLink } from '@/components/NavLink';
import { User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { UserAvatar } from '@/components/UserAvatar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AvailabilityBadge } from '@/components/DoctorAvailability';
import {
  LayoutDashboard,
  FileText,
  FilePlus,
  User as UserIcon,
  Users,
  LogOut,
  MapPin,
} from 'lucide-react';

interface DashboardLayoutProps {
  children: ReactNode;
  user: User;
}

const DashboardLayout = ({ children, user }: DashboardLayoutProps) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const isDoctor = user.role === 'doctor';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = isDoctor
    ? [
        { to: '/doctor', icon: LayoutDashboard, label: 'Dashboard', end: true },
        { to: '/doctor/prescribe', icon: FilePlus, label: 'Issue Prescription', end: false },
        { to: '/doctor/prescriptions', icon: FileText, label: 'Prescriptions', end: false },
        { to: '/doctor/patients', icon: Users, label: 'My Patients', end: false },
        { to: '/doctor/profile', icon: UserIcon, label: 'Profile', end: false },
      ]
    : [
        { to: '/patient', icon: LayoutDashboard, label: 'Dashboard', end: true },
        { to: '/patient/prescriptions', icon: FileText, label: 'My Prescriptions', end: false },
        { to: '/patient/pharmacies', icon: MapPin, label: 'Pharmacy Locator', end: false },
        { to: '/patient/profile', icon: UserIcon, label: 'Profile', end: false },
      ];

  return (
    <div className="min-h-screen bg-background flex">

      {/* ── SIDEBAR ──────────────────────────────────────── */}
      <aside className="w-60 flex-col shrink-0 hidden md:flex relative bg-card border-r border-border">
        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-0.5 pointer-events-none accent-top-line" />

        {/* Brand */}
        <div className="h-14 flex items-center justify-between px-5 border-b border-border">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
              style={{
                background: 'linear-gradient(135deg,#F59E0B,#F97316)',
                boxShadow: '0 0 14px rgba(249,115,22,.4)',
              }}
            >
              <svg viewBox="0 0 32 32" width="15" height="15" fill="none">
                <rect x="12" y="3" width="8" height="26" rx="2" fill="white"/>
                <rect x="3" y="12" width="26" height="8" rx="2" fill="white"/>
              </svg>
            </div>
            <span className="font-bold text-sm tracking-tight text-foreground" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              DPHe<span className="text-amber-500">PP</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>

        {/* Nav items */}
        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground transition-all duration-150 hover:bg-muted/50 hover:text-foreground"
              activeClassName="bg-primary/10 text-primary font-semibold"
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="p-3 space-y-2 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-2">
            <UserAvatar name={user.name} role={user.role} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">{user.name}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{user.role}</p>
            </div>
          </div>

          {isDoctor && (
            <div className="px-3 pb-1">
              <AvailabilityBadge doctorId={user.id} />
            </div>
          )}

          <ConfirmDialog
            trigger={
              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-150">
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            }
            title="Sign out?"
            description="Are you sure you want to sign out of your account?"
            confirmLabel="Sign out"
            onConfirm={handleLogout}
          />
        </div>
      </aside>

      {/* ── MAIN CONTENT ────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Context bar */}
        <div className="context-bar bg-card border-b border-border flex items-center justify-between relative accent-top-line">
          <span className="text-muted-foreground">
            {user.name}{user.licenseNumber ? ` · License #${user.licenseNumber}` : user.aadhaarNumber ? ` · Aadhaar ${user.aadhaarNumber}` : ''}
          </span>
          <span className="text-muted-foreground">
            {user.role === 'doctor' ? user.hospitalName : 'Patient Portal'}
          </span>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden border-b border-border bg-card px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-muted-foreground whitespace-nowrap border border-transparent transition-all"
              activeClassName="bg-primary/10 text-primary border-primary/20 font-medium"
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </NavLink>
          ))}
          <ThemeToggle className="shrink-0" />
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-muted-foreground whitespace-nowrap hover:text-destructive"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Page content */}
        <main className="flex-1 p-6 md:p-8 max-w-[1200px] mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
