export class AudioController {
    static volume = 1.0;
    static audioCtx = null;

    static init() {
        if (!this.audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.audioCtx = new AudioContextClass();
            }
        }
    }

    static setVolume(val) {
        this.volume = val / 100;
    }

    static play(type) {
        try {
            this.init();
            if (!this.audioCtx) return;

            // Resume context in case of browser interaction restrictions
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume();
            }

            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();

            osc.connect(gain);
            gain.connect(this.audioCtx.destination);

            const baseGain = type === 'pop' ? 0.08 : 0.03;
            const finalGain = baseGain * this.volume;

            if (type === 'pop') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(800, this.audioCtx.currentTime);
                gain.gain.setValueAtTime(finalGain, this.audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.1);
                osc.start();
                osc.stop(this.audioCtx.currentTime + 0.1);
            } else {
                osc.type = 'square';
                osc.frequency.setValueAtTime(150, this.audioCtx.currentTime);
                gain.gain.setValueAtTime(finalGain, this.audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.2);
                osc.start();
                osc.stop(this.audioCtx.currentTime + 0.2);
            }
        } catch (e) {
            console.warn('Audio error:', e);
        }
    }
}
