/* Self-test for the Italian Learning Hub. Run only when the learner requests it. */
(() => {
  "use strict";
  const button = document.getElementById("run-selftest");
  const output = document.getElementById("selftest-output");
  if (!button || !output) return;
  button.addEventListener("click", async () => {
    button.disabled = true;
    output.textContent = "Checking learning resources…";
    const checks = [];
    const check = (name, ok, note = "") => checks.push({name,ok,note});
    try {
      const [vocabRes, grammarRes, courseRes] = await Promise.all([
        fetch("italian-vocabulary-111.json"), fetch("italian-grammar-a-z.json"), fetch("italian-a1-a2-course.json")
      ]);
      check("Vocabulary file loads", vocabRes.ok);
      check("Grammar file loads", grammarRes.ok);
      check("A1–A2 course file loads", courseRes.ok);
      if (vocabRes.ok && grammarRes.ok && courseRes.ok) {
        const [vocab, grammar, course] = await Promise.all([vocabRes.json(),grammarRes.json(),courseRes.json()]);
        const words = Array.isArray(vocab.words) ? vocab.words : [];
        const unique = new Set(words.map(w => String(w.italian || "").trim().toLowerCase()));
        check("Vocabulary records have required fields", words.length > 0 && words.every(w => w.italian && w.bengali_pronunciation && w.english_meaning && w.english_pronunciation && w.bengali_meaning));
        check("Vocabulary has no duplicate headwords", unique.size === words.length);
        check("Vocabulary target of 5,000 words", words.length >= 5000, words.length + " available; 5,000 requested");
        const topics = Array.isArray(grammar.topics) ? grammar.topics : [];
        check("Grammar index covers A–Z", topics.length === 26 && topics.map(t=>t[0]).join("") === "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
        const units = Array.isArray(course.units) ? course.units : [];
        check("Course contains A1 and A2 units", units.length >= 8 && units.some(u=>u.level==="A1") && units.some(u=>u.level==="A2"), units.length + " units");
      }
      check("Browser speech synthesis", "speechSynthesis" in window && "SpeechSynthesisUtterance" in window, "Audio is provided by the browser; voice quality varies by device");
    } catch (e) {
      check("Resource validation", false, "Could not parse one or more learning files");
    }
    const passed = checks.filter(c=>c.ok).length;
    const rows = checks.map(c => (c.ok ? "✓ PASS — " : "✗ CHECK — ") + c.name + (c.note ? " ("+c.note+")" : "")).join("\\n");
    output.textContent = passed + " / " + checks.length + " checks passed.\\n" + rows;
    button.disabled = false;
  });
})();