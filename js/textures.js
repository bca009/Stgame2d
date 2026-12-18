// Procedurally drawn textures for ships, bolts and particles.
(function () {
    const DF = window.DF = window.DF || {};

    // [key, fill, strokeWidth, strokeColor, points, width, height]
    const SHIPS = [
        ['defiant',    0x999999, 2, 0xffffff, [[20,0],[40,15],[40,40],[0,40],[0,15]], 40, 50],
        ['flyer',      0x88ccff, 1, 0xffffff, [[10,0],[20,30],[10,25],[0,30]], 20, 30],
        ['escort',     0x334455, 2, 0x99bbff, [[0,15],[30,0],[60,15],[30,30]], 60, 30],
        ['scout',      0x442200, 2, 0xffaa00, [[15,30],[30,0],[0,0]], 30, 30],
        ['cruiser',    0x441111, 2, 0xff3333, [[0,0],[50,0],[50,20],[25,30],[0,20]], 50, 30],
        ['battleship', 0x330044, 2, 0xaa33ff, [[10,0],[70,0],[80,20],[40,50],[0,20]], 80, 50]
    ];

    function generateTextures(scene) {
        const g = scene.add.graphics();

        SHIPS.forEach(([key, fill, lw, stroke, pts, w, h]) => {
            g.fillStyle(fill).lineStyle(lw, stroke).beginPath().moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
            g.closePath().fillPath().strokePath().generateTexture(key, w, h).clear();
        });

        g.fillStyle(0xffffff).fillCircle(1, 1, 1).generateTexture('star', 2, 2).clear();
        g.fillStyle(0xffffff).fillCircle(2, 2, 2).generateTexture('spark', 4, 4).clear();
        g.fillStyle(0xffcc00).fillRect(0, 0, 4, 12).generateTexture('p_bolt', 4, 12).clear();
        g.fillStyle(0x00ff66).fillCircle(4, 4, 4).generateTexture('s_bolt', 8, 8).clear();
        g.fillStyle(0x00ccff).fillCircle(6, 6, 6).generateTexture('t_bolt', 12, 12).clear();
        g.fillStyle(0xff3300).fillCircle(3, 3, 3).generateTexture('e_bolt', 6, 6).clear();

        g.destroy();
    }

    DF.textures = { generateTextures };
})();
