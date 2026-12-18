// DOM overlay: HUD text, alerts, buttons, upgrade cards, game-over screen.
(function () {
    const DF = window.DF = window.DF || {};

    const $ = id => document.getElementById(id);
    const el = {
        score: $('score'), threat: $('threat'), shields: $('shields'), wave: $('wave-text'),
        lives: $('lives-text'), highScore: $('highscore-text'), allyStatus: $('ally-status'),
        alert: $('tactical-alert'), torpedoFill: $('torpedo-fill'),
        btnAuto: $('btn-auto'), btnReset: $('btn-reset'), btnMute: $('btn-mute'), btnRestart: $('btn-restart'),
        decision: $('decision-overlay'), slots: $('upgrade-slots'),
        gameOver: $('gameover-overlay'), finalScore: $('final-score'),
        finalWave: $('final-wave'), finalHigh: $('final-highscore')
    };

    let alertTimer = null;

    function update() {
        const s = DF.state;
        const score = Math.floor(s.score);
        el.score.innerText = score;
        el.shields.innerText = `SHIELDS: ${Math.floor((s.shields / s.maxShields) * 100)}%`;
        el.wave.innerText = `WAVE ${s.currentWave}`;
        el.threat.innerText = `THREAT LEVEL: ${s.currentWave}x`;
        el.lives.innerText = `LIVES: ${s.lives}`;
        el.highScore.innerText = `HIGH SCORE: ${Math.max(s.highScore, score)}`;
        el.torpedoFill.style.width = `${s.torpedoCharge}%`;
    }

    function setShieldsCritical() { el.shields.innerText = 'SHIELDS: CRITICAL'; }

    function flashAlert(msg, color) {
        el.alert.innerText = msg;
        el.alert.style.color = color || '#ff3300';
        el.alert.style.display = 'block';
        if (alertTimer) alertTimer.remove();
        alertTimer = DF.world.scene.time.delayedCall(2000, () => { el.alert.style.display = 'none'; });
    }

    function setAutoButton(active) {
        el.btnAuto.classList.toggle('active', active);
        el.btnAuto.innerText = active ? 'DISENGAGE' : 'ENGAGE AUTO-PILOT';
    }

    function setAllyStatus(text) { el.allyStatus.innerText = text; }

    function showUpgradeChoices(choices, onPick) {
        el.slots.innerHTML = '';
        choices.forEach(u => {
            const card = document.createElement('div');
            card.className = u.elite ? 'card elite' : 'card';
            const h = document.createElement('h3');
            h.textContent = u.title;
            const p = document.createElement('p');
            p.textContent = u.desc;
            card.append(h, p);
            card.onclick = () => onPick(u);
            el.slots.appendChild(card);
        });
        el.decision.style.display = 'flex';
    }

    function hideUpgrades() { el.decision.style.display = 'none'; }

    function showGameOver(score, wave, highScore) {
        el.finalScore.innerText = score;
        el.finalWave.innerText = wave;
        el.finalHigh.innerText = `HIGH SCORE: ${highScore}`;
        el.lives.innerText = 'LIVES: 0';
        setAutoButton(false);
        DF.world.scene.time.delayedCall(900, () => { el.gameOver.style.display = 'flex'; });
    }

    function bindControls() {
        el.btnAuto.addEventListener('click', DF.player.toggleAuto);
        el.btnReset.addEventListener('click', () => window.location.reload());
        el.btnRestart.addEventListener('click', () => window.location.reload());

        const renderMute = () => {
            const muted = DF.audio.isMuted();
            el.btnMute.innerText = muted ? 'SOUND: OFF' : 'SOUND: ON';
            el.btnMute.classList.toggle('muted', muted);
        };
        renderMute();
        el.btnMute.addEventListener('click', () => {
            DF.audio.setMuted(!DF.audio.isMuted());
            renderMute();
        });

        update();
    }

    DF.hud = {
        update, setShieldsCritical, flashAlert, setAutoButton, setAllyStatus,
        showUpgradeChoices, hideUpgrades, showGameOver, bindControls
    };
})();
