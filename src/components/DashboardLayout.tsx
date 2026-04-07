import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { NavLink } from '@/components/NavLink';
import { User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FilePlus,
  User as UserIcon,
  LogOut,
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
      ]
    : [
        { to: '/patient', icon: LayoutDashboard, label: 'Dashboard', end: true },
        { to: '/patient/prescriptions', icon: FileText, label: 'My Prescriptions', end: false },
        { to: '/patient/profile', icon: UserIcon, label: 'Profile', end: false },
      ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-60 border-r border-border bg-surface flex flex-col shrink-0 hidden md:flex">
        <div className="h-14 flex items-center px-5 border-b border-border">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-semibold text-xs">Rx</span>
            </div>
            <span className="font-semibold text-foreground text-sm tracking-tight">MedScript</span>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground transition-colors duration-200 hover:bg-muted/50"
              activeClassName="bg-primary/10 text-primary font-medium"
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-muted/50 transition-colors duration-200"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Context bar */}
        <div className="context-bar bg-surface flex items-center justify-between">
          <span className="text-foreground/70">
            {user.name} {user.licenseNumber ? `| License: #${user.licenseNumber}` : `| Aadhaar: ${user.aadhaarNumber}`}
          </span>
          <span className="text-muted-foreground">{user.role === 'doctor' ? user.hospitalName : 'Patient Portal'}</span>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden border-b border-border bg-surface px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-muted-foreground whitespace-nowrap border border-transparent"
              activeClassName="bg-primary/10 text-primary border-primary/20 font-medium"
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </NavLink>
          ))}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-muted-foreground whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>

        {/* Content */}
        <main className="flex-1 p-6 md:p-8 max-w-[1200px] mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
