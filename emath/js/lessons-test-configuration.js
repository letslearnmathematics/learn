// BECE Test General JavaScript
document.addEventListener('DOMContentLoaded', function () {
    // Initialize test variables
    const questionBank = [];
    const questionElements = document.querySelectorAll('#question-bank .question');
    
    // Convert HTML questions to question bank format
    questionElements.forEach(questionEl => {
        const question = {
            question: questionEl.querySelector('.question-text').innerHTML,
            options: [],
            solutionVideo: questionEl.dataset.solution
        };
        
        const options = questionEl.querySelectorAll('.option');
        options.forEach(optionEl => {
            question.options.push({
                text: optionEl.innerHTML,
                correct: optionEl.dataset.correct === 'true'
            });
        });
        
        questionBank.push(question);
    });

    const totalQuestions = questionBank.length;
    const testDuration = 60 * 60; // 60 minutes in seconds
    let timeLeft = testDuration;
    let timerInterval;
    let currentQuestion = 0;
    let userAnswers = new Array(totalQuestions).fill(null);
    let testSubmitted = false;

    // DOM Elements
    const testContent = document.getElementById('test-content');
    const resultsSection = document.getElementById('results-section');
    const resultsContent = document.getElementById('results-content');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const submitBtn = document.getElementById('submit-btn');
    const reviewBtn = document.getElementById('review-btn');
    const questionCounter = document.getElementById('question-counter');
    const timerDisplay = document.getElementById('timer-display');
    const testWarning = document.getElementById('test-warning');
    const scoreDisplay = document.getElementById('score-display');
    const progressFill = document.querySelector('.progress-fill');
    const testContainer = document.querySelector('.test-container');

    // Wait for MathJax to be ready before showing content
    function waitForMathJax() {
        if (typeof MathJax !== 'undefined' && typeof MathJax.typesetPromise === 'function') {
            // MathJax is ready, show welcome screen
            showWelcomeScreen();
        } else {
            // MathJax not ready yet, try again after a short delay
            setTimeout(waitForMathJax, 100);
        }
    }

    // Show welcome screen initially
    function showWelcomeScreen() {
        testContent.innerHTML = `
            <div class="welcome-screen">
                <div class="welcome-card">
                    <h2><i class="fas fa-graduation-cap"></i> 100 Questions/hr Challenge.</h2>
                    <div class="test-info">
                        <p><i class="fas fa-list-ol"></i> <strong>${totalQuestions} questions</strong> in total.</p>
                        <p><i class="fas fa-clock"></i> <strong>60 minutes</strong> time limit</p>
                        <p><i class="fas fa-check-circle"></i> Multiple choice format</p>
                    </div>
                    <div class="instructions">
                        <h3>Instructions:</h3>
                        <ol>
                            <li>Read each question carefully before answering</li>
                            <li>You can navigate between questions using Previous/Next buttons</li>
                            <li>The timer will automatically submit your test when time is up</li>
                            <li>You can submit at any time using the Submit button</li>
                        </ol>
                    </div>
                    <button id="start-test-btn" class="start-test-btn">
                        <i class="fas fa-play"></i> Begin Test
                    </button>
                </div>
            </div>
        `;

        // Render MathJax for any static content in welcome screen
        if (typeof MathJax !== 'undefined' && typeof MathJax.typesetPromise === 'function') {
            MathJax.typesetPromise().catch(err => console.log('MathJax welcome screen typeset error:', err));
        }

        document.getElementById('start-test-btn').addEventListener('click', initTest);
    }

    function initTest() {
        testContent.innerHTML = '';
        loadQuestion(currentQuestion);
        startTimer();

        // Set up event listeners
        prevBtn.addEventListener('click', goToPreviousQuestion);
        nextBtn.addEventListener('click', goToNextQuestion);
        submitBtn.addEventListener('click', submitTest);
        reviewBtn.addEventListener('click', restartTest);
    }

    function loadQuestion(index) {
        if (index < 0 || index >= questionBank.length) return;

        currentQuestion = index;
        updateQuestionCounter();
        
        const question = questionBank[index];
        let optionsHTML = '';

        question.options.forEach((option, i) => {
            const optionLetter = String.fromCharCode(65 + i);
            const isSelected = userAnswers[index] === i;
            const selectedClass = isSelected ? 'selected' : '';
            optionsHTML += `
                <div class="option ${selectedClass}" data-index="${i}">
                    <span class="option-letter">${optionLetter}.</span>
                    <span class="option-text">${option.text}</span>
                </div>
            `;
        });

        testContent.innerHTML = `
            <div class="question-card active">
                <div class="question-text">${question.question}</div>
                <div class="options-container">${optionsHTML}</div>
            </div>
        `;

        // Add click event to options
        document.querySelectorAll('.option').forEach(option => {
            option.addEventListener('click', function() {
                if (testSubmitted) return;
                const selectedIndex = parseInt(this.dataset.index);
                userAnswers[currentQuestion] = selectedIndex;
                document.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
                this.classList.add('selected');
            });
        });

        // Update MathJax rendering with error handling
        renderMathJax();
    }

    function renderMathJax() {
        if (typeof MathJax !== 'undefined' && typeof MathJax.typesetPromise === 'function') {
            MathJax.typesetPromise()
                .then(() => console.log('MathJax rendering complete for question', currentQuestion + 1))
                .catch(err => console.error('MathJax rendering error:', err));
        } else {
            console.warn('MathJax not loaded yet, retrying...');
            // If MathJax isn't loaded, try again after a short delay
            setTimeout(renderMathJax, 100);
        }
    }

    function updateQuestionCounter() {
        questionCounter.textContent = `Question ${currentQuestion + 1} of ${totalQuestions}`;
        prevBtn.disabled = currentQuestion === 0;
        nextBtn.disabled = currentQuestion === totalQuestions - 1;
    }

    function goToPreviousQuestion() {
        if (currentQuestion > 0) {
            loadQuestion(currentQuestion - 1);
        }
    }

    function goToNextQuestion() {
        if (currentQuestion < totalQuestions - 1) {
            loadQuestion(currentQuestion + 1);
        }
    }

    function startTimer() {
        clearInterval(timerInterval);
        updateTimerDisplay();
        timerInterval = setInterval(updateTimer, 1000);
    }

    function updateTimer() {
        timeLeft--;
        updateTimerDisplay();
        
        if (timeLeft <= 300 && timeLeft > 60) { // 5 minutes left
            timerDisplay.classList.add('timer-warning');
            testWarning.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Time is running out! Only 5 minutes remaining.';
            testWarning.style.display = 'block';
        }
        
        if (timeLeft <= 60) { // 1 minute left
            timerDisplay.classList.add('timer-critical');
            testWarning.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Hurry! Less than 1 minute remaining!';
            testWarning.style.display = 'block';
        }
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            submitTest();
        }
    }

    function updateTimerDisplay() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        const progressPercentage = (timeLeft / testDuration) * 100;
        progressFill.style.width = `${progressPercentage}%`;
        
        // Update progress bar color based on time left
        if (progressPercentage <= 20) {
            progressFill.style.backgroundColor = '#ff4444';
        } else if (progressPercentage <= 50) {
            progressFill.style.backgroundColor = '#ffbb33';
        } else {
            progressFill.style.backgroundColor = '#00C851';
        }
    }

    function submitTest() {
        if (testSubmitted) return;
        clearInterval(timerInterval);
        testSubmitted = true;

        // Calculate score
        let score = 0;
        for (let i = 0; i < totalQuestions; i++) {
            if (userAnswers[i] !== null && questionBank[i].options[userAnswers[i]].correct) {
                score++;
            }
        }

        // Display results
        scoreDisplay.textContent = `You scored ${score} out of ${totalQuestions}`;
        showResults(score);
        testContainer.style.display = 'none';
        resultsSection.style.display = 'block';
    }

    function showResults(score) {
        const answeredCount = userAnswers.filter(answer => answer !== null).length;
        const incorrectCount = answeredCount - score;
        const unansweredCount = totalQuestions - answeredCount;
        const percentage = totalQuestions ? Math.round((score / totalQuestions) * 100) : 0;
        const resultsHeading = resultsSection.querySelector('.test-instructions h3');

        if (resultsHeading) resultsHeading.textContent = 'Test complete';
        resultsSection.querySelector('.test-instructions').classList.add('results-score-banner');
        scoreDisplay.textContent = `${score} out of ${totalQuestions} (${percentage}%)`;
        reviewBtn.textContent = 'Retake Test';
        reviewBtn.parentElement.classList.add('results-actions');

        resultsContent.innerHTML = `
            <section class="test-results-overview" aria-label="Test result summary">
                <p class="results-kicker">Performance summary</p>
                <p class="results-overview-text">Your answers have been marked. Review the solutions at your own pace.</p>
                <div class="results-metrics">
                    <div class="results-metric results-metric-correct">
                        <strong>${score}</strong>
                        <span>Correct</span>
                    </div>
                    <div class="results-metric results-metric-incorrect">
                        <strong>${incorrectCount}</strong>
                        <span>Incorrect</span>
                    </div>
                    <div class="results-metric results-metric-unanswered">
                        <strong>${unansweredCount}</strong>
                        <span>Unanswered</span>
                    </div>
                </div>
                <button class="view-solutions-btn" type="button">
                    <i class="fas fa-lightbulb" aria-hidden="true"></i> View Solutions
                </button>
            </section>
        `;

        resultsContent.querySelector('.view-solutions-btn').addEventListener('click', () => showSolutionReview(0, score));
        renderMathJax();
    }

    function showSolutionReview(index, score) {
        const question = questionBank[index];
        const userAnswer = userAnswers[index];
        const correctAnswerIndex = question.options.findIndex(option => option.correct);
        const correctAnswerLetter = correctAnswerIndex >= 0 ? String.fromCharCode(65 + correctAnswerIndex) : 'N/A';
        const correctAnswer = correctAnswerIndex >= 0 ? question.options[correctAnswerIndex].text : 'Not available';
        const isCorrect = userAnswer !== null && question.options[userAnswer].correct;
        const videoURL = (question.solutionVideo || '').trim();
        const hasVideo = /^https:\/\/[^\s"'<>]+$/i.test(videoURL) && !/\/embed\/example\d*(?:[?#]|$)/i.test(videoURL);

        resultsContent.innerHTML = `
            <article class="solution-review">
                <header class="solution-review-header">
                    <div>
                        <p class="results-kicker">Solution review</p>
                        <h2>Question ${index + 1} of ${totalQuestions}</h2>
                    </div>
                    <span class="review-status ${userAnswer === null ? 'unanswered' : isCorrect ? 'correct' : 'incorrect'}">
                        ${userAnswer === null ? 'Not answered' : isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                </header>
                <div class="question-preview">${question.question}</div>
                <div class="review-answer">
                    <strong>Your answer</strong>
                    <div>${userAnswer !== null ? `${String.fromCharCode(65 + userAnswer)}. ${question.options[userAnswer].text}` : 'Not answered'}</div>
                </div>
                <div class="solution-content"></div>
                <nav class="solution-review-nav" aria-label="Solution questions">
                    <button class="review-nav-btn solution-previous" type="button" ${index === 0 ? 'disabled' : ''}>Previous</button>
                    <button class="review-back-btn" type="button">Back to Results</button>
                    <button class="review-nav-btn solution-next" type="button" ${index === totalQuestions - 1 ? 'disabled' : ''}>Next</button>
                </nav>
            </article>
        `;

        const solutionContent = resultsContent.querySelector('.solution-content');
        if (hasVideo) {
            const video = document.createElement('div');
            video.className = 'solution-video';

            const iframe = document.createElement('iframe');
            iframe.src = videoURL;
            iframe.title = `Solution video for question ${index + 1}`;
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.loading = 'lazy';
            video.appendChild(iframe);
            solutionContent.appendChild(video);

            const answer = document.createElement('div');
            answer.className = 'review-answer correct-review-answer';
            answer.innerHTML = `<strong>Correct answer (${correctAnswerLetter})</strong><div>${correctAnswer}</div>`;
            solutionContent.appendChild(answer);
        } else {
            const answer = document.createElement('div');
            answer.className = 'solution-answer';
            answer.innerHTML = `<strong>Correct answer (${correctAnswerLetter})</strong><div>${correctAnswer}</div>`;
            solutionContent.appendChild(answer);
        }

        resultsContent.querySelector('.solution-previous').addEventListener('click', () => showSolutionReview(index - 1, score));
        resultsContent.querySelector('.solution-next').addEventListener('click', () => showSolutionReview(index + 1, score));
        resultsContent.querySelector('.review-back-btn').addEventListener('click', () => showResults(score));
        renderMathJax();
    }

    function restartTest() {
        // Reset test variables
        timeLeft = testDuration;
        currentQuestion = 0;
        userAnswers = new Array(totalQuestions).fill(null);
        testSubmitted = false;

        // Reset UI elements
        timerDisplay.textContent = '60:00';
        timerDisplay.className = '';
        progressFill.style.width = '100%';
        progressFill.style.backgroundColor = '#00C851';
        testWarning.style.display = 'none';

        // Show test container and hide results
        testContainer.style.display = 'block';
        resultsSection.style.display = 'none';

        // Reload first question and start timer
        loadQuestion(0);
        startTimer();
    }

    // Start by waiting for MathJax to be ready
    waitForMathJax();
});