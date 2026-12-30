import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/useAuth";
import { useRealtime } from "@/features/realtime/useRealtime";
import { getInitials } from "@/shared/utils/user";
import { FolderIcon, InfoIcon, LogOutIcon, TaskIcon, UsersIcon } from "@/shared/ui/Icons";
import { Logo } from "@/shared/ui/Logo";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

export const NavBar = () => {
  const { isAuth, user, logout } = useAuth();
  const { incomingCount } = useRealtime();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link ${isActive ? "active" : ""}`;

  return (
    <header className="nav-wrap">
      <nav className="nav">
        <Link to="/" className="nav-logo" aria-label="На главную">
          <Logo />
        </Link>

        <button
          className={`nav-burger ${isOpen ? "open" : ""}`}
          onClick={() => setIsOpen((v) => !v)}
          aria-label="Меню"
          aria-expanded={isOpen}
        >
          <span />
          <span />
        </button>

        <div
          className={`nav-menu ${isOpen ? "open" : ""}`}
          // закрываем мобильное меню при переходе по любой ссылке/кнопке
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a, .btn")) setIsOpen(false);
          }}
        >
          <ul className="nav-links">
            {isAuth ? (
              <>
                <li>
                  <NavLink to="/projects" className={linkClass}>
                    <FolderIcon /> Проекты
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/my-tasks" className={linkClass}>
                    <TaskIcon /> Мои задачи
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/colleagues" className={linkClass}>
                    <UsersIcon /> Коллеги
                    {incomingCount > 0 && (
                      <span className="nav-badge" title="Входящие заявки">
                        {incomingCount}
                      </span>
                    )}
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/about" className={linkClass}>
                    <InfoIcon /> О нас
                  </NavLink>
                </li>
              </>
            ) : (
              <li>
                <NavLink to="/about" className={linkClass}>
                  <InfoIcon /> О нас
                </NavLink>
              </li>
            )}
          </ul>

          <div className="nav-actions">
            <ThemeToggle />
            {isAuth ? (
              <>
                <NavLink
                  to="/profile"
                  className={({ isActive }) => `nav-profile ${isActive ? "active" : ""}`}
                  title="Профиль"
                >
                  <span className="avatar nav-avatar">
                    {getInitials(user?.name || user?.email || "?")}
                  </span>
                  <span className="nav-profile-label">{user?.name || "Профиль"}</span>
                </NavLink>
                <button onClick={handleLogout} className="btn btn-sm nav-logout" title="Выйти" aria-label="Выйти">
                  <LogOutIcon /> <span>Выйти</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-sm">
                  Войти
                </Link>
                <Link to="/register" className="btn btn-sm btn-primary">
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};
