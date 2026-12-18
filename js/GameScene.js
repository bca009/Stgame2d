// The single Phaser scene: builds the world, wires collisions, runs the loop.
(function () {
    const DF = window.DF = window.DF || {};
    const { WIDTH, HEIGHT, FRAME_MS } = DF.config;

    class GameScene extends Phaser.Scene {
        constructor() { super('game'); }

        create() {
            const w = DF.world;
            w.scene = this;

            DF.textures.generateTextures(this);

            w.stars = this.add.group();
            for (let i = 0; i < 80; i++) {
                w.stars.add(this.add.image(Math.random() * WIDTH, Math.random() * HEIGHT, 'star').setAlpha(Math.random()));
            }

            w.playerBullets = this.physics.add.group({ defaultKey: 'p_bolt', maxSize: 200 });
            w.enemyBullets = this.physics.add.group({ defaultKey: 'e_bolt', maxSize: 200 });
            w.enemies = this.physics.add.group();
            w.allies = this.physics.add.group();

            w.player = this.physics.add.sprite(400, 500, 'defiant')
                .setCollideWorldBounds(true).setDrag(1200).setDepth(10);

            this.add.particles(0, 0, 'spark', {
                speed: { min: 20, max: 70 }, angle: { min: 80, max: 100 },
                lifespan: 250, scale: { start: 0.9, end: 0 },
                tint: [0x00ccff, 0xffaa00], frequency: 30, blendMode: 'ADD'
            }).setDepth(5).startFollow(w.player, 0, 28);

            this.physics.add.overlap(w.playerBullets, w.enemies, DF.weapons.onBoltHitEnemy);
            this.physics.add.overlap(w.player, w.enemyBullets, (p, bolt) => {
                if (!bolt.active) return;
                DF.weapons.deactivate(bolt);
                DF.player.hit(10);
            });
            this.physics.add.overlap(w.player, w.enemies, (p, enemy) => {
                if (!enemy.active) return;
                DF.enemies.damageEnemy(enemy, 10);
                DF.player.hit(30);
            });

            DF.hud.bindControls();
        }

        update(time, delta) {
            const s = DF.state;
            const w = DF.world;
            if (s.isPaused) return;

            const starStep = 2 * (delta / FRAME_MS);
            w.stars.children.each(star => {
                star.y += starStep;
                if (star.y > HEIGHT) star.y = -10;
            });

            if (!s.gameActive) {
                w.player.setVelocity(0, 0);
                return;
            }

            DF.player.update(time, delta);
            DF.allies.update(time);
            DF.enemies.update(delta);
            DF.hud.update();
            this.recycleOffscreen();
        }

        recycleOffscreen() {
            const w = DF.world;
            [w.playerBullets, w.enemyBullets, w.enemies].forEach(group => {
                group.children.each(obj => {
                    if (obj.active && (obj.y < -150 || obj.y > HEIGHT + 150 || obj.x < -150 || obj.x > WIDTH + 150)) {
                        DF.weapons.deactivate(obj);
                    }
                });
            });
        }
    }

    DF.GameScene = GameScene;
})();
