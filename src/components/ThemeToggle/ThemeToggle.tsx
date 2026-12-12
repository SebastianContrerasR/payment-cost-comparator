import type { ThemeMode } from "../../hooks/useTheme";

interface ThemeToggleProps {
  themeMode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: "system", label: "Sistema" },
];

export function ThemeToggle({ themeMode, onChange }: ThemeToggleProps) {
  return (
    <div
      className="theme-toggle"
      role="group"
      aria-label="Tema de la aplicación"
    >
      {THEME_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`theme-option${
            themeMode === option.value ? " is-active" : ""
          }`}
          aria-pressed={themeMode === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default ThemeToggle;
