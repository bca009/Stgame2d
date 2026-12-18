// Wave-end upgrade choice and difficulty ramp.
(function () {
    const DF = window.DF = window.DF || {};

    function upgradePool() {
        const s = DF.state;
        const { UPGRADES, ELITE } = DF.config;
        const pool = s.currentWave >= 5 ? UPGRADES.concat(ELITE) : UPGRADES.slice();
        return pool.filter(u => !(u.once && s.taken.has(u.id)));
    }

    function triggerWaveEnd() {
        const s = DF.state;
        s.isWaveEnding = true;
        s.isPaused = true;
        DF.world.scene.physics.pause();

        const choices = Phaser.Utils.Array.Shuffle(upgradePool()).slice(0, 3);
        DF.hud.showUpgradeChoices(choices, applyUpgrade);
    }

    function applyUpgrade(upgrade) {
        const s = DF.state;
        upgrade.apply(s);
        s.taken.add(upgrade.id);

        s.currentWave++;
        s.hpMult += 0.5;
        s.formationDelay = Math.max(600, s.formationDelay - 200);
        s.nextWaveScore += 4000 * s.currentWave;

        if (s.currentWave === 5) DF.allies.spawnOmega();

        DF.audio.playSfx('upgrade');
        DF.hud.flashAlert(`WAVE ${s.currentWave}`, '#00ccff');
        DF.hud.hideUpgrades();
        s.isWaveEnding = false;
        s.isPaused = false;
        DF.world.scene.physics.resume();
    }

    DF.progression = { triggerWaveEnd, applyUpgrade };
})();
