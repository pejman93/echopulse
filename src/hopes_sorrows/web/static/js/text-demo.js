/** Local, no-key showcase flow for EchoPulse. */
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('text-demo-form');
    const input = document.getElementById('text-demo-input');
    const submit = document.getElementById('text-demo-submit');
    const modeStatus = document.getElementById('analysis-mode-status');
    const recordButton = document.getElementById('record-button');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let useBrowserVoice = Boolean(SpeechRecognition);
    let recognition = null;
    let recognitionActive = false;
    let transcript = '';

    if (!form || !input || !submit || !modeStatus) return;

    document.querySelectorAll('[data-sample]').forEach((button) => {
        button.addEventListener('click', () => {
            input.value = button.dataset.sample || '';
            input.focus();
        });
    });

    fetch('/api/status')
        .then((response) => response.json())
        .then((status) => {
            if (status.voice_analysis) {
                useBrowserVoice = false;
                modeStatus.textContent = 'Voice and local demo modes are ready.';
                return;
            }
            if (SpeechRecognition && recordButton) {
                useBrowserVoice = true;
                modeStatus.textContent = 'Browser voice demo and typed local demo are ready.';
                recordButton.title = 'Speak using the browser voice demo';
            } else if (recordButton) {
                modeStatus.textContent = 'Typed demo is ready. This browser needs AssemblyAI for voice mode.';
                recordButton.disabled = true;
                recordButton.title = 'Voice mode needs an AssemblyAI API key';
                recordButton.setAttribute('aria-label', 'Voice mode unavailable: AssemblyAI API key required');
            }
        })
        .catch(() => {
            modeStatus.textContent = 'Local demo is ready.';
        });

    if (recordButton && SpeechRecognition) {
        recordButton.addEventListener('click', (event) => {
            if (!useBrowserVoice) return;

            // The original recorder uploads audio to AssemblyAI. In no-key
            // mode, handle this click before that listener sees it.
            event.preventDefault();
            event.stopImmediatePropagation();

            if (recognitionActive && recognition) {
                recognition.stop();
                return;
            }

            transcript = '';
            recognition = new SpeechRecognition();
            recognition.lang = document.documentElement.lang || 'en-US';
            recognition.continuous = true;
            recognition.interimResults = true;

            recognition.onstart = () => {
                recognitionActive = true;
                recordButton.classList.add('recording');
                modeStatus.textContent = 'Listening… click the microphone again when you are finished.';
            };

            recognition.onresult = (resultEvent) => {
                let interim = '';
                for (let index = resultEvent.resultIndex; index < resultEvent.results.length; index += 1) {
                    const words = resultEvent.results[index][0].transcript;
                    if (resultEvent.results[index].isFinal) transcript += `${words} `;
                    else interim += words;
                }
                input.value = `${transcript}${interim}`.trim();
            };

            recognition.onerror = (errorEvent) => {
                const denied = errorEvent.error === 'not-allowed' || errorEvent.error === 'service-not-allowed';
                modeStatus.textContent = denied
                    ? 'Microphone permission was denied. You can still type a reflection.'
                    : 'Voice recognition stopped. You can retry or type a reflection.';
            };

            recognition.onend = () => {
                recognitionActive = false;
                recordButton.classList.remove('recording');
                if (input.value.trim().length >= 3) {
                    modeStatus.textContent = 'Voice captured. Analyzing the transcript…';
                    form.requestSubmit();
                }
            };

            recognition.start();
        }, true);
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const text = input.value.trim();
        if (text.length < 3) {
            modeStatus.textContent = 'Please write a little more first.';
            input.focus();
            return;
        }

        submit.disabled = true;
        submit.textContent = 'Analyzing…';
        modeStatus.textContent = 'Reading the emotional language in your reflection…';

        try {
            const response = await fetch('/api/analyze_text', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({text}),
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Analysis failed');
            }

            const app = window.hopesSorrowsApp;
            if (app && typeof app.handleAnalysisComplete === 'function') {
                app.handleAnalysisComplete({
                    blobs: result.blobs,
                    processing_summary: {processed: result.blobs.length},
                    session_id: app.sessionId,
                });
            }
            input.value = '';
            modeStatus.textContent = 'Emotion added to the landscape using local demo analysis.';
        } catch (error) {
            modeStatus.textContent = error.message || 'Could not analyze that reflection.';
        } finally {
            submit.disabled = false;
            submit.textContent = 'Create emotion blob';
        }
    });
});
