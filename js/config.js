// Static game data: dimensions, storage keys, enemy/weapon stats, upgrades.
(function () {
    const DF = window.DF = window.DF || {};

    const WIDTH = 800;
    const HEIGHT = 600;

    const STORAGE_KEYS = {
        highScore: 'stgame2d_highscore',
        muted: 'stgame2d_muted'
    };

    // One frame at 60 fps. Per-frame steps are scaled by delta / FRAME_MS
    // so the game runs at the same speed on 60 Hz and 120 Hz screens.
    const FRAME_MS = 1000 / 60;

    const ENEMY_TYPES = {
        scout:      { hp: 1,  points: 150,  pattern: 'sine',     blast: 0.8 },
        cruiser:    { hp: 5,  points: 750,  pattern: 'seek',     blast: 1.2 },
        battleship: { hp: 20, points: 5000, pattern: 'straight', blast: 1.6 }
    };

    const WEAPONS = {
        phaser:  { key: 'p_bolt', speed: 800, damage: 1, tint: 0xffcc00 },
        plasma:  { key: 's_bolt', speed: 600, damage: 2, tint: 0x00ff66, spreadX: 120 },
        torpedo: { key: 't_bolt', speed: 500, damage: 8, tint: 0x00ccff, spreadX: 180,
                   blastRadius: 120, blastDamage: 4 },
        ally:    { key: 'p_bolt', speed: 700, damage: 1, tint: 0x00ccff }
    };

    const UPGRADES = [
        { id: 'fire',    title: 'Overcharge',  desc: 'Phaser rate +20%',
          apply: s => { s.pRate = Math.max(70, s.pRate - 20); } },
        { id: 'speed',   title: 'Impulse',     desc: 'Maneuverability +25%',
          apply: s => { s.pAgility += 1.5; } },
        { id: 'shields', title: 'Reinforce',   desc: '+50 Max Shields',
          apply: s => { s.maxShields += 50; s.shields = s.maxShields; } },
        { id: 'repair',  title: 'Hull Repair', desc: 'Fix 50% damage',
          apply: s => { s.shields = Math.min(s.maxShields, s.shields + s.maxShields * 0.5); } },
        { id: 'torp',    title: 'Q-Loader',    desc: 'Torpedo charge +30%',
          apply: s => { s.tRate += 0.15; } }
    ];

    // `once`: taking it again would do nothing, so it leaves the pool once taken.
    const ELITE = [
        { id: 'ablative', title: 'Ablative Armor', desc: '+250 Max Shields', elite: true,
          apply: s => { s.maxShields += 250; s.shields = s.maxShields; } },
        { id: 'spread',   title: 'Torp Spread',    desc: 'Launch 3 torpedoes', elite: true, once: true,
          apply: s => { s.tCount = 3; } },
        { id: 'plasma',   title: 'Plasma Storm',   desc: 'Plasma fires 2x faster', elite: true, once: true,
          apply: s => { s.sRate = 250; } }
    ];

    DF.config = { WIDTH, HEIGHT, STORAGE_KEYS, FRAME_MS, ENEMY_TYPES, WEAPONS, UPGRADES, ELITE };
})();
