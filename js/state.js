// Mutable game state (DF.state) and live Phaser objects (DF.world).
(function () {
    const DF = window.DF = window.DF || {};

    let savedHigh = 0;
    try { savedHigh = parseInt(localStorage.getItem(DF.config.STORAGE_KEYS.highScore) || '0', 10) || 0; } catch (e) {}

    DF.state = {
        // Flow
        gameActive: false,
        isPaused: false,
        isWaveEnding: false,
        isGameOver: false,
        isInvulnerable: false,

        // Progress
        currentWave: 1,
        score: 0,
        highScore: savedHigh,
        nextWaveScore: 1500,
        lives: 3,

        // Player stats
        shields: 100,
        maxShields: 100,
        pRate: 150,         // phaser cooldown (ms)
        sRate: 450,         // plasma cooldown (ms)
        tRate: 0.25,        // torpedo charge per 60fps frame
        tCount: 1,          // torpedoes per launch
        pAgility: 6,
        torpedoCharge: 0,

        // Difficulty
        hpMult: 1.0,
        formationDelay: 3000,

        // Timers
        lastPulse: 0,
        lastPlasma: 0,
        lastLaserSfx: 0,
        spawnTimer: 0,

        // Upgrade ids already taken (for one-shot elites)
        taken: new Set()
    };

    DF.world = {
        scene: null,
        player: null,
        playerBullets: null,
        enemyBullets: null,
        enemies: null,
        allies: null,
        stars: null
    };
})();
