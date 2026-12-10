import React, { useState, useCallback, useRef, useEffect } from "react";
import { Search, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import symbolMap from "@/data/symbolMap.json";

export default function SymbolPanel({ isOpen, onClose, onInsertSymbol, onShowToast, clearSearchKey }) {
  const [search, setSearch] = useState("");
  const clickTimeoutRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (clearSearchKey === undefined) return;
    setSearch("");
  }, [clearSearchKey]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) onClose(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose]);

  const getFilteredSymbols = useCallback(() => {
    const query = search.toLowerCase().trim();
    if (!query) {
      return Object.entries(symbolMap).flatMap(([base, chars]) => chars.map((char) => ({ char, base })));
    }
    return Object.entries(symbolMap)
      .filter(([base]) => base.includes(query))
      .flatMap(([base, chars]) => chars.map((char) => ({ char, base })));
  }, [search]);

  const handleCopy = (char) => {
    if (clickTimeoutRef.current !== null) window.clearTimeout(clickTimeoutRef.current);

    clickTimeoutRef.current = window.setTimeout(async () => {
      clickTimeoutRef.current = null;
      try {
        await navigator.clipboard.writeText(char);
        if (onShowToast) onShowToast(`Copied "${char}"`);
      } catch {
        if (onShowToast) onShowToast("Unable to copy symbol.");
      }
    }, 240);
  };

  const handleDoubleClick = (char) => {
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    if (onInsertSymbol) onInsertSymbol(char);
  };

  const symbols = getFilteredSymbols();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="drawer-backdrop symbol-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose(false);
          }}
        >
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="symbol-drawer-title"
            className="drawer symbol-drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <div className="drawer-header">
              <h2 id="symbol-drawer-title"><span className="glyph-mark">a→а</span> Alternative Characters</h2>
              <button className="btn btn-icon btn-ghost" type="button" onClick={() => onClose(false)} aria-label="Close alternative characters">
                <X aria-hidden="true" />
              </button>
            </div>

            <div className="drawer-content">
              <p className="drawer-intro">Click a character to copy it, or double-click to insert it at the current cursor position in your draft.</p>
              <label className="symbol-search">
                <Search aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Filter by letter..."
                  aria-label="Filter symbols by base letter"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <div className="symbol-grid">
                {symbols.length > 0 ? symbols.map((symbol, index) => (
                  <button
                    key={`${symbol.base}-${index}`}
                    title={`Click to copy, double-click to insert (base: ${symbol.base})`}
                    type="button"
                    onClick={() => handleCopy(symbol.char)}
                    onDoubleClick={() => handleDoubleClick(symbol.char)}
                  >
                    {symbol.char}
                  </button>
                )) : <p className="symbol-empty">No symbols found for “{search}”.</p>}
              </div>
            </div>
            <div className="drawer-footer">Click to copy · Double-click to insert</div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
