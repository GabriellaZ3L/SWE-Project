// Saves and applies the user's color theme and dark mode (colors are defined in styles.css).

export const THEMES = [
  { id: "teal", label: "Teal", color: "#2f6f6a" },
  { id: "ocean", label: "Ocean", color: "#2f5fa8" },
  { id: "sunset", label: "Sunset", color: "#c0532d" },
];

const DEFAULT_THEME = { color: "teal", dark: false };

// Reads the saved theme from this browser, or returns the default.
export function loadTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem("theme"));
    return { ...DEFAULT_THEME, ...saved };
  } catch {
    return DEFAULT_THEME;
  }
}

// Saves the theme in this browser.
export function saveTheme(theme) {
  try {
    localStorage.setItem("theme", JSON.stringify(theme));
  } catch {
    // Storage blocked: the theme still works until the page is reloaded.
  }
}

// Switches the page's colors by tagging the <html> element.
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme.color;
  document.documentElement.dataset.mode = theme.dark ? "dark" : "light";
}
