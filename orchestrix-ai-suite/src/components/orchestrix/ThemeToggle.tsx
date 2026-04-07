import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative flex items-center justify-center h-8 w-8 rounded-lg border border-border/60 bg-secondary/50 hover:bg-secondary transition-all duration-200 hover:scale-105"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4 text-amber-alert" />
      ) : (
        <Moon className="h-4 w-4 text-primary" />
      )}
    </button>
  );
};

export default ThemeToggle;
