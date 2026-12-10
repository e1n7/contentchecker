"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Search, RotateCcw, HelpCircle, CheckCircle2, ChevronDown, Info, Clipboard } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GooeyToaster, gooeyToast } from "goey-toast";
import { parseBrainlyAnswer, isHTML } from "@/lib/brainlyParser";
import Header from "@/components/ban-checker/Header";
import CountrySelector from "@/components/ban-checker/CountrySelector";
import ResultsDisplay from "@/components/ban-checker/ResultsDisplay";
import SymbolPanel from "@/components/ban-checker/SymbolPanel";
import { COUNTRIES } from "@/lib/countries";

const DEFAULT_COUNTRY = "US";
const COUNTRY_STORAGE_KEY = "brainly-ban-checker-country";
const CLIENT_ID_STORAGE_KEY = "brainly-ban-checker-client-id";
const HELP_ALT_CHARACTERS = [
  { letter: "a", character: "а", description: "Cyrillic small a" },
  { letter: "b", character: "Ь", description: "Cyrillic soft sign" },
  { letter: "c", character: "с", description: "Cyrillic small es" },
  { letter: "d", character: "ԁ", description: "Cyrillic Komi de" },
  { letter: "e", character: "е", description: "Cyrillic small ie" },
  { letter: "f", character: "ғ", description: "Cyrillic small ghe with stroke" },
  { letter: "g", character: "ɡ", description: "Latin small script g" },
  { letter: "h", character: "һ", description: "Cyrillic small shha" },
  { letter: "i", character: "ı", description: "Latin small dotless i" },
  { letter: "j", character: "ϳ", description: "Greek small yot" },
  { letter: "k", character: "ĸ", description: "Latin small kra" },
  { letter: "l", character: "ⅼ", description: "Roman numeral small l" },
  { letter: "m", character: "ｍ", description: "Fullwidth small m" },
  { letter: "n", character: "ո", description: "Armenian small now" },
  { letter: "o", character: "о", description: "Cyrillic small o" },
  { letter: "p", character: "р", description: "Cyrillic small er" },
  { letter: "q", character: "ԛ", description: "Cyrillic small qa" },
  { letter: "r", character: "г", description: "Cyrillic small ghe" },
  { letter: "s", character: "ѕ", description: "Cyrillic small dze" },
  { letter: "t", character: "т", description: "Cyrillic small te" },
  { letter: "u", character: "ｕ", description: "Fullwidth small u" },
  { letter: "v", character: "ν", description: "Greek small nu" },
  { letter: "w", character: "ｗ", description: "Fullwidth small w" },
  { letter: "x", character: "х", description: "Cyrillic small ha" },
  { letter: "y", character: "у", description: "Cyrillic small u" },
  { letter: "z", character: "ᴢ", description: "Latin small capital z" },
];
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
  const [symbolPanelOpen, setSymbolPanelOpen] = useState(false);
  const [symbolSearchResetKey, setSymbolSearchResetKey] = useState(0);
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

  const handleCopyHelpCharacter = useCallback(async (character) => {
    try {
      await navigator.clipboard.writeText(character);
      showToast(`Copied "${character}"`);
    } catch {
      showToast("Unable to copy symbol.");
    }
  }, [showToast]);

  const handleReset = useCallback(() => {
    setText("");
    setResult(null);
    setSymbolSearchResetKey((prev) => prev + 1);
    if (textareaRef.current) textareaRef.current.focus();
  }, []);

  const handleSetSymbolPanelOpen = useCallback((open) => setSymbolPanelOpen(open), []);
  const handleInsertSymbol = useCallback((char) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    setText((current) => current.slice(0, start) + char + current.slice(end));
    setResult(null);
    setTimeout(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + char.length;
    }, 0);
  }, []);

  const selectedCountryLabel = COUNTRIES.find((country) => country.code === selectedCountry)?.label.replace(" list", "") ?? "United States";

  return (
    <div className="app-shell">
      <GooeyToaster position="top-center" />
      <Header
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onOpenHelp={() => setInfoOpen(true)}
        onOpenSymbols={() => handleSetSymbolPanelOpen(true)}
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
            placeholder="Paste or write your question or answer here to check against reference word lists..."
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
                <p>Paste text on the left and click <strong>Scan Text</strong> to check for banned words.</p>
                <div className="scope-grid">
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#ef4444" }} />Banned &amp; restricted</div>
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#f59e0b" }} />Potential warnings</div>
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#6366f1" }} />Matched patterns</div>
                  <div className="scope-item"><span className="scope-dot" style={{ background: "#10b981" }} />Market-specific list</div>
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
                    <li>This independent checker compares pasted text against reference lists for the United States, Brazil, Romania, and the Philippines. Results are estimates, not official moderation decisions.</li>
                    <li>Your text is sent for analysis and is not saved in the database. Avoid entering passwords or sensitive personal information.</li>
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
                    <FaqItem id="markets" openFaq={openFaq} setOpenFaq={setOpenFaq} question="Why do reference lists vary by market?">Language nuances, regional guidelines, and common spam patterns differ across the United States, Brazil, Romania, and the Philippines.</FaqItem>
                    <FaqItem id="safe" openFaq={openFaq} setOpenFaq={setOpenFaq} question="Is my text data safe here?">Your text is sent for analysis and is not saved in the database. The private reference list stays on the server.</FaqItem>
                    <FaqItem id="flagged" openFaq={openFaq} setOpenFaq={setOpenFaq} question="What should I do if content is flagged?">Review the highlighted content in context and follow the relevant platform’s own rules. The results are informational only.</FaqItem>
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
                <li>Paste draft text you want to check. Do not enter passwords or sensitive personal information.</li>
                <li>Click Scan for Banned Words to compare the text with the selected list.</li>
                <li>Review any matches and follow the relevant platform&apos;s own rules. Results are estimates and do not guarantee how content will be moderated.</li>
              </ol>
              <section className="mt-6 border-t border-border pt-5">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Alternative characters (a–z)</h3>
                <p className="mb-3 text-sm leading-5 text-muted-foreground">One alternate character for each letter. Copy one, or insert it at your cursor in the draft.</p>
                <div className="help-alt-list">
                  {HELP_ALT_CHARACTERS.map(({ letter, character, description }) => (
                    <div className="help-alt-row" key={letter}>
                      <div className="help-alt-info">
                        <span className="help-alt-pair">{letter} → {character}</span>
                        <span className="help-alt-description">{description}</span>
                      </div>
                      <div className="help-alt-actions">
                        <button type="button" onClick={() => handleCopyHelpCharacter(character)}>Copy</button>
                        <button type="button" onClick={() => handleInsertSymbol(character)}>Insert</button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <SymbolPanel
        isOpen={symbolPanelOpen}
        onClose={handleSetSymbolPanelOpen}
        clearSearchKey={symbolSearchResetKey}
        onInsertSymbol={handleInsertSymbol}
        onShowToast={showToast}
      />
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
