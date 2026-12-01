"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

/** Sombre par défaut ; le choix clair est mémorisé localement. */
export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* stockage indisponible */
    }
  };
  return (
    <button onClick={toggle} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-gold" aria-label={dark ? "Passer en thème clair" : "Passer en thème sombre"}>
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

/** Script anti-flash appliqué avant l'hydratation */
export const themeScript = `try{if(localStorage.getItem('theme')==='light'){document.documentElement.classList.remove('dark')}}catch(e){}`;
