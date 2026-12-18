// Enemy spawning, movement patterns, damage and cleanup.
(function () {
    const DF = window.DF = window.DF || {};

    function pickType() {
        const wave = DF.state.currentWave;
        const roll = Math.random();
        if (wave >= 5 && roll > 0.85) return 'battleship';
        if (wave >= 3 && roll > 0.6) return 'cruiser';
        return 'scout';
    }

    function startShooting(e) {
        const { scene, enemyBullets } = DF.world;
        if (e.shootTimer) e.shootTimer.remove();
        e.shootTimer = scene.time.addEvent({
            delay: 2000, loop: true,
            callback: () => {
                const s = DF.state;
                if (!e.active || !s.gameActive || s.isPaused) return;
                const eb = enemyBullets.get(e.x, e.y + 20, 'e_bolt');
                if (eb) {
                    eb.setActive(true).setVisible(true).body.enable = true;
                    eb.body.reset(e.x, e.y + 20);
                    eb.body.setVelocityY(350);
                }
            }
        });
    }

    function spawnEnemy() {
        const type = pickType();
        const stats = DF.config.ENEMY_TYPES[type];
        const x = Math.random() * 600 + 100;

        if (type === 'battleship') DF.hud.flashAlert('HEAVY SIGNATURE DETECTED');

        const e = DF.world.enemies.get(x, -50, type);
        if (!e) return;
        e.setTexture(type);
        e.body.setSize();
        e.setActive(true).setVisible(true);
        e.body.enable = true;
        e.body.reset(x, -50);
        e.type = type;
        e.hp = stats.hp * DF.state.hpMult;
        e.points = stats.points;
        e.pattern = stats.pattern;
        e.age = 0;
        e.body.setVelocityY(Phaser.Math.Between(100, 200));
        startShooting(e);
    }

    function update(delta) {
        const s = DF.state;
        s.spawnTimer -= delta;
        if (s.spawnTimer <= 0) {
            spawnEnemy();
            s.spawnTimer = s.formationDelay;
        }

        const step = delta / DF.config.FRAME_MS;
        const player = DF.world.player;
        DF.world.enemies.children.each(e => {
            if (!e.active) return;
            e.age += step;
            if (e.pattern === 'sine') e.body.velocity.x = Math.sin(e.age / 25) * 200;
            else if (e.pattern === 'seek' && e.y < 350) e.body.velocity.x = (player.x - e.x) * 0.8;
        });
    }

    function damageEnemy(e, amt) {
        if (!e.active) return;
        const s = DF.state;
        e.hp -= amt;
        e.setTint(0xff0000);
        DF.world.scene.time.delayedCall(100, () => { if (e.active) e.clearTint(); });
        if (e.hp > 0) return;

        const pts = e.points * s.currentWave;
        s.score += pts;
        const size = DF.config.ENEMY_TYPES[e.type].blast;
        DF.effects.explode(e.x, e.y, Math.floor(20 * size), 0xffaa33, size);
        DF.effects.floatScore(e.x, e.y, pts);
        DF.audio.playSfx('explosion');
        DF.weapons.deactivate(e);
        if (s.score >= s.nextWaveScore && !s.isWaveEnding) DF.progression.triggerWaveEnd();
    }

    function clearAll() {
        DF.world.enemies.children.each(e => { if (e.shootTimer) e.shootTimer.remove(); });
        DF.world.enemies.clear(true, true);
        DF.world.enemyBullets.clear(true, true);
    }

    DF.enemies = { spawnEnemy, update, damageEnemy, clearAll };
})();
