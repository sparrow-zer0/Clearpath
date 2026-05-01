import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./AuthContext";
import { cn } from "../lib/utils";

export function ThemeToggle() {
  const { isDark, setTheme } = useTheme();
  const { updateSettings } = useAuth();

  const handleThemeChange = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    updateSettings({ theme: newTheme });
  };

  return (
    <div className="flex items-center p-1 bg-secondary rounded-full border border-border/50">
      <button 
        onClick={() => handleThemeChange('light')}
        className={cn(
          "p-1.5 rounded-full transition-all",
          !isDark 
            ? "bg-background text-foreground shadow-sm ring-1 ring-border/50" 
            : "text-muted-foreground hover:text-foreground"
        )}
        aria-label="Light mode"
      >
        <Sun className="w-4 h-4" />
      </button>
      <button 
        onClick={() => handleThemeChange('dark')}
        className={cn(
          "p-1.5 rounded-full transition-all",
          isDark
            ? "bg-background text-foreground shadow-sm ring-1 ring-border/50" 
            : "text-muted-foreground hover:text-foreground"
        )}
        aria-label="Dark mode"
      >
        <Moon className="w-4 h-4" />
      </button>
    </div>
  );
}
