import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/useAuth";
import { Logo } from "@/shared/ui/Logo";
import "./Footer.css";

export const Footer = () => {
  const { isAuth } = useAuth();

  return (
    <footer className="footer">
      <div className="footer-inner">
        <Link to="/" className="footer-logo" aria-label="На главную">
          <Logo />
        </Link>
        <nav className="footer-links" aria-label="Ссылки в подвале">
          {isAuth ? (
            <>
              <Link to="/projects">Проекты</Link>
              <Link to="/my-tasks">Мои задачи</Link>
              <Link to="/colleagues">Коллеги</Link>
            </>
          ) : (
            <>
              <Link to="/login">Войти</Link>
              <Link to="/register">Регистрация</Link>
            </>
          )}
          <Link to="/about">О нас</Link>
        </nav>
        <p>© 2026 Nonsense</p>
      </div>
    </footer>
  );
};
