// Synthesized sound effects (WebAudio, no asset files).
(function () {
    const DF = window.DF = window.DF || {};
    const KEY = DF.config.STORAGE_KEYS.muted;

    let audioCtx = null;
    let muted = false;
    try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}

    function initAudio() {
        if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }

    function isMuted() { return muted; }

    function setMuted(value) {
        muted = value;
        try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
        if (!muted) initAudio();
    }

    function tone(freq, endFreq, type, dur, vol) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const t = audioCtx.currentTime;
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + dur);
    }

    function noiseBurst(dur, vol) {
        const len = Math.floor(audioCtx.sampleRate * dur);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();
        src.buffer = buf;
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        src.connect(gain).connect(audioCtx.destination);
        src.start();
    }

    const SFX = {
        laser:     () => tone(880, 220, 'square', 0.08, 0.06),
        plasma:    () => tone(320, 110, 'sawtooth', 0.12, 0.05),
        torpedo:   () => tone(140, 700, 'sine', 0.3, 0.15),
        explosion: () => { noiseBurst(0.35, 0.2); tone(120, 30, 'triangle', 0.3, 0.15); },
        bigboom:   () => { noiseBurst(0.7, 0.3); tone(80, 20, 'triangle', 0.6, 0.25); },
        hit:       () => tone(200, 60, 'sawtooth', 0.2, 0.15),
        upgrade:   () => tone(440, 880, 'sine', 0.2, 0.12),
        gameover:  () => { tone(300, 40, 'sawtooth', 1.2, 0.2); noiseBurst(0.8, 0.2); }
    };

    function playSfx(type) {
        if (muted || !audioCtx || audioCtx.state !== 'running') return;
        const fn = SFX[type];
        if (fn) fn();
    }

    DF.audio = { initAudio, isMuted, setMuted, playSfx };
})();
