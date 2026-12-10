import React from "react";
import Image from "next/image";
import { HelpCircle, Lightbulb, ShieldCheck } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export default function Header({ isDark, onToggleTheme, onOpenHelp, onOpenSymbols }) {
  return (
    <header className="topbar">
      <div className="brand">
        <Image src="/icon.svg" alt="Content Checker logo" width={28} height={28} priority className="brand-icon" />
        <span className="brand-title">Content Checker</span>
      </div>

      <div className="topbar-actions">
        <span className="pill privacy-pill" title="Independent reference checker; results are informational only">
          <ShieldCheck aria-hidden="true" />
          Independent · Informational only
        </span>
        <button className="btn" type="button" onClick={onOpenSymbols}>
          <Lightbulb aria-hidden="true" />
          <span>Alt Chars</span>
        </button>
        <button className="btn btn-ghost help-trigger" type="button" onClick={onOpenHelp}>
          <HelpCircle aria-hidden="true" />
          <span>About &amp; FAQ</span>
        </button>
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
