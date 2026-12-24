import React from "react";
import Image from "next/image";
import { HelpCircle, ShieldCheck } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export default function Header({ isDark, onToggleTheme, onOpenHelp }) {
  return (
    <header className="topbar">
      <div className="brand">
        <Image
          src={isDark ? "/favicon-dark.svg?v=content-checker-2026-12-24-1" : "/icon.svg?v=content-checker-2026-12-24-1"}
          alt="Content Checker logo"
          width={28}
          height={28}
          priority
          className="brand-icon"
        />
        <span className="brand-title">Content Checker</span>
      </div>

      <div className="topbar-actions">
        <span className="pill privacy-pill" title="Independent reference checker; results are informational only">
          <ShieldCheck aria-hidden="true" />
          Independent · Informational only
        </span>
        <button className="btn btn-ghost help-trigger" type="button" onClick={onOpenHelp}>
          <HelpCircle aria-hidden="true" />
          <span>About &amp; FAQ</span>
        </button>
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
