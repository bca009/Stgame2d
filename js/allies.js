// Allied ships: the Delta Flyer, and Task Force Omega escorts from wave 5.
(function () {
    const DF = window.DF = window.DF || {};

    function spawnAlly(key, x, y) {
        const a = DF.world.allies.get(x, y, key);
        if (!a) return null;
        a.setTexture(key);
        a.body.setSize();
        a.setActive(true).setVisible(true).body.enable = true;
        a.body.reset(x, y);
        a.setDrag(600).setDepth(8);
        a.lastFired = 0;
        return a;
    }

    function spawnDeltaFlyer() {
        if (spawnAlly('flyer', DF.world.player.x, 600)) DF.hud.setAllyStatus('DELTA FLYER: ONLINE');
    }

    function spawnOmega() {
        const px = DF.world.player.x;
        DF.world.allies.clear(true, true);
        spawnDeltaFlyer();
        [-180, -90, 90, 180].forEach(off => spawnAlly('escort', px + off, 700));
        DF.hud.setAllyStatus('TASK FORCE OMEGA: ENGAGED');
    }

    function update(time) {
        const { scene, player } = DF.world;
        const target = DF.player.lowestEnemy();
        const weapon = DF.config.WEAPONS.ally;

        DF.world.allies.children.each(a => {
            if (!a.active) return;
            if (target) {
                scene.physics.moveTo(a, target.x + Math.sin(time / 100) * 100, target.y + 150, 350);
                if (time > a.lastFired) {
                    DF.weapons.fireBolt(a.x, a.y - 10, 0, -weapon.speed, weapon);
                    a.lastFired = time + 350;
                }
            } else {
                scene.physics.moveTo(a, player.x + Math.sin(time / 200) * 150, player.y + 80, 200);
            }
        });
    }

    DF.allies = { spawnDeltaFlyer, spawnOmega, update };
})();
