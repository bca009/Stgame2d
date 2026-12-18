// Entry point: boots Phaser with the game scene. Loaded last.
(function () {
    const DF = window.DF;
    const { WIDTH, HEIGHT } = DF.config;

    DF.game = new Phaser.Game({
        type: Phaser.AUTO,
        width: WIDTH,
        height: HEIGHT,
        parent: 'game-container',
        transparent: true,
        physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
        scene: [DF.GameScene]
    });
})();
