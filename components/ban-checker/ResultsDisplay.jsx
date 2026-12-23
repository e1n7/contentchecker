import React, { useState } from "react";
import { Check, Copy, ShieldCheck, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { alternateWord } from "@/lib/alternateWord.js";
import { groupFoundMatches } from "@/lib/groupFoundMatches.js";

export default function ResultsDisplay({ result }) {
  const [copyStatus, setCopyStatus] = useState(null);
  if (!result) return null;

  const found = Array.isArray(result.found) ? result.found : [];
  const groupedFound = groupFoundMatches(found);
  const copyableFound = groupedFound
    .map((group) => ({ ...group, alternate: alternateWord(group.word) }))
    .filter((group) => group.alternate && group.alternate !== group.word);
  const isClean = found.length === 0;
  const matchCount = result.matchCount ?? found.length;

  const handleCopyAlternate = async (group) => {
    try {
      await navigator.clipboard.writeText(group.alternate);
      setCopyStatus({ key: group.key, state: "copied" });
    } catch {
      setCopyStatus({ key: group.key, state: "failed" });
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
        className="min-w-0"
      >
        <div className={`rounded-2xl p-3 sm:p-5 flex items-start gap-2 sm:gap-3 mb-4 sm:mb-5 border ${isClean ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60" : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60"}`}>
          {isClean ? <ShieldCheck className="w-5 sm:w-6 h-5 sm:h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" /> : <ShieldAlert className="w-5 sm:w-6 h-5 sm:h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />}
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold text-sm sm:text-base ${isClean ? "text-emerald-800 dark:text-emerald-300" : "text-red-800 dark:text-red-300"}`}>
              {isClean ? "All Clear!" : `${matchCount} Flagged Pattern${matchCount > 1 ? "s" : ""} Detected`}
            </h3>
            {isClean && (
              <p className="text-xs sm:text-sm mt-1 sm:mt-0.5 text-emerald-700/80 dark:text-emerald-400/80">
                Your content doesn't contain any known banned words.
              </p>
            )}
            {!isClean && (
              <>
                <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-3 sm:gap-2">
                  {groupedFound.map((group) => (
                    <span
                      key={group.key}
                      title={`${group.patternCount} matching pattern${group.patternCount === 1 ? "" : "s"}; patterns may overlap on the same text.`}
                      className="inline-flex break-all rounded-lg border border-red-200 bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:border-red-800/60 dark:bg-red-900/50 dark:text-red-300 sm:px-3 sm:py-1 sm:text-sm"
                    >
                      {group.word}
                      <span className="ml-1 opacity-75">· {group.patternCount} pattern{group.patternCount === 1 ? "" : "s"}</span>
                    </span>
                  ))}
                </div>
                {copyableFound.length > 0 && (
                  <section className="mt-3 rounded-xl border border-border bg-card/70 p-2" aria-label="Copy alternate characters">
                    <h4 className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Copy alternate word
                    </h4>
                    <div className="max-h-28 space-y-1 overflow-y-auto overscroll-contain pr-1">
                      {copyableFound.map((group) => {
                        const currentStatus = copyStatus?.key === group.key ? copyStatus.state : "idle";
                        return (
                          <div key={group.key} className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/50 px-2 py-1">
                            <span className="min-w-0 break-all text-xs text-muted-foreground">
                              <span>{group.word}</span>
                              <span className="px-1" aria-hidden="true">→</span>
                              <span className="font-medium text-foreground">{group.alternate}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyAlternate(group)}
                              className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={currentStatus === "copied" ? `Copied ${group.alternate}` : currentStatus === "failed" ? `Copy failed for ${group.alternate}` : `Copy alternate for ${group.word}`}
                              title={currentStatus === "copied" ? "Copied" : currentStatus === "failed" ? "Copy failed" : "Copy alternate word"}
                            >
                              {currentStatus === "copied" ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        </div>

        {!isClean && (
          <div className="mb-2 sm:mb-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground dark:text-slate-400 mb-2">Preview</label>
            <div
              className="max-h-64 overflow-auto overscroll-contain p-3 sm:max-h-80 sm:p-5 bg-card dark:bg-slate-800/50 border-2 border-border dark:border-slate-700 rounded-2xl min-h-[80px] sm:min-h-[100px] text-xs sm:text-[0.95rem] leading-relaxed whitespace-pre-wrap break-words font-inter"
              dangerouslySetInnerHTML={{ __html: result.highlightedHTML || "" }}
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
