document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-practice-list]').forEach(practiceList => {
        const section = practiceList.closest('.practice-section');
        if (!section) {
            return;
        }

        const lists = Array.from(document.querySelectorAll('.practice-problems'), list => ({
            list,
            cards: Array.from(list.querySelectorAll('.problem-card'))
        }));
        const seenQuestions = new Set();

        lists.forEach(({ list, cards }) => {
            cards.forEach(card => {
                const heading = card.querySelector('h3');
                const question = heading && heading.nextElementSibling;
                const key = (question ? question.textContent : '')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .toLowerCase();

                if (key && seenQuestions.has(key)) {
                    card.remove();
                } else {
                    if (key) {
                        seenQuestions.add(key);
                    }
                    if (list !== practiceList) {
                        practiceList.appendChild(card);
                    }
                }
            });

            if (list !== practiceList) {
                const oldSection = list.closest('.practice-section');
                if (oldSection && oldSection !== section) {
                    const existingLinks = new Set(
                        Array.from(section.querySelectorAll('.cta-box a[href]'), link => link.getAttribute('href'))
                    );
                    oldSection.querySelectorAll('.cta-box').forEach(cta => {
                        const link = cta.querySelector('a[href]');
                        const href = link && link.getAttribute('href');
                        if (href && !existingLinks.has(href)) {
                            section.appendChild(cta);
                            existingLinks.add(href);
                        } else {
                            cta.remove();
                        }
                    });
                    oldSection.remove();
                } else {
                    list.remove();
                }
            }
        });

        const beforeSelector = practiceList.dataset.practiceBefore;
        if (beforeSelector) {
            const target = document.querySelector(beforeSelector);
            if (target) {
                target.before(section);
            } else {
                console.error(`Practice pagination could not find ${beforeSelector}.`);
            }
        }

        const cards = Array.from(practiceList.querySelectorAll('.problem-card'));
        cards.forEach((card, index) => {
            const heading = card.querySelector('h3');
            if (heading) {
                heading.textContent = `Question ${index + 1}`;
            }
        });
        const pageSize = Number(practiceList.dataset.pageSize);

        if (cards.length === 0) {
            return;
        }

        if (!Number.isInteger(pageSize) || pageSize < 1) {
            console.error('Practice pagination requires a positive integer data-page-size.');
            return;
        }

        if (!section.querySelector('[data-practice-status]')) {
            const progress = document.createElement('div');
            progress.className = 'practice-progress';
            progress.innerHTML = '<div class="practice-progress-copy"><span class="practice-progress-title">Your practice journey</span><span data-practice-status aria-live="polite"></span></div><div class="practice-progress-track" role="progressbar" aria-label="Progress through the practice questions" aria-valuemin="0"><span data-practice-progress></span></div>';
            section.insertBefore(progress, practiceList);
        }

        let controls = Array.from(section.querySelectorAll('[data-practice-pagination]'));
        if (controls.length === 0) {
            const topControl = document.createElement('nav');
            topControl.className = 'practice-pagination';
            topControl.dataset.practicePagination = '';
            topControl.setAttribute('aria-label', 'Practice question pages');
            const bottomControl = topControl.cloneNode(false);
            practiceList.before(topControl);
            practiceList.after(bottomControl);
            controls = [topControl, bottomControl];
        } else if (controls.length === 1) {
            const bottomControl = controls[0].cloneNode(false);
            practiceList.after(bottomControl);
            controls.push(bottomControl);
        }

        const status = section.querySelector('[data-practice-status]');
        const progressTrack = section.querySelector('.practice-progress-track');
        const progressFill = section.querySelector('[data-practice-progress]');

        const pageCount = Math.ceil(cards.length / pageSize);
        const visiblePageCount = 5;
        let currentPage = 0;

        function createButton(label, pageIndex, ariaLabel) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = label;
            button.setAttribute('aria-label', ariaLabel);
            button.dataset.pageIndex = pageIndex;
            return button;
        }

        controls.forEach(control => {
            const previous = createButton('Previous', 0, 'Previous questions');
            const pageNumbers = document.createElement('div');
            pageNumbers.className = 'practice-page-numbers';
            const next = createButton('Next', 0, 'Next questions');
            control.append(previous, pageNumbers, next);
            control.addEventListener('click', event => {
                const button = event.target.closest('button[data-page-index]');
                if (!button || button.disabled) {
                    return;
                }

                currentPage = Number(button.dataset.pageIndex);
                showPage();
                practiceList.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });

        function showPage() {
            const firstIndex = currentPage * pageSize;
            const lastIndex = Math.min(firstIndex + pageSize, cards.length);
            const firstPage = Math.max(
                0,
                Math.min(currentPage - Math.floor(visiblePageCount / 2), pageCount - visiblePageCount)
            );
            const lastPage = Math.min(firstPage + visiblePageCount, pageCount);

            cards.forEach((card, index) => {
                card.hidden = index < firstIndex || index >= lastIndex;
            });

            controls.forEach(control => {
                const pageNumbers = control.querySelector('.practice-page-numbers');
                pageNumbers.replaceChildren();

                for (let pageIndex = firstPage; pageIndex < lastPage; pageIndex += 1) {
                    const firstQuestion = pageIndex * pageSize + 1;
                    const lastQuestion = Math.min((pageIndex + 1) * pageSize, cards.length);
                    pageNumbers.appendChild(
                        createButton(
                            String(pageIndex + 1),
                            pageIndex,
                            `Show questions ${firstQuestion} to ${lastQuestion}`
                        )
                    );
                }
            });

            status.textContent = `Questions ${firstIndex + 1}-${lastIndex} of ${cards.length}`;
            progressTrack.setAttribute('aria-valuemax', cards.length);
            progressTrack.setAttribute('aria-valuenow', lastIndex);
            progressFill.style.width = `${(lastIndex / cards.length) * 100}%`;

            controls.forEach(control => {
                control.querySelectorAll('button[data-page-index]').forEach(button => {
                    const pageIndex = Number(button.dataset.pageIndex);
                    const isPageButton = button.parentElement.classList.contains('practice-page-numbers');

                    if (isPageButton && pageIndex === currentPage) {
                        button.setAttribute('aria-current', 'page');
                    } else {
                        button.removeAttribute('aria-current');
                    }

                    if (button.getAttribute('aria-label') === 'Previous questions') {
                        button.disabled = currentPage === 0;
                        button.dataset.pageIndex = Math.max(0, currentPage - 1);
                    } else if (button.getAttribute('aria-label') === 'Next questions') {
                        button.disabled = currentPage === pageCount - 1;
                        button.dataset.pageIndex = Math.min(pageCount - 1, currentPage + 1);
                    }
                });
            });
        }

        showPage();
    });
});
