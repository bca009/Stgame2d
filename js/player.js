// The Defiant: autopilot, weapons fire, damage, lives and game over.
(function () {
    const DF = window.DF = window.DF || {};

    // The enemy closest to the bottom of the screen: the most urgent threat.
    function lowestEnemy() {
        let target = null;
        DF.world.enemies.children.each(e => { if (e.active && (!target || e.y > target.y)) target = e; });
        return target;
    }

    function toggleAuto() {
        const s = DF.state;
        if (s.isGameOver) return;
        DF.audio.initAudio();
        s.gameActive = !s.gameActive;
        DF.hud.setAutoButton(s.gameActive);

        if (s.gameActive && s.spawnTimer <= 0) s.spawnTimer = 1; // force first spawn
        if (s.gameActive && DF.world.allies.countActive() === 0) DF.allies.spawnDeltaFlyer();
    }

    function update(time, delta) {
        const s = DF.state;
        const { player } = DF.world;
        const { WEAPONS } = DF.config;
        const target = lowestEnemy();

        if (target) {
            const destY = target.y < 250 ? 400 : 520;
            player.body.velocity.x = (target.x - player.x) * s.pAgility;
            player.body.velocity.y = (destY - player.y) * s.pAgility;

            if (time > s.lastPulse) {
                DF.weapons.fireSpread(player.x, player.y - 20, WEAPONS.phaser, 1);
                s.lastPulse = time + s.pRate;
                if (time > s.lastLaserSfx) { DF.audio.playSfx('laser'); s.lastLaserSfx = time + 160; }
            }
            if (time > s.lastPlasma) {
                DF.weapons.fireSpread(player.x, player.y - 20, WEAPONS.plasma, 3);
                s.lastPlasma = time + s.sRate;
                DF.audio.playSfx('plasma');
            }
        } else {
            player.setVelocity(0, 0);
        }

        s.torpedoCharge = Math.min(100, s.torpedoCharge + s.tRate * (delta / DF.config.FRAME_MS));
        if (s.torpedoCharge >= 100) {
            DF.weapons.launchQuantum();
            s.torpedoCharge = 0;
        }
    }

    function hit(amt) {
        const s = DF.state;
        const { player, scene } = DF.world;
        if (s.isPaused || s.isInvulnerable || s.isGameOver) return;

        s.shields -= amt;
        DF.audio.playSfx('hit');
        DF.effects.shake(150, 0.02);
        if (s.shields > 0) return;

        s.lives--;
        DF.effects.explode(player.x, player.y, 35, 0xff5500, 1.3);
        if (s.lives <= 0) { gameOver(); return; }

        s.isPaused = true;
        s.gameActive = false;
        DF.audio.playSfx('explosion');
        DF.hud.setShieldsCritical();
        scene.time.delayedCall(2000, () => {
            s.shields = s.maxShields;
            DF.enemies.clearAll();
            player.setPosition(400, 500);
            s.isPaused = false;
            s.gameActive = true;
            startInvulnerability();
        });
    }

    function startInvulnerability() {
        const s = DF.state;
        const { player, scene } = DF.world;
        s.isInvulnerable = true;
        scene.tweens.add({
            targets: player, alpha: 0.25, yoyo: true, repeat: 9, duration: 100,
            onComplete: () => { player.setAlpha(1); s.isInvulnerable = false; }
        });
    }

    function gameOver() {
        const s = DF.state;
        const { player } = DF.world;
        s.isGameOver = true;
        s.isPaused = true;
        s.gameActive = false;
        DF.audio.playSfx('gameover');
        DF.effects.explode(player.x, player.y, 60, 0xff3300, 2);
        player.setVisible(false);

        const final = Math.floor(s.score);
        if (final > s.highScore) {
            s.highScore = final;
            try { localStorage.setItem(DF.config.STORAGE_KEYS.highScore, final); } catch (e) {}
        }
        DF.hud.showGameOver(final, s.currentWave, s.highScore);
    }

    DF.player = { lowestEnemy, toggleAuto, update, hit, gameOver };
})();
