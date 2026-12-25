import React, { useState } from "react";
import { ArrowLeftRight, Check, Copy, ShieldCheck, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { alternateWord } from "@/lib/alternateWord.js";
import { groupFoundMatches } from "@/lib/groupFoundMatches.js";

export default function ResultsDisplay({ result }) {
  const [copyStatus, setCopyStatus] = useState(null);
  const [showAlternateCharacters, setShowAlternateCharacters] = useState(false);
  if (!result) return null;

  const found = Array.isArray(result.found) ? result.found : [];
  const groupedFound = groupFoundMatches(found).map((group) => ({
    ...group,
    alternate: alternateWord(group.word),
  }));
  const copyableCount = groupedFound.filter(
    (group) => group.alternate && group.alternate !== group.word,
  ).length;
  const visibleGroups = showAlternateCharacters
    ? groupedFound.filter((group) => group.alternate && group.alternate !== group.word)
    : groupedFound;
  const isClean = found.length === 0;
  const matchCount = result.matchCount ?? found.length;
  const usesPositiveTone = isClean || showAlternateCharacters;

  const handleCopyAlternate = async (group) => {
    try {
      await navigator.clipboard.writeText(group.alternate);
      setCopyStatus({ key: group.key, state: "copied", alternate: group.alternate });
    } catch {
      setCopyStatus({ key: group.key, state: "failed", alternate: group.alternate });
    }
    window.setTimeout(() => setCopyStatus(null), 1800);
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={isClean ? "clean" : "detected"}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3 }}
        className="flex h-full min-h-0 min-w-0 flex-col"
      >
        <motion.div
          layout
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`rounded-2xl p-3 sm:p-5 flex items-start gap-2 sm:gap-3 mb-4 sm:mb-5 border transition-colors duration-200 ${usesPositiveTone ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60" : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60"}`}
        >
          {usesPositiveTone ? <ShieldCheck className="w-5 sm:w-6 h-5 sm:h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5 transition-colors duration-200" /> : <ShieldAlert className="w-5 sm:w-6 h-5 sm:h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5 transition-colors duration-200" />}
          <div className="flex-1 min-w-0">
            <div className="flex w-full items-start justify-between gap-2">
              <h3 className={`font-semibold text-sm sm:text-base transition-colors duration-200 ${usesPositiveTone ? "text-emerald-800 dark:text-emerald-300" : "text-red-800 dark:text-red-300"}`}>
                {isClean ? "All Clear!" : showAlternateCharacters ? "Alternate Characters" : `${matchCount} Flagged Pattern${matchCount > 1 ? "s" : ""} Detected`}
              </h3>
              {!isClean && copyableCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAlternateCharacters((shown) => !shown)}
                  aria-pressed={showAlternateCharacters}
                  aria-label={showAlternateCharacters ? "Show detected patterns" : "Show alternate forms"}
                  title={showAlternateCharacters ? "Show detected patterns" : "Show alternate forms"}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-muted-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showAlternateCharacters ? "Original" : "Alternates"}</span>
                </button>
              )}
            </div>
            {isClean && (
              <p className="text-xs sm:text-sm mt-1 sm:mt-0.5 text-emerald-700/80 dark:text-emerald-400/80">
                No patterns from the selected reference list were found.
              </p>
            )}
            {!isClean && (
              <section className="mt-2 sm:mt-3" aria-label={showAlternateCharacters ? "Alternate characters" : "Flagged patterns"}>
                <motion.div layout transition={{ duration: 0.2, ease: "easeOut" }} className="flex flex-wrap gap-1.5 sm:gap-2" role="list" aria-label={showAlternateCharacters ? "Alternate forms" : "Matched patterns"}>
                  <AnimatePresence initial={false} mode="popLayout">
                  {visibleGroups.map((group) => {
                    const hasAlternate = group.alternate && group.alternate !== group.word;
                    const currentStatus = copyStatus?.key === group.key ? copyStatus.state : "idle";
                    const displayedWord = showAlternateCharacters && hasAlternate ? group.alternate : group.word;

                    return (
                      <motion.span
                        key={`${group.key}-${showAlternateCharacters ? "alternate" : "original"}`}
                        layout
                        initial={{ opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        role="listitem"
                        title={showAlternateCharacters ? `Alternate form of ${group.word}` : `${group.patternCount} matching pattern${group.patternCount === 1 ? "" : "s"}; patterns may overlap on the same text.`}
                        className={`inline-flex max-w-full items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-medium transition-colors duration-200 sm:px-3 sm:py-1 sm:text-sm ${showAlternateCharacters ? "border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-900/50 dark:text-emerald-300" : "border-red-200 bg-red-100 text-red-700 dark:border-red-800/60 dark:bg-red-900/50 dark:text-red-300"}`}
                      >
                        <span className="min-w-0 break-all">{displayedWord}</span>
                        {!showAlternateCharacters && (
                          <span className="shrink-0 opacity-75">· {group.patternCount} pattern{group.patternCount === 1 ? "" : "s"}</span>
                        )}
                        {showAlternateCharacters && hasAlternate && (
                          <button
                            type="button"
                            onClick={() => handleCopyAlternate(group)}
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-emerald-700 transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-emerald-200 dark:hover:bg-emerald-800/70"
                            aria-label={currentStatus === "copied" ? `Copied ${group.alternate}` : currentStatus === "failed" ? `Copy failed for ${group.alternate}` : `Copy alternate for ${group.word}`}
                            title={currentStatus === "copied" ? "Copied" : currentStatus === "failed" ? "Copy failed" : "Copy alternate character"}
                          >
                            {currentStatus === "copied" ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                          </button>
                        )}
                      </motion.span>
                    );
                  })}
                  </AnimatePresence>
                </motion.div>
                <span className="sr-only" role="status" aria-live="polite">
                  {copyStatus?.state === "copied" ? `Alternate ${copyStatus.alternate} copied.` : copyStatus?.state === "failed" ? `Copy failed for ${copyStatus.alternate}.` : ""}
                </span>
              </section>
            )}
          </div>
        </motion.div>

        {!isClean && (
          <div className="mb-2 flex min-h-0 w-full flex-1 flex-col sm:mb-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground dark:text-slate-400 mb-2">Preview</label>
            <div
              className="min-h-[80px] flex-1 overflow-auto overscroll-contain p-3 sm:min-h-[100px] sm:p-5 bg-card dark:bg-slate-800/50 border-2 border-border dark:border-slate-700 rounded-2xl text-xs sm:text-[0.95rem] leading-relaxed whitespace-pre-wrap break-words font-inter"
              dangerouslySetInnerHTML={{ __html: result.highlightedHTML || "" }}
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
