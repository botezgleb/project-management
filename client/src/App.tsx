import "./App.css";
import { NavBar } from "./components/ui/NavBar";
import { AppRouter } from "./services/AppRouter";
import { Toaster } from "sonner";
import { useLocation } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { useTheme } from "./hooks/useTheme";

// на этих страницах обычная шапка, на остальных — боковое меню
const PUBLIC_PATHS = ["/", "/about", "/login", "/register"];

function App() {
  const location = useLocation();
  const { theme } = useTheme();
  const { isAuth, loading } = useAuth();
  const hasSidebar = (isAuth || loading) && !PUBLIC_PATHS.includes(location.pathname);

  return (
    <div className={`app ${hasSidebar ? "has-sidebar" : ""}`}>
      <NavBar />
      <main className="app-main">
        <div className="route-transition" key={location.pathname}>
          <AppRouter />
        </div>
      </main>
      <Toaster position="bottom-right" theme={theme} closeButton />
    </div>
  );
}

export default App;
