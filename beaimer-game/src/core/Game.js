import { MODES } from '../constants/modes.js';
import { Target } from './Target.js';
import { UIManager } from '../ui/UIManager.js';
import { EffectsManager } from '../ui/Effects.js';
import { AudioController } from '../ui/Audio.js';
import { supabase } from '../lib/supabase.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.targets = [];
        this.score = { hits: 0, misses: 0, totalClicks: 0 };
        this.lives = 3;
        this.active = false;
        this.paused = false;
        this.currentMode = null;
        this.currentMultiplier = 1.0;
        this.lastSpawn = 0;
        this.lastScaling = 0;
        this.lastTime = 0;
        this.gameStartTime = 0;

        this.settings = {
            multiplier: parseFloat(localStorage.getItem('beaimer_multiplier')) || 1.0,
            volume: parseInt(localStorage.getItem('beaimer_volume') || '50')
        };

        AudioController.setVolume(this.settings.volume);

        this.ui = new UIManager({
            onStart: (modeKey) => this.start(modeKey),
            onStop: () => this.stop(),
            onTogglePause: () => this.togglePause(),
            onSaveSettings: (val, vol) => {
                this.settings.multiplier = val;
                this.settings.volume = vol;
                localStorage.setItem('beaimer_multiplier', val);
                localStorage.setItem('beaimer_volume', vol);
                AudioController.setVolume(vol);
            },
            getSettings: () => this.settings,
            onSubmitScore: (name) => this.submitScore(name),
            onShowLeaderboard: () => this.fetchLeaderboard()
        });

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.canvas.addEventListener('mousedown', (e) => this.handleClick(e));

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (!this.ui.closeModals() && this.active) {
                    this.togglePause();
                }
            }
        });

        this.loopBound = this.loop.bind(this);
        requestAnimationFrame(this.loopBound);
    }

    resize() {
        this.canvas.width = 800;
        this.canvas.height = 600;
    }

    start(modeKey) {
        const mode = MODES[modeKey];
        this.currentMode = mode;
        this.currentMultiplier = this.settings.multiplier;
        this.targets = [];
        this.score = { hits: 0, misses: 0, totalClicks: 0 };
        this.lives = 3;
        this.active = true;
        this.paused = false;
        this.lastSpawn = 0;
        this.lastScaling = 0;
        this.lastTime = performance.now();
        this.gameStartTime = performance.now();

        this.ui.showMenu(false);
        this.ui.showPause(false);
        this.updateStats();
    }

    togglePause() {
        if (!this.active) return;
        this.paused = !this.paused;
        this.ui.showPause(this.paused);
    }

    stop() {
        if (!this.active) return;
        this.active = false;
        this.paused = false;
        this.targets = [];

        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        const accuracy = Math.round((this.score.hits / (this.score.totalClicks || 1)) * 100);
        const elapsed = performance.now() - this.gameStartTime;
        const timeStr = this.formatTime(elapsed);

        this.ui.showMenu(true, { hits: this.score.hits, accuracy, time: timeStr });
        this.ui.showPause(false);
        this.updateStats();

        // Only show name entry if score qualifies for Top 100
        this.checkIfTopScore();
    }

    async checkIfTopScore() {
        if (this.score.hits <= 0) return;

        console.log("Checking if score qualifies for World Ranking...");

        try {
            // Get the 100th score to determine the threshold
            const { data, error, status } = await supabase
                .from('leaderboard')
                .select('score')
                .order('score', { ascending: false })
                .range(99, 99);

            // status 416 means range not satisfiable (less than 100 entries)
            if (error && status !== 416) {
                throw error;
            }

            // If we have less than 100 records, the threshold is essentially -1 (any score > 0 qualifies)
            const threshold = (data && data.length > 0) ? data[0].score : -1;

            console.log(`Current Top 100 threshold: ${threshold}. Your hits: ${this.score.hits}`);

            if (this.score.hits > threshold) {
                console.log("Qualifies for Top 100! Showing name entry prompt...");
                // Brief delay to allow results overlay to settle
                setTimeout(() => {
                    if (this.active === false) { // Ensure we are still in menu
                        this.ui.showNameEntry(true);
                    }
                }, 1000);
            } else {
                console.log("Does not qualify for Top 100.");
            }
        } catch (error) {
            console.error('Supabase connection error:', error.message);
            console.log("Check if you ran the SQL script in Supabase Editor to create the 'leaderboard' table.");
        }
    }

    async submitScore(playerName) {
        const hits = Number(this.score.hits) || 0;
        const total = Number(this.score.totalClicks) || 1;
        const accuracy = Math.round((hits / total) * 100) || 0;
        const elapsed = performance.now() - this.gameStartTime;
        const timeStr = this.formatTime(elapsed);

        try {
            const { data, error } = await supabase.functions.invoke('submit-score', {
                body: {
                    player_name: playerName,
                    score: hits,
                    accuracy: accuracy,
                    time_elapsed: timeStr,
                    session_duration_ms: elapsed
                },
            });

            if (error) throw error;
            console.log('Score submitted successfully via Edge Function!');
            this.fetchLeaderboard(); // Show ranking after submitting
        } catch (error) {
            console.error('Error submitting score:', error);
            alert('Could not submit score to ranking.');
        }
    }

    async fetchLeaderboard() {
        this.ui.renderLeaderboard([], true); // Show loading
        try {
            const { data, error } = await supabase
                .from('leaderboard')
                .select('*')
                .order('score', { ascending: false })
                .limit(100);

            if (error) throw error;
            this.ui.renderLeaderboard(data, false);
        } catch (error) {
            console.error('Error fetching leaderboard:', error);
            this.ui.renderLeaderboard([], false);
        }
    }

    handleClick(e) {
        if (!this.active || this.paused) return;

        const rect = this.canvas.getBoundingClientRect();
        const cssX = e.clientX - rect.left;
        const cssY = e.clientY - rect.top;

        // Scale CSS coordinates to internal Canvas resolution (800x600)
        const x = (cssX / rect.width) * this.canvas.width;
        const y = (cssY / rect.height) * this.canvas.height;

        this.score.totalClicks++;
        let hitFound = false;

        for (let i = this.targets.length - 1; i >= 0; i--) {
            if (this.targets[i].isInside(x, y)) {
                this.targets[i].dead = true;
                this.targets[i].hit = true;
                this.score.hits++;
                hitFound = true;
                EffectsManager.createBloodEffect(this.canvas.parentElement, cssX, cssY);
                AudioController.play('pop');
                break;
            }
        }

        if (!hitFound) {
            AudioController.play('miss');
            if (this.currentMode.livesOnMiss) {
                this.lives--;
                if (this.lives <= 0) this.stop();
            }
        }

        this.updateStats();
        EffectsManager.createClickEffect(e.clientX, e.clientY);
    }

    updateStats() {
        const total = this.score.totalClicks;
        const accuracy = total === 0 ? 100 : Math.round((this.score.hits / total) * 100);
        const elapsedMinutes = (performance.now() - this.gameStartTime) / 60000;
        const cpm = total === 0 ? 0 : Math.round(total / (elapsedMinutes || 1));

        const elapsed = performance.now() - this.gameStartTime;
        const timeStr = this.formatTime(elapsed);

        this.ui.updateStats({
            hits: this.score.hits,
            multiplier: this.currentMultiplier,
            lives: this.lives,
            misses: this.score.misses,
            accuracy,
            cpm,
            time: timeStr,
            modeName: this.currentMode?.name
        });
    }

    formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    spawnTarget() {
        const padding = 60;
        const x = Math.random() * (this.canvas.width - padding * 2) + padding;
        const y = Math.random() * (this.canvas.height - padding * 2) + padding;
        const lifespan = this.currentMode.timePerTarget / this.currentMultiplier;
        this.targets.push(new Target(x, y, this.currentMode.targetSize, lifespan));
    }

    loop(now) {
        if (!this.lastTime) this.lastTime = now;
        const dt = now - this.lastTime;
        this.lastTime = now;

        if (this.active && !this.paused) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            let statsUpdated = false;

            this.lastSpawn += dt;
            const spawnInterval = this.currentMode.spawnInterval / this.currentMultiplier;
            if (this.lastSpawn >= spawnInterval) {
                if (this.targets.length < 10) {
                    this.spawnTarget();
                    this.lastSpawn = 0;
                }
            }

            if (this.currentMode.name === 'Challenge') {
                this.lastScaling += dt;
                if (this.lastScaling >= this.currentMode.decreaseInterval) {
                    this.currentMultiplier += this.currentMode.multiplierStep;
                    this.lastScaling = 0;
                    statsUpdated = true;
                }
            }

            for (let i = this.targets.length - 1; i >= 0; i--) {
                const t = this.targets[i];
                t.update(now);
                if (t.dead) {
                    if (!t.hit) {
                        this.score.misses++;
                        if (this.currentMode.livesOnExpire) {
                            this.lives--;
                        }
                    }
                    this.targets.splice(i, 1);
                    statsUpdated = true;

                    if (this.lives <= 0 && this.active) {
                        this.stop();
                        // Break circle to avoid drawing after stop
                        break;
                    }
                } else {
                    t.draw(this.ctx);
                }
            }
            if (statsUpdated) this.updateStats();
        }
        requestAnimationFrame(this.loopBound);
    }
}
