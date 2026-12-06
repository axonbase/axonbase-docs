import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function ThemeSwitcher() {
  const { i18n } = useTranslation();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const pt = i18n.language.startsWith("pt");
  const label = dark ? (pt ? "Claro" : "Light") : (pt ? "Escuro" : "Dark");
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("axonbase-theme", next ? "dark" : "light");
    setDark(next);
  };
  return <button type="button" className="theme-btn" onClick={toggle} aria-pressed={dark}>{label}</button>;
}
