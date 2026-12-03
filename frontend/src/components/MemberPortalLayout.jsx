import { Link, NavLink } from "react-router-dom";
import {
  BookOpen, ChevronRight, ClipboardCheck, LayoutDashboard, LogOut, Settings,
  UserRound,
} from "lucide-react";

const memberNavigation = [
  {
    label: "Your learning",
    links: [
      { to: "/dashboard", label: "Overview", Icon: LayoutDashboard, end: true },
      { to: "/tests", label: "Online Tests", Icon: ClipboardCheck },
    ],
  },
  {
    label: "Account",
    links: [{ to: "/profile", label: "My Profile", Icon: UserRound }],
  },
  {
    label: "Explore",
    links: [{ to: "/courses", label: "Browse Programmes", Icon: BookOpen }],
  },
];

export default function MemberPortalLayout({ user, onLogout, children }) {
  const displayName = user?.full_name?.trim() || "Member";
  const avatarInitials = displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const today = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(new Date());

  return (
    <div className="member-console">
      <aside className="member-sidebar">
        <div className="member-sidebar-brand">
          <Link to="/" aria-label="Yuvaa Yoga home">
            <img src="/img/logo.png" alt="Yuvaa Yoga" />
          </Link>
        </div>
        <p className="member-sidebar-title">Member Workspace</p>
        <nav aria-label="Member sections">
          {memberNavigation.map(group => (
            <section className="member-sidebar-group" key={group.label} aria-labelledby={`member-nav-${group.label.replace(/\s+/g, "-").toLowerCase()}`}>
              <h2 id={`member-nav-${group.label.replace(/\s+/g, "-").toLowerCase()}`}>{group.label}</h2>
              <ul>
                {group.links.map(({ to, label, Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      className={({ isActive }) => `member-sidebar-link${isActive ? " active" : ""}`}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                      <ChevronRight size={15} aria-hidden="true" className="member-sidebar-chevron" />
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <div className="member-sidebar-footer">
          <Link to="/profile"><Settings size={17} aria-hidden="true" /><span>Account settings</span></Link>
          <button type="button" onClick={onLogout}><LogOut size={17} aria-hidden="true" /><span>Sign out</span></button>
        </div>
      </aside>
      <div className="member-console-main">
        <header className="member-console-topbar">
          <div className="member-console-greeting">
            <p>{today}</p>
            <strong>{displayName}</strong>
          </div>
          <div className="member-console-actions">
            <Link to="/profile" className="member-console-profile">
              <span className="member-console-avatar" aria-hidden="true">{avatarInitials}</span>
              <span>{displayName}</span>
            </Link>
            <button type="button" className="member-console-logout" onClick={onLogout} aria-label="Sign out" title="Sign out">
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="member-console-content">{children}</div>
      </div>
    </div>
  );
}
