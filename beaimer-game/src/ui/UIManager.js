export class UIManager {
    constructor(callbacks) {
        this.callbacks = callbacks;
        this.mainMenu = document.getElementById('main-menu');
        this.settingsMenu = document.getElementById('settings-menu');
        this.metricsModal = document.getElementById('metrics-modal');
        this.pauseMenu = document.getElementById('pause-menu');
        this.statsBar = document.getElementById('game-stats');
        this.header = document.getElementById('game-header');
        this.leaderboardModal = document.getElementById('leaderboard-modal');
        this.nameModal = document.getElementById('name-modal');

        this.init();
    }

    init() {
        // Mode selection
        document.querySelectorAll('.mode-btn[data-mode]').forEach(btn => {
            btn.addEventListener('click', () => this.callbacks.onStart(btn.dataset.mode));
        });

        // Settings
        document.getElementById('open-settings').addEventListener('click', () => {
            const settings = this.callbacks.getSettings();
            this.showSettings(settings.multiplier, settings.volume);
        });

        document.getElementById('speed-multiplier').addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('multiplier-value').textContent = val.toFixed(1);
        });

        document.getElementById('volume-slider').addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            document.getElementById('volume-value').textContent = val;
        });

        document.getElementById('save-settings').addEventListener('click', () => {
            const val = parseFloat(document.getElementById('speed-multiplier').value);
            const vol = parseInt(document.getElementById('volume-slider').value);
            this.callbacks.onSaveSettings(val, vol);
            this.hideSettings();
        });

        // Metrics
        document.getElementById('open-metrics').addEventListener('click', () => {
            this.metricsModal.classList.remove('hidden');
        });

        document.getElementById('close-metrics').addEventListener('click', () => {
            this.metricsModal.classList.add('hidden');
        });

        // Home logo
        const homeLogo = document.getElementById('home-logo');
        if (homeLogo) {
            homeLogo.addEventListener('click', () => this.callbacks.onStop());
        }

        // Pause menu
        document.getElementById('resume-btn').addEventListener('click', () => this.callbacks.onTogglePause());
        document.getElementById('quit-btn').addEventListener('click', () => this.callbacks.onStop());

        // Leaderboard
        document.getElementById('open-leaderboard').addEventListener('click', () => this.callbacks.onShowLeaderboard());
        document.getElementById('close-leaderboard').addEventListener('click', () => this.leaderboardModal.classList.add('hidden'));

        // Name submission
        document.getElementById('submit-score').addEventListener('click', () => {
            const name = document.getElementById('player-name-input').value.trim();
            if (name) {
                this.callbacks.onSubmitScore(name);
                this.nameModal.classList.add('hidden');
            }
        });

        document.getElementById('skip-score').addEventListener('click', () => {
            this.nameModal.classList.add('hidden');
        });
    }

    showSettings(multiplier, volume) {
        this.settingsMenu.classList.remove('hidden');
        document.getElementById('speed-multiplier').value = multiplier;
        document.getElementById('multiplier-value').textContent = multiplier.toFixed(1);
        document.getElementById('volume-slider').value = volume;
        document.getElementById('volume-value').textContent = volume;
    }

    hideSettings() {
        this.settingsMenu.classList.add('hidden');
    }

    showPause(show) {
        this.pauseMenu.classList.toggle('hidden', !show);
        this.header.classList.toggle('hidden', show); // Ocultar header si pausamos
    }

    showMenu(show, results = null) {
        this.mainMenu.classList.toggle('hidden', !show);
        this.header.classList.toggle('hidden', show); // Ocultar header si mostramos menú
        const descriptionEl = document.getElementById('menu-description');
        if (show && results) {
            descriptionEl.innerHTML = `
                <div class="results-container">
                    <span class="results-title">Last Session Results</span>
                    <div class="results-grid">
                        <div class="result-box">Score: <span>${results.hits}</span></div>
                        <div class="result-box">Accuracy: <span>${results.accuracy}%</span></div>
                        <div class="result-box">Time: <span>${results.time}</span></div>
                    </div>
                </div>
            `;
        } else if (show) {
            descriptionEl.textContent = "Select your training program to sharpen your precision.";
        }
    }

    updateStats(data) {
        document.getElementById('hit-count').textContent = data.hits;
        document.getElementById('speed-value').textContent = data.multiplier.toFixed(1) + 'x';
        document.getElementById('accuracy').textContent = data.accuracy + '%';
        document.getElementById('cpm').textContent = data.cpm;

        const missesEl = document.getElementById('miss-count');
        const parent = missesEl.parentElement;

        if (data.modeName === 'Challenge') {
            parent.firstChild.textContent = "Lives:";
            missesEl.textContent = Math.max(0, data.lives);
        } else {
            parent.firstChild.textContent = "Misses:";
            missesEl.textContent = data.misses;
        }

        document.getElementById('game-timer').textContent = data.time;
    }

    closeModals() {
        if (!this.settingsMenu.classList.contains('hidden')) {
            this.settingsMenu.classList.add('hidden');
            return true;
        }
        if (!this.metricsModal.classList.contains('hidden')) {
            this.metricsModal.classList.add('hidden');
            return true;
        }
        if (!this.leaderboardModal.classList.contains('hidden')) {
            this.leaderboardModal.classList.add('hidden');
            return true;
        }
        if (!this.nameModal.classList.contains('hidden')) {
            this.nameModal.classList.add('hidden');
            return true;
        }
        return false;
    }

    showNameEntry(show) {
        this.nameModal.classList.toggle('hidden', !show);
        if (show) {
            document.getElementById('player-name-input').focus();
        }
    }

    renderLeaderboard(data, loading = false) {
        this.leaderboardModal.classList.remove('hidden');
        const loadingEl = document.getElementById('leaderboard-loading');
        const bodyEl = document.getElementById('leaderboard-body');

        // Apply classes to headers for consistency
        const headers = document.querySelectorAll('#leaderboard-table th');
        const classes = ['col-rank', 'col-player', 'col-score', 'col-acc', 'col-time'];
        headers.forEach((th, i) => th.className = classes[i]);

        loadingEl.classList.toggle('hidden', !loading);
        bodyEl.innerHTML = '';

        if (!loading) {
            data.forEach((entry, index) => {
                const row = document.createElement('tr');
                row.className = 'leaderboard-row';
                row.innerHTML = `
                    <td class="leaderboard-cell col-rank"><span class="rank-text">#${index + 1}</span></td>
                    <td class="leaderboard-cell col-player"><span class="player-name">${entry.player_name}</span></td>
                    <td class="leaderboard-cell col-score"><span class="score-cell">${entry.score}</span></td>
                    <td class="leaderboard-cell col-acc">${entry.accuracy}%</td>
                    <td class="leaderboard-cell col-time">${entry.time_elapsed}</td>
                `;
                bodyEl.appendChild(row);
            });
        }
    }
}
