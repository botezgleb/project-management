import { useTheme } from "../../hooks/useTheme";
import { MoonIcon, SunIcon } from "./Icons";

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему";

  return (
    <button type="button" className="icon-btn theme-toggle" onClick={toggleTheme} title={label} aria-label={label}>
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
};
