// Entry point: boots the Phaser simulation with the game scene. Loaded last.
(function () {
    const DF = window.DF;
    const { WIDTH, HEIGHT } = DF.config;

    DF.game = new Phaser.Game({
        // Simulation only: Phaser's canvas sits in a hidden div and its camera
        // draws nothing. js/render3d.js renders the visible 3D scene.
        type: Phaser.CANVAS,
        width: WIDTH,
        height: HEIGHT,
        parent: 'phaser-sim',
        transparent: true,
        physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
        scene: [DF.GameScene]
    });
})();
