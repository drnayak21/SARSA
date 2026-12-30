import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("sarsa-theme", next ? "dark" : "light");
    } catch {
      /* the choice just won't be remembered */
    }
    setDark(next);
  };

  return (
    <button
      type="button"
      className="bg-transparent"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}
