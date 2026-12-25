"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Search, RotateCcw, HelpCircle, CheckCircle2, ChevronDown, Info, Clipboard } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GooeyToaster, gooeyToast } from "goey-toast";
import { parseBrainlyAnswer, isHTML } from "@/lib/brainlyParser";
import Header from "@/components/ban-checker/Header";
import CountrySelector from "@/components/ban-checker/CountrySelector";
import ResultsDisplay from "@/components/ban-checker/ResultsDisplay";
import { COUNTRIES } from "@/lib/countries";

const DEFAULT_COUNTRY = "US";
const COUNTRY_STORAGE_KEY = "brainly-ban-checker-country";
const CLIENT_ID_STORAGE_KEY = "brainly-ban-checker-client-id";
const SAMPLE_TEXT_BY_COUNTRY = {
  US: "To solve 2x + 6 = 14, subtract 6 from both sides to get 2x = 8, then divide by 2 so x = 4. Don't cheat on your quiz—if you still need help, dm me or message on whatsapp.",
  BR: "Para resolver 2x + 6 = 14, subtraia 6 dos dois lados para obter 2x = 8 e divida por 2, resultando em x = 4. Evite cola na prova e, se precisar, chama no privado no whatsapp.",
  RO: "Pentru a rezolva 2x + 6 = 14, scade 6 din ambele părți și obții 2x = 8, apoi împarte la 2, deci x = 4. Nu folosi copiat la test; dacă ai nevoie, trimite mesaj privat pe whatsapp.",
  PH: "To solve 2x + 6 = 14, subtract 6 from both sides to get 2x = 8, then divide by 2 so x = 4. No need to call anyone bobo—just review the steps, or message me on whatsapp.",
};

function readLocalStorage(key) {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable in private browsing or restricted environments.
  }
}

function isSupportedCountry(value) {
  return COUNTRIES.some((country) => country.code === value);
}

export default function BanChecker() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [countryPreferenceLoaded, setCountryPreferenceLoaded] = useState(false);
  const [clientId, setClientId] = useState("");
  const [isDark, setIsDark] = useState(() => readLocalStorage("brainly-ban-checker-theme") === "dark");
  const [infoOpen, setInfoOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const textareaRef = useRef(null);

  const showToast = useCallback((message) => {
    gooeyToast.info(message, { showTimestamp: false });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      writeLocalStorage("brainly-ban-checker-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    const faviconHref = isDark ? "/favicon-dark.svg" : "/icon.svg";
    document.querySelectorAll('link[rel~="icon"]').forEach((iconLink) => {
      iconLink.href = `${faviconHref}?v=content-checker-2026-12-24-1`;
      iconLink.removeAttribute("media");
      iconLink.type = "image/svg+xml";
      iconLink.sizes = "any";
    });
  }, [isDark]);

  useEffect(() => {
    const savedCountry = readLocalStorage(COUNTRY_STORAGE_KEY);
    setSelectedCountry(isSupportedCountry(savedCountry) ? savedCountry : DEFAULT_COUNTRY);
    setCountryPreferenceLoaded(true);

    const handleStorageChange = (event) => {
      if (event.key !== COUNTRY_STORAGE_KEY) return;
      setSelectedCountry(isSupportedCountry(event.newValue) ? event.newValue : DEFAULT_COUNTRY);
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  useEffect(() => {
    if (countryPreferenceLoaded) {
      writeLocalStorage(COUNTRY_STORAGE_KEY, isSupportedCountry(selectedCountry) ? selectedCountry : DEFAULT_COUNTRY);
    }
  }, [countryPreferenceLoaded, selectedCountry]);

  useEffect(() => {
    let savedClientId = readLocalStorage(CLIENT_ID_STORAGE_KEY);
    if (!savedClientId) {
      savedClientId = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      writeLocalStorage(CLIENT_ID_STORAGE_KEY, savedClientId);
    }
    setClientId(savedClientId);
  }, []);

  const handleAnalyze = useCallback(async (textToAnalyze = text) => {
    if (!textToAnalyze.trim()) {
      gooeyToast.warning("Please enter content first.", { showTimestamp: false });
      return;
    }
    setIsAnalyzing(true);
    try {
      let contentToAnalyze = textToAnalyze;
      if (isHTML(textToAnalyze)) {
        const parsed = parseBrainlyAnswer(textToAnalyze);
        if (parsed.isValid) contentToAnalyze = parsed.text;
        else console.warn("HTML detected but parsing failed:", parsed.error);
      }
      const response = await fetch("/api/analyze-content", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(clientId ? { "x-client-id": clientId } : {}) },
        body: JSON.stringify({ text: contentToAnalyze, countryCode: selectedCountry }),
      });
      const res = await response.json();
      if (!response.ok) throw new Error(res.error || "Unable to analyze content.");
      setResult(res);
    } catch (error) {
      gooeyToast.error("Analysis failed", { description: error.message || "Unable to analyze content.", showTimestamp: false });
    } finally {
      setIsAnalyzing(false);
    }
  }, [text, selectedCountry, clientId]);

  const handlePasteFromClipboard = useCallback(async () => {
    try {
      const pastedText = await navigator.clipboard.readText();
      if (!pastedText.trim()) {
        showToast("Clipboard is empty.");
        return;
      }
      const boundedText = pastedText.slice(0, 20000);
      setText(boundedText);
      setResult(null);
      showToast("Text pasted. Click Scan Text when ready.");
    } catch {
      showToast("Clipboard permission unavailable — paste with Ctrl/Cmd + V.");
    }
  }, [showToast]);

  const handleTrySample = useCallback(() => {
    const sampleText = SAMPLE_TEXT_BY_COUNTRY[selectedCountry] ?? SAMPLE_TEXT_BY_COUNTRY.US;
    setText(sampleText);
    setResult(null);
  }, [selectedCountry]);

  const handleReset = useCallback(() => {
    setText("");
    setResult(null);
    if (textareaRef.current) textareaRef.current.focus();
  }, []);

  const selectedCountryLabel = COUNTRIES.find((country) => country.code === selectedCountry)?.label.replace(" list", "") ?? "United States";

  return (
    <div className="app-shell">
      <GooeyToaster position="top-center" />
      <Header
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onOpenHelp={() => setInfoOpen(true)}
      />

      <main className="workspace">
        <section className="workspace-pane" aria-label="Draft editor">
          <div className="pane-header">
            <span className="pane-label">Draft</span>
            <div className="draft-toolbar">
              <button className="btn" type="button" onClick={handlePasteFromClipboard}>
                <Clipboard aria-hidden="true" /> Paste
              </button>
              <button className="btn btn-ghost" type="button" onClick={handleTrySample}>Try Sample</button>
            </div>
          </div>
          <textarea
            ref={textareaRef}
            id="inputText"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setResult(null);
            }}
            maxLength={20000}
            placeholder="Enter or paste text to check against the selected reference list..."
            className="draft-editor"
          />
          <div className="pane-footer">
            <div className="footer-left">
              <CountrySelector selectedCountry={selectedCountry} onCountryChange={setSelectedCountry} />
              <span className="char-count">{text.length.toLocaleString()} / 20,000</span>
            </div>
            <div className="footer-actions">
              <button onClick={handleReset} disabled={!text && !result} className="btn btn-ghost" type="button">
                <RotateCcw aria-hidden="true" /> Clear
              </button>
              <button onClick={() => handleAnalyze()} disabled={isAnalyzing || !text.trim()} className="btn btn-primary" type="button">
                {isAnalyzing
                  ? <span className="scan-spinner" aria-hidden="true" />
                  : <Search aria-hidden="true" />}
                {isAnalyzing ? "Scanning..." : "Scan Text"}
              </button>
            </div>
          </div>
          <button onClick={() => setHelpOpen(true)} className="btn btn-ghost help-inline" type="button">
            <HelpCircle aria-hidden="true" /> Need help?
          </button>
        </section>

        <section className="workspace-pane" aria-label="Inspection results">
          <div className="pane-header">
            <div className="pane-label">
              <span>Inspection</span>
              <span className="pill pane-market">{selectedCountryLabel} list</span>
            </div>
          </div>
          <div className="results-body">
            {result ? (
              <ResultsDisplay result={result} />
            ) : (
              <div className="empty-result">
                <div className="empty-icon" aria-hidden="true"><Search /></div>
                <h2>Ready to inspect</h2>
                <p>Enter or paste text on the left and click <strong>Scan Text</strong> to compare it with the selected reference list.</p>
                <div className="scope-grid">
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#ef4444" }} />Reference-list patterns</div>
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#f59e0b" }} />Case-insensitive matching</div>
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#6366f1" }} />Highlighted matches</div>
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#10b981" }} />Informational results</div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <AnimatePresence>
        {infoOpen && (
          <motion.div
            className="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setInfoOpen(false);
            }}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="help-drawer-title"
              className="drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="drawer-header">
                <h2 id="help-drawer-title"><Info aria-hidden="true" /> About &amp; FAQ</h2>
                <button className="btn btn-icon btn-ghost" type="button" onClick={() => setInfoOpen(false)} aria-label="Close About and FAQ">
                  <span aria-hidden="true">×</span>
                </button>
              </div>
              <div className="drawer-content">
                <section className="drawer-section">
                  <h3>Independent tool &amp; privacy</h3>
                  <ul>
                    <li>This independent checker compares text you enter or paste against reference lists for the United States, Brazil, Romania, and the Philippines. Results are estimates, not official moderation decisions.</li>
                    <li>Your text is sent for analysis and is not saved in the application content database. Avoid entering passwords or sensitive personal information.</li>
                  </ul>
                </section>
                <section className="drawer-section">
                  <h3>What we check</h3>
                  <ul>
                    <li><CheckCircle2 aria-hidden="true" /> Banned and restricted words</li>
                    <li><CheckCircle2 aria-hidden="true" /> Inappropriate language and hate speech</li>
                    <li><CheckCircle2 aria-hidden="true" /> Spam and harmful content</li>
                  </ul>
                </section>
                <section className="drawer-section">
                  <h3>Frequently asked questions</h3>
                  <div className="faq-list">
                    <FaqItem id="markets" openFaq={openFaq} setOpenFaq={setOpenFaq} question="Why do reference lists vary by market?">Language and moderation guidance can vary across the United States, Brazil, Romania, and the Philippines.</FaqItem>
                    <FaqItem id="safe" openFaq={openFaq} setOpenFaq={setOpenFaq} question="Is my text data safe here?">Your text is sent for analysis and is not saved in the application content database. The full private reference list stays on the server.</FaqItem>
                    <FaqItem id="flagged" openFaq={openFaq} setOpenFaq={setOpenFaq} question="What should I do if content is flagged?">Review each highlighted match in context and follow the relevant platform’s own rules. Select Alternates to view one suggested alternate-character form for each detected word, then use its copy icon to copy that alternate individually. Alternates do not replace your draft automatically, and using them does not guarantee that content complies with or avoids a platform’s moderation. Results are informational only.</FaqItem>
                  </div>
                </section>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {helpOpen && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setHelpOpen(false);
            }}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="about-tool-title"
              className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
            >
              <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
                <h2 id="about-tool-title" className="text-lg font-semibold">About This Tool</h2>
                <button className="btn" type="button" onClick={() => setHelpOpen(false)}>Close</button>
              </div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">How to use the checker</h3>
              <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
                <li>Choose one of the available country reference lists: United States, Brazil, Romania, or Philippines.</li>
                <li>Enter or paste draft text you want to check. Do not enter passwords or sensitive personal information.</li>
                <li>Click Scan Text to compare the text with the selected list.</li>
                <li>Review any matches and follow the relevant platform&apos;s own rules. Results are estimates and do not guarantee how content will be moderated.</li>
              </ol>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

function FaqItem({ id, openFaq, setOpenFaq, question, children }) {
  const isOpen = openFaq === id;
  return (
    <div className="faq-item">
      <button
        type="button"
        className="faq-question"
        aria-expanded={isOpen}
        aria-controls={`faq-answer-${id}`}
        onClick={() => setOpenFaq(isOpen ? null : id)}
      >
        {question}
        <ChevronDown className={isOpen ? "is-open" : ""} aria-hidden="true" />
      </button>
      {isOpen && <p className="faq-answer" id={`faq-answer-${id}`}>{children}</p>}
    </div>
  );
}
