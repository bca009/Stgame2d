// Player/ally projectiles, quantum torpedoes and pooled-object recycling.
(function () {
    const DF = window.DF = window.DF || {};

    // Return a pooled sprite to the pool.
    function deactivate(obj) {
        obj.setActive(false).setVisible(false);
        if (obj.body) {
            obj.body.enable = false;
            obj.body.setVelocity(0, 0);
        }
        if (obj.shootTimer) obj.shootTimer.remove();
    }

    function fireBolt(x, y, vx, vy, weapon) {
        const b = DF.world.playerBullets.get(x, y, weapon.key);
        if (!b) return;
        b.setTexture(weapon.key);
        b.body.setSize();
        b.damage = weapon.damage;
        b.isTorpedo = weapon === DF.config.WEAPONS.torpedo;
        b.setActive(true).setVisible(true).setTint(weapon.tint).setDepth(2);
        b.body.enable = true;
        b.body.reset(x, y);
        b.body.setVelocity(vx, vy);
    }

    // Fire `count` bolts fanned out horizontally by weapon.spreadX.
    function fireSpread(x, y, weapon, count) {
        const half = (count - 1) / 2;
        for (let i = -half; i <= half; i++) fireBolt(x, y, i * (weapon.spreadX || 0), -weapon.speed, weapon);
    }

    function launchQuantum() {
        const p = DF.world.player;
        fireSpread(p.x, p.y - 20, DF.config.WEAPONS.torpedo, DF.state.tCount);
        DF.audio.playSfx('torpedo');
        DF.effects.shake(200, 0.01);
    }

    function torpedoBlast(x, y) {
        const { blastRadius, blastDamage } = DF.config.WEAPONS.torpedo;
        DF.effects.explode(x, y, 40, 0x00ccff, 1.5);
        DF.audio.playSfx('bigboom');
        DF.effects.shake(250, 0.015);
        DF.world.enemies.children.each(e => {
            if (e.active && Phaser.Math.Distance.Between(x, y, e.x, e.y) < blastRadius) {
                DF.enemies.damageEnemy(e, blastDamage);
            }
        });
    }

    // Collision handler: player/ally bolt hits an enemy.
    function onBoltHitEnemy(bolt, enemy) {
        if (!bolt.active || !enemy.active) return;
        const dmg = bolt.damage || 1;
        const torpedo = bolt.isTorpedo;
        deactivate(bolt);
        if (torpedo) torpedoBlast(bolt.x, bolt.y);
        DF.enemies.damageEnemy(enemy, dmg);
    }

    DF.weapons = { deactivate, fireBolt, fireSpread, launchQuantum, torpedoBlast, onBoltHitEnemy };
})();
