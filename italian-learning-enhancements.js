/* EnziVolt Italian Learning Hub: accessible local progress, daily practice and quiz */
(() => {
  "use strict";
  const KEY = "enzivoltItalianLearningV2";
  const $ = id => document.getElementById(id);
  const empty = () => ({ learned: [], favorites: [], quizBest: 0, lastStudy: "", studyDays: [] });
  function readState() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw || typeof raw !== "object") return empty();
      return {
        learned: Array.isArray(raw.learned) ? [...new Set(raw.learned.filter(x => typeof x === "string"))] : [],
        favorites: Array.isArray(raw.favorites) ? [...new Set(raw.favorites.filter(x => typeof x === "string"))] : [],
        quizBest: Number.isFinite(raw.quizBest) ? Math.max(0, Math.min(100, raw.quizBest)) : 0,
        lastStudy: typeof raw.lastStudy === "string" ? raw.lastStudy : "",
        studyDays: Array.isArray(raw.studyDays) ? [...new Set(raw.studyDays.filter(x => typeof x === "string"))].slice(-365) : []
      };
    } catch { return empty(); }
  }
  let state = readState();
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  function markStudy() {
    const today = new Date().toISOString().slice(0,10);
    state.lastStudy = today;
    if (!state.studyDays.includes(today)) state.studyDays.push(today);
    state.studyDays = state.studyDays.slice(-365);
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { /* The lesson still works if browser storage is unavailable. */ }
    renderStats();
  }
  function renderStats() {
    const host = $("learning-stats");
    if (!host) return;
    host.innerHTML =
      '<div class="lesson"><b>শেখা শব্দ</b><h3>' + state.learned.length + '</h3><p>নিজের ডিভাইসে সংরক্ষিত</p></div>' +
      '<div class="lesson"><b>প্রিয় শব্দ</b><h3>' + state.favorites.length + '</h3><p>পুনরায় অনুশীলনের জন্য</p></div>' +
      '<div class="lesson"><b>সেরা কুইজ স্কোর</b><h3>' + state.quizBest + '%</h3><p>অধ্যয়ন দিন: ' + state.studyDays.length + '</p></div>';
  }
  function speakIt(text) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      alert("এই ব্রাউজারে speech synthesis সমর্থিত নয়।");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = "it-IT"; utterance.rate = 0.78;
    window.speechSynthesis.speak(utterance);
  }
  async function init() {
    renderStats();
    const host = $("daily-word"), quiz = $("vocab-quiz");
    if (!host || !quiz) return;
    try {
      const response = await fetch("italian-vocabulary-111.json");
      if (!response.ok) throw new Error("Vocabulary unavailable");
      const data = await response.json();
      const words = Array.isArray(data.words) ? data.words.filter(w => w && w.italian && w.bengali_meaning) : [];
      if (!words.length) throw new Error("No valid vocabulary");
      const day = Math.floor(Date.now() / 86400000);
      const word = words[day % words.length];
      const fav = state.favorites.includes(word.italian);
      host.innerHTML = '<div class="lesson"><b>আজকের শব্দ · Parola del giorno</b><h2>' + esc(word.italian) + '</h2><p><strong>' + esc(word.bengali_meaning) + '</strong></p><p class="muted">' + esc(word.bengali_pronunciation) + ' · ' + esc(word.english_meaning) + '</p><div class="tools"><button class="btn primary" id="daily-audio">🔊 উচ্চারণ শুনুন</button><button class="btn" id="daily-learn">' + (state.learned.includes(word.italian) ? "✓ শেখা হয়েছে" : "শিখেছি") + '</button><button class="btn" id="daily-fav">' + (fav ? "★ প্রিয় থেকে বাদ" : "☆ প্রিয় শব্দ") + '</button></div></div>';
      $("daily-audio").addEventListener("click", () => speakIt(word.italian));
      $("daily-learn").addEventListener("click", () => {
        if (!state.learned.includes(word.italian)) state.learned.push(word.italian);
        markStudy(); save(); $("daily-learn").textContent = "✓ শেখা হয়েছে";
      });
      $("daily-fav").addEventListener("click", () => {
        state.favorites = state.favorites.includes(word.italian) ? state.favorites.filter(x => x !== word.italian) : [...state.favorites, word.italian];
        markStudy(); save();
        $("daily-fav").textContent = state.favorites.includes(word.italian) ? "★ প্রিয় থেকে বাদ" : "☆ প্রিয় শব্দ";
      });
      const pool = words.filter(w => w.bengali_meaning && w.italian);
      let index = 0, score = 0;
      let questions = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(10, pool.length));
      function showQuestion() {
        if (index >= questions.length) {
          const percent = Math.round(score / questions.length * 100);
          state.quizBest = Math.max(state.quizBest, percent); markStudy(); save();
          quiz.innerHTML = '<div class="lesson" role="status"><b>কুইজ শেষ</b><h2>' + score + ' / ' + questions.length + '</h2><p>আপনার স্কোর: ' + percent + '%</p><button class="btn primary" id="quiz-restart">আবার চেষ্টা করুন</button></div>';
          $("quiz-restart").addEventListener("click", () => { index = 0; score = 0; questions = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(10,pool.length)); showQuestion(); });
          return;
        }
        const q = questions[index];
        const distractors = pool.filter(w => w.italian !== q.italian && w.bengali_meaning !== q.bengali_meaning).sort(() => Math.random() - 0.5).slice(0,3);
        const choices = [q, ...distractors].sort(() => Math.random() - 0.5);
        quiz.innerHTML = '<div class="lesson"><b>প্রশ্ন ' + (index+1) + ' / ' + questions.length + '</b><h3>' + esc(q.italian) + '</h3><p>সঠিক বাংলা অর্থ নির্বাচন করুন।</p><div class="practice" id="quiz-options">' + choices.map((c,i) => '<button class="btn" data-answer="' + i + '">' + esc(c.bengali_meaning) + '</button>').join("") + '</div><p id="quiz-feedback" aria-live="polite"></p></div>';
        $("quiz-options").querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => {
          const correct = choices[Number(btn.dataset.answer)].italian === q.italian;
          if (correct) score++;
          $("quiz-feedback").textContent = correct ? "সঠিক উত্তর! Bravissimo!" : "সঠিক উত্তর: " + q.bengali_meaning;
          index++;
          const next = document.createElement("button"); next.className = "btn primary"; next.textContent = index < questions.length ? "পরের প্রশ্ন" : "ফলাফল দেখুন";
          next.addEventListener("click", showQuestion); $("quiz-feedback").after(next);
          $("quiz-options").querySelectorAll("button").forEach(b => b.disabled = true);
        }, { once:true }));
      }
      showQuestion();
    } catch {
      host.textContent = "আজকের শব্দ লোড করা যায়নি। সংযোগ পরীক্ষা করে Refresh করুন।";
      quiz.textContent = "কুইজ লোড করা যায়নি।";
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})();