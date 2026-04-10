"use strict";

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js');
    });
}

// --- MODEL ---
class QuizModel {
    constructor() {
        this.questions = [];
        this.currentIdx = 0;
        this.score = 0;
        this.history = [];
        this.proxyUrl = "proxy.php";
        
        // Переменные для режима повторения/Variablen für den Wiederholungsmodus
        this.isRetryMode = false;
        this.originalScore = 0;
        this.originalTotal = 0;
    }

    async loadLocal(category) {
        const res = await fetch("questions.json");
        const data = await res.json();
        this.questions = this.shuffle([...data[category]]).map(q => ({
            id: null, a: q.a, options: q.l, correctAnswer: String(q.l[0]).trim(), isExternal: false
        }));
        this.resetState();
    }

    async loadExternal() {
        const res = await fetch(`${this.proxyUrl}?endpoint=quizzes`);
        if (!res.ok) throw new Error(`Server Error: ${res.status}`);
        const data = await res.json();
        const questionsArray = data.content ? data.content : data;
        this.questions = questionsArray.map(q => ({
            id: q.id, a: q.title + ": " + q.text, options: q.options, isExternal: true
        }));
        this.resetState();
    }

    resetState() {
        this.currentIdx = 0;
        this.score = 0;
        this.history = [];
        this.isRetryMode = false;
    }

    // Подготовка списка вопросов с ошибками/Erstellung einer Liste von Fragen mit Fehlern
    setupRetry() {
        this.isRetryMode = true;
        const wrongQuestions = this.history.filter(h => !h.isCorrect).map(h => h.question);
        this.questions = this.questions.filter(q => wrongQuestions.includes(q.a));
        this.currentIdx = 0;
    }

    shuffle(array) { return array.sort(() => Math.random() - 0.5); }

    async checkAnswer(selectedOption, originalIndex) {
        const q = this.questions[this.currentIdx];
        if (q.isExternal) {
            try {
                const response = await fetch(`${this.proxyUrl}?endpoint=quizzes/${q.id}/solve`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([originalIndex])
                });
                const result = await response.json(); return result.success === true || result === true;
            } catch (error) { return false; }
        } else {
            return selectedOption.trim() === q.correctAnswer;
        }
    }

    async saveHighScore(category, score) {
        try { await fetch('highscore.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category: category, score: score }) }); } catch (error) {}
    }

    async getHighScore(category) {
        try { const response = await fetch(`highscore.php?category=${category}`); const data = await response.json(); return data.highscore || 0; } catch (error) { return 0; }
    }
}

// --- VIEW ---
class QuizView {
    constructor() {
        this.elements = {
            startBtn: document.getElementById("startBtn"), exitBtn: document.getElementById("exitBtn"),
            category: document.getElementById("category"), highscoreText: document.getElementById("highscoreText"),
            quizDiv: document.getElementById("quiz"), setupDiv: document.getElementById("setup"),
            question: document.getElementById("question"), answers: document.getElementById("answers"),
            progress: document.getElementById("progress"), counter: document.getElementById("counter"),
            result: document.getElementById("result"), statsContainer: document.getElementById("stats-container"),
            
            // Новые элементы/Neue Elemente
            themeToggle: document.getElementById("themeToggle"),
            timerDisplay: document.getElementById("timerDisplay"),
            retryPrompt: document.getElementById("retryPrompt"),
            retryText: document.getElementById("retryText"),
            btnRetry: document.getElementById("btnRetry"),
            btnFinish: document.getElementById("btnFinish")
        };

        // Логика темной темы (сохраняется в памяти браузера)/Logik des dunklen Designs (im Browserspeicher gespeichert)
        if (localStorage.getItem("theme") === "dark") {
            document.body.classList.add("dark-theme");
            this.elements.themeToggle.innerText = "☀️";
        }
        this.elements.themeToggle.onclick = () => {
            document.body.classList.toggle("dark-theme");
            const isDark = document.body.classList.contains("dark-theme");
            localStorage.setItem("theme", isDark ? "dark" : "light");
            this.elements.themeToggle.innerText = isDark ? "☀️" : "🌙";
        };

        // ... ( логика темной темы)/(Logik des dunklen Designs) ...

       
        
        // Проверяем статус при загрузке/Statusprüfung während des Ladevorgangs
        if (!navigator.onLine) {
            this.offlineBanner.classList.add("show");
        }

        // Слушаем изменения сети в реальном времени/Netzwerkänderungen in Echtzeit abhören
        window.addEventListener('offline', () => {
            this.offlineBanner.classList.add("show");
        });

        window.addEventListener('online', () => {
            this.offlineBanner.classList.remove("show");
        });

    }

    updateHighscoreDisplay(score) {
        this.elements.highscoreText.style.display = "block";
        this.elements.highscoreText.innerText = `🏆 Bisheriger Rekord: ${score}`;
    }

    bindCategoryChange(handler) { this.elements.category.addEventListener("change", (e) => handler(e.target.value)); }
    bindExitQuiz(handler) { this.elements.exitBtn.addEventListener("click", handler); }
    
    showSetup() {
        this.elements.quizDiv.style.display = "none";
        this.elements.retryPrompt.style.display = "none";
        this.elements.setupDiv.style.display = "block";
    }
    
    clearStats() { this.elements.statsContainer.innerHTML = ""; }

    // Обновление таймера/Timer-Aktualisierung
    updateTimer(seconds) {
        this.elements.timerDisplay.innerText = `⏳ ${seconds}`;
        const isDark = document.body.classList.contains("dark-theme");
        this.elements.timerDisplay.style.color = seconds <= 5 ? "#ef4444" : (isDark ? "#e0e0e0" : "#334155");
    }

    // Показ экрана с предложением повторить ошибки/Anzeige eines Bildschirms zum Wiederholen von Fehlern
    showRetryPrompt(mistakeCount, onRetry, onFinish) {
        this.elements.quizDiv.style.display = "none";
        this.elements.retryPrompt.style.display = "block";
        this.elements.retryText.innerText = `Du hast ${mistakeCount} Frage(n) falsch beantwortet. Möchtest du sie noch einmal üben?`;
        
        this.elements.btnRetry.onclick = () => { this.elements.retryPrompt.style.display = "none"; onRetry(); };
        this.elements.btnFinish.onclick = () => { this.elements.retryPrompt.style.display = "none"; onFinish(); };
    }

    // Подсветка правильного ответа, если время вышло/Hervorhebung der richtigen Antwort, wenn die Zeit abgelaufen ist
    highlightCorrectAnswer(correctText) {
        Array.from(this.elements.answers.children).forEach(b => {
            if (b.innerText === correctText || b.textContent === correctText) {
                b.style.border = "3px solid #10b981";
                b.style.boxShadow = "0 0 15px rgba(16, 185, 129, 0.4)";
            }
        });
    }

    renderQuestion(q, category, index, total, onAnswer) {
        this.elements.setupDiv.style.display = "none";
        this.elements.result.innerText = "";
        this.elements.quizDiv.style.display = "block";
        this.elements.quizDiv.classList.remove("fade-in");
        void this.elements.quizDiv.offsetWidth; 
        this.elements.quizDiv.classList.add("fade-in");

        this.elements.counter.innerText = `Frage ${index + 1} / ${total}`;
        this.elements.progress.value = (index / total) * 100;
        
        this.elements.question.innerHTML = "";
        if (category === "mathe") katex.render(q.a, this.elements.question, { throwOnError: false });
        else if (category === "noten") this.drawNote(q.a);
        else this.elements.question.innerText = q.a;

        this.elements.answers.innerHTML = "";
        let answersToRender = q.isExternal ? [...q.options] : [...q.options].sort(() => Math.random() - 0.5);
        
        answersToRender.forEach(alt => {
            const btn = document.createElement("button");
            btn.style.background = "#f1f5f9"; btn.style.color = "#334155"; btn.style.border = "2px solid #e2e8f0";
            if (category === "mathe") katex.render(alt, btn, { throwOnError: false }); else btn.innerText = alt;
            
            btn.onclick = async (e) => {
                Array.from(this.elements.answers.children).forEach(b => { b.disabled = true; b.style.cursor = "not-allowed"; });
                const isCorrect = await onAnswer(alt, q.options.indexOf(alt));
                
                if (isCorrect !== undefined) {
                    e.target.style.background = isCorrect ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)";
                    e.target.style.color = "white"; e.target.style.border = "none";
                }
            };
            this.elements.answers.appendChild(btn);
        });
    }

    drawNote(noteKey) {
        const VF = Vex.Flow; const div = this.elements.question; div.innerHTML = ""; 
        const renderer = new VF.Renderer(div, VF.Renderer.Backends.SVG); renderer.resize(250, 150);
        const context = renderer.getContext(); const stave = new VF.Stave(10, 40, 230); stave.addClef("treble").setContext(context).draw();
        const formattedKey = noteKey.toLowerCase().replace(/(\d)/, '/$1');
        const note = new VF.StaveNote({ keys: [formattedKey], duration: "q" });
        VF.Formatter.FormatAndDraw(context, stave, [note]);
    }

    showFinal(score, total, history, category) {
        this.showSetup();
        let emoji = score === total ? "🌟" : score >= total/2 ? "👍" : "📚";
        this.elements.result.innerText = `${emoji} Ergebnis: ${score} von ${total}`;
        this.elements.progress.value = 100;
        this.elements.statsContainer.innerHTML = `<div class="stats-header"><span class="stat-title" style="margin:0;">📊 Deine Statistik</span><button id="closeStatsBtn" class="close-stats-btn">Verbergen ✕</button></div>`;
        document.getElementById("closeStatsBtn").onclick = () => this.clearStats();

        history.forEach((h, i) => {
            const item = document.createElement("div"); item.className = `stat-item ${h.isCorrect ? 'stat-correct' : 'stat-wrong'}`;
            let qText = h.question; let sText = h.selected; let cText = h.correctAnswer;
            if (category === "mathe") {
                try {
                    qText = katex.renderToString(qText, {throwOnError: false});
                    sText = katex.renderToString(sText, {throwOnError: false});
                    if (!h.isCorrect && !h.isExternal) cText = katex.renderToString(cText, {throwOnError: false});
                } catch(e) {}
            }
            let answerHtml = h.isCorrect ? `✅ Antwort: <b>${sText}</b>` : `❌ Antwort: <b>${sText}</b><br>💡 Richtig: <b>${cText}</b>`;
            item.innerHTML = `<div class="stat-q">${i + 1}. ${qText}</div><div class="stat-ans">${answerHtml}</div>`;
            this.elements.statsContainer.appendChild(item);
        });
    }
}

// --- PRESENTER ---
class QuizPresenter {
    constructor(model, view) {
        this.model = model; this.view = view;
        this.timerInterval = null; // Переменная для таймера/Variable für den Timer
        this.view.elements.startBtn.onclick = () => this.start();
        this.view.bindCategoryChange((category) => this.updateHighScoreDisplay(category));
        this.view.bindExitQuiz(() => this.handleExit());
        this.updateHighScoreDisplay(this.view.elements.category.value);
    }

    async updateHighScoreDisplay(category) {
        const highscore = await this.model.getHighScore(category); 
        this.view.updateHighscoreDisplay(highscore);
    }

    handleExit() {
        clearInterval(this.timerInterval);
        this.model.resetState();
        this.view.clearStats(); 
        this.view.showSetup();
    }

    async start() {
        const cat = this.view.elements.category.value;
        this.view.clearStats(); 
        try {
            if (cat === "api") await this.model.loadExternal(); else await this.model.loadLocal(cat);
            this.next();
        } catch (err) { alert("Fehler beim Laden."); }
    }

    async next() {
        clearInterval(this.timerInterval); // Очищаем старый таймер перед новым вопросом/Wir löschen den alten Timer vor der nächsten Frage

        if (this.model.currentIdx < this.model.questions.length) {
            let timeLeft = 15; // 15 секунд на вопрос/15 Sekunden pro Frage
            this.view.updateTimer(timeLeft);
            
            let isAnswered = false;

            // Эта функция вызовется либо по клику, либо когда выйдет время/Diese Funktion wird entweder durch einen Klick oder nach Ablauf der Zeit aufgerufen
            const handleAnswer = async (selectedOption, originalIndex) => {
                if (isAnswered) return;
                isAnswered = true;
                clearInterval(this.timerInterval);

                const isCorrect = selectedOption !== null ? await this.model.checkAnswer(selectedOption, originalIndex) : false;
                const q = this.model.questions[this.model.currentIdx];
                
                // Если время вышло - подсвечиваем правильный ответ/Wenn die Zeit abgelaufen ist, wird die richtige Antwort hervorgehoben
                if (selectedOption === null && !q.isExternal) {
                    this.view.highlightCorrectAnswer(q.correctAnswer);
                }

                if (!this.model.isRetryMode) {
                    this.model.history.push({
                        question: q.a,
                        selected: selectedOption || "⏱️ Zeit abgelaufen",
                        isCorrect: isCorrect,
                        correctAnswer: q.isExternal ? "Unbekannt (Server-Geheimnis)" : q.correctAnswer,
                        isExternal: q.isExternal
                    });
                    if (isCorrect) this.model.score++;
                }

                setTimeout(() => { this.model.currentIdx++; this.next(); }, 1200);
                return isCorrect;
            };

            // Запускаем таймер/Timer starten
            this.timerInterval = setInterval(() => {
                timeLeft--;
                this.view.updateTimer(timeLeft);
                if (timeLeft <= 0) handleAnswer(null, -1); // Автоматический провал/Automatisches Durchfallen
            }, 1000);

            this.view.renderQuestion(
                this.model.questions[this.model.currentIdx],
                this.view.elements.category.value,
                this.model.currentIdx,
                this.model.questions.length,
                handleAnswer
            );
        } else {
            // КОНЕЦ ТЕСТА/TESTENDE
            if (!this.model.isRetryMode) {
                // Запоминаем оригинальные результаты/Originalergebnisse speichern
                this.model.originalScore = this.model.score;
                this.model.originalTotal = this.model.questions.length;
                
                // Ищем ошибки/Fehler suchen
                const mistakes = this.model.history.filter(h => !h.isCorrect);
                if (mistakes.length > 0) {
                    // Показываем экран-предложение/Angebotsbildschirm anzeigen
                    this.view.showRetryPrompt(mistakes.length, 
                        () => { this.model.setupRetry(); this.next(); }, // Согласился/Zugestimmt
                        () => this.finishQuiz() // Отказался/Abgelehnt
                    );
                    return;
                }
            }
            // Если ошибок нет или это уже конец повторения/Wenn keine Fehler vorhanden sind oder die Wiederholung bereits beendet ist
            this.finishQuiz();
        }
    }

    async finishQuiz() {
        const currentCat = this.view.elements.category.value;
        // Сохраняем рекорд только за первый проход/Rekord nur beim ersten Durchlauf speichern
        if (!this.model.isRetryMode) await this.model.saveHighScore(currentCat, this.model.originalScore);
        
        // Показываем стату оригинального теста /Statistiken des Originaltests anzeigen
        this.view.showFinal(this.model.originalScore, this.model.originalTotal, this.model.history, currentCat);
        this.updateHighScoreDisplay(currentCat); 
    }
}

const app = new QuizPresenter(new QuizModel(), new QuizView());