// Visual effects: particle explosions and floating score text.
(function () {
    const DF = window.DF = window.DF || {};

    function explode(x, y, count, tint, scale) {
        const scene = DF.world.scene;
        const p = scene.add.particles(x, y, 'spark', {
            speed: { min: 60, max: 260 * scale },
            lifespan: { min: 200, max: 500 },
            scale: { start: 1.5 * scale, end: 0 },
            tint: tint, blendMode: 'ADD', emitting: false
        }).setDepth(15);
        p.explode(count);
        scene.time.delayedCall(600, () => p.destroy());
    }

    function floatScore(x, y, amount) {
        const scene = DF.world.scene;
        const t = scene.add.text(x, y, '+' + amount, {
            fontFamily: '"Segoe UI", sans-serif', fontSize: '16px',
            color: '#ffd700', fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(20);
        scene.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 800, onComplete: () => t.destroy() });
    }

    function shake(duration, intensity) {
        DF.world.scene.cameras.main.shake(duration, intensity);
    }

    DF.effects = { explode, floatScore, shake };
})();
