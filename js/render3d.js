// Three.js view. Phaser still runs the simulation on a hidden canvas; every
// frame this mirrors each live game object as a 3D mesh on the play plane
// (game x -> world X, game y -> world Z) seen from a tilted chase camera.
// Also provides DF.effects (explosions, floating score, camera shake).
(function () {
    const DF = window.DF = window.DF || {};
    const { WIDTH, HEIGHT } = DF.config;

    const wx = x => x - WIDTH / 2;
    const wz = y => y - HEIGHT / 2;

    let renderer, scene, camera, glowTex, stars, nebula, fxLayer;
    const meshes = new Map();          // Phaser GameObject -> THREE.Object3D
    const watched = new WeakSet();     // objects with a destroy listener
    const effects = [];                // running particle effects
    const thrust = { pool: [], next: 0, acc: 0 };
    const shakeState = { t: 0, dur: 0, mag: 0 };
    const camBase = new THREE.Vector3();
    const lookAt = new THREE.Vector3(0, 0, -70);
    let clockMs = 0;

    // ---------- shared helpers ----------

    function makeGlowTexture() {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.25, 'rgba(255,255,255,0.8)');
        grad.addColorStop(0.6, 'rgba(255,255,255,0.15)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    }

    function makeNebulaTexture() {
        const c = document.createElement('canvas');
        c.width = c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#000';
        g.fillRect(0, 0, 512, 512);
        const blobs = [['#3a0d5c', 0.55], ['#0d2a5c', 0.5], ['#5c0d2a', 0.3], ['#0d4a5c', 0.35]];
        for (let i = 0; i < 14; i++) {
            const [col, a] = blobs[i % blobs.length];
            const x = Math.random() * 512, y = Math.random() * 512, r = 80 + Math.random() * 160;
            g.globalAlpha = a;
            // Draw each blob at all 9 wrap offsets so the texture tiles seamlessly.
            for (let dx = -512; dx <= 512; dx += 512) {
                for (let dy = -512; dy <= 512; dy += 512) {
                    const grad = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
                    grad.addColorStop(0, col);
                    grad.addColorStop(1, 'rgba(0,0,0,0)');
                    g.fillStyle = grad;
                    g.fillRect(0, 0, 512, 512);
                }
            }
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        return t;
    }

    function glow(color, size, opacity) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTex, color, blending: THREE.AdditiveBlending,
            transparent: true, depthWrite: false, opacity: opacity === undefined ? 1 : opacity
        }));
        s.scale.set(size, size, 1);
        return s;
    }

    // A flat-shaded hull piece with glowing edge lines.
    function part(geo, color, edge, x, y, z) {
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
            color, metalness: 0.55, roughness: 0.4, flatShading: true
        }));
        m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25),
            new THREE.LineBasicMaterial({ color: edge, transparent: true, opacity: 0.85 })));
        m.position.set(x || 0, y || 0, z || 0);
        return m;
    }

    // Cone pointing along -Z (dir = -1) or +Z (dir = 1), flattened vertically.
    function wedge(radius, length, segs, dir, flat) {
        const geo = new THREE.ConeGeometry(radius, length, segs);
        geo.rotateX(dir * Math.PI / 2);
        geo.scale(1, flat, 1);
        return geo;
    }

    function tube(radius, length) {
        const geo = new THREE.CylinderGeometry(radius, radius, length, 10);
        geo.rotateX(Math.PI / 2);
        return geo;
    }

    function at(obj, x, y, z) { obj.position.set(x, y, z); return obj; }

    // ---------- models (keyed by Phaser texture key) ----------
    // Player-side ships face -Z (up the screen); enemies face +Z.

    const SHIP_KEYS = new Set(['defiant', 'flyer', 'escort', 'scout', 'cruiser', 'battleship']);
    // Ships are drawn a bit larger than their hitboxes so they read well in perspective.
    const SHIP_SCALE = 1.4;

    const BUILDERS = {
        defiant() {
            const g = new THREE.Group();
            g.add(part(new THREE.BoxGeometry(26, 8, 24), 0x9aa3ad, 0xffffff, 0, 0, 7));
            g.add(part(wedge(17, 24, 4, -1, 0.35), 0xb4bcc6, 0xffffff, 0, 0, -11));
            g.add(part(new THREE.BoxGeometry(9, 5, 9), 0x7d8794, 0xcfe8ff, 0, 5.5, 6));
            g.add(part(tube(3.6, 30), 0x8892a0, 0x9fd8ff, -15, -1, 5));
            g.add(part(tube(3.6, 30), 0x8892a0, 0x9fd8ff, 15, -1, 5));
            g.add(at(glow(0xff8a3a, 16), -15, 0, 21));
            g.add(at(glow(0xff8a3a, 16), 15, 0, 21));
            g.add(at(glow(0x4fc3ff, 12, 0.8), 0, 0, -2));
            return g;
        },
        flyer() {
            const g = new THREE.Group();
            g.add(part(wedge(9, 26, 3, -1, 0.4), 0x88ccff, 0xffffff));
            g.add(part(new THREE.BoxGeometry(22, 2, 6), 0x5c8fb8, 0xcfeaff, 0, 0, 6));
            g.add(at(glow(0x66ddff, 14), 0, 0, 14));
            return g;
        },
        escort() {
            const g = new THREE.Group();
            g.add(part(new THREE.BoxGeometry(14, 6, 26), 0x3a4d60, 0x99bbff));
            g.add(part(new THREE.BoxGeometry(58, 3, 10), 0x2c3a4a, 0x99bbff, 0, 0, 4));
            g.add(part(wedge(7, 10, 4, -1, 0.6), 0x4a6075, 0x99bbff, 0, 0, -18));
            g.add(at(glow(0x5599ff, 14), -20, 0, 10));
            g.add(at(glow(0x5599ff, 14), 20, 0, 10));
            return g;
        },
        scout() {
            const g = new THREE.Group();
            g.add(part(wedge(16, 30, 3, 1, 0.4), 0x5a3a12, 0xffaa00));
            g.add(at(glow(0xff9900, 18), 0, 0, -14));
            return g;
        },
        cruiser() {
            const g = new THREE.Group();
            g.add(part(new THREE.BoxGeometry(36, 9, 18), 0x5a2020, 0xff3333));
            g.add(part(wedge(12, 16, 4, 1, 0.5), 0x6e2828, 0xff5555, 0, 0, 17));
            g.add(part(new THREE.BoxGeometry(56, 3, 8), 0x441616, 0xff3333, 0, 0, -4));
            g.add(at(glow(0xff3322, 16), -12, 0, -11));
            g.add(at(glow(0xff3322, 16), 12, 0, -11));
            return g;
        },
        battleship() {
            const g = new THREE.Group();
            g.add(part(new THREE.BoxGeometry(58, 14, 30), 0x3c1452, 0xaa33ff));
            g.add(part(wedge(24, 26, 6, 1, 0.45), 0x4a1a66, 0xcc66ff, 0, 0, 28));
            g.add(part(new THREE.BoxGeometry(16, 10, 14), 0x521c70, 0xcc66ff, 0, 11, -4));
            g.add(part(tube(6, 40), 0x2e0f40, 0xaa33ff, -36, 0, 0));
            g.add(part(tube(6, 40), 0x2e0f40, 0xaa33ff, 36, 0, 0));
            g.add(at(glow(0xbb44ff, 24), -36, 0, -22));
            g.add(at(glow(0xbb44ff, 24), 36, 0, -22));
            return g;
        },
        p_bolt() {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(tube(1.6, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })));
            g.add(glow(0xffcc00, 20, 0.9));
            g.userData.y = 3;
            g.userData.tinted = true;
            return g;
        },
        s_bolt() {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(new THREE.SphereGeometry(3.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xccffdd })));
            g.add(glow(0x00ff66, 24, 0.9));
            g.userData.y = 3;
            return g;
        },
        t_bolt() {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(5.5, 0),
                new THREE.MeshBasicMaterial({ color: 0x66e0ff, wireframe: true })));
            g.add(new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })));
            g.add(glow(0x00ccff, 46));
            g.userData.y = 4;
            g.userData.spin = true;
            return g;
        },
        e_bolt() {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffbb99 })));
            g.add(glow(0xff3300, 20));
            g.userData.y = 3;
            return g;
        }
    };

    // ---------- mesh lifecycle ----------

    function disposeTree(root) {
        root.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose();
        });
    }

    function removeMesh(obj) {
        const m = meshes.get(obj);
        if (!m) return;
        scene.remove(m);
        disposeTree(m);
        meshes.delete(obj);
    }

    function createMesh(obj, key) {
        const m = BUILDERS[key]();
        if (SHIP_KEYS.has(key)) m.scale.setScalar(SHIP_SCALE);
        m.userData.key = key;
        m.userData.phase = Math.random() * Math.PI * 2;
        if (SHIP_KEYS.has(key)) {
            m.userData.hullMats = [];
            m.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) m.userData.hullMats.push(o.material); });
            m.userData.flashing = false;
        }
        scene.add(m);
        meshes.set(obj, m);
        if (!watched.has(obj)) {
            watched.add(obj);
            obj.once('destroy', () => removeMesh(obj));
        }
        return m;
    }

    function setFlash(m, on) {
        if (m.userData.flashing === on) return;
        m.userData.flashing = on;
        m.userData.hullMats.forEach(mat => {
            mat.emissive.setHex(on ? 0xff2200 : 0x000000);
            mat.emissiveIntensity = on ? 0.55 : 1;
        });
    }

    function syncObject(obj, dt) {
        const key = obj.texture && obj.texture.key;
        if (!BUILDERS[key]) return;
        let m = meshes.get(obj);
        if (m && m.userData.key !== key) { removeMesh(obj); m = null; }
        if (!m) m = createMesh(obj, key);

        const show = obj.active && obj.visible && obj.alpha > 0.5;
        m.visible = show;
        if (!show) return;

        const ud = m.userData;
        const bob = SHIP_KEYS.has(key) ? Math.sin(clockMs / 400 + ud.phase) * 2 : 0;
        m.position.set(wx(obj.x), (ud.y || 0) + bob, wz(obj.y));

        if (ud.tinted) {
            const tint = obj.tintTopLeft;
            if (ud.tint !== tint) {
                ud.tint = tint;
                m.children[1].material.color.setHex(tint);
            }
        }
        if (ud.spin) { m.rotation.y += dt * 0.008; m.rotation.x += dt * 0.005; }

        if (ud.hullMats) {
            setFlash(m, obj.isTinted);
            const vx = obj.body ? obj.body.velocity.x : 0;
            const bank = THREE.MathUtils.clamp(-vx * 0.0015, -0.7, 0.7);
            m.rotation.z += (bank - m.rotation.z) * Math.min(1, dt * 0.012);
        }
    }

    // ---------- effects ----------

    function explode(x, y, count, tint, scale) {
        const n = Math.max(10, Math.floor(count * 1.6));
        const pos = new Float32Array(n * 3);
        const vel = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const speed = (60 + Math.random() * 200 * scale) / 1000;
            vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
            vel[i * 3 + 1] = Math.cos(phi) * speed * 0.7;
            vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
            color: tint, size: 11 * scale, map: glowTex, transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        const pts = new THREE.Points(geo, mat);
        pts.position.set(wx(x), 3, wz(y));
        scene.add(pts);

        const flash = glow(0xfff2cc, 50 * scale);
        flash.position.copy(pts.position);
        scene.add(flash);

        let ring = null;
        if (scale >= 1.3) {
            const rg = new THREE.RingGeometry(0.85, 1, 48);
            rg.rotateX(-Math.PI / 2);
            ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({
                color: tint, transparent: true, blending: THREE.AdditiveBlending,
                depthWrite: false, side: THREE.DoubleSide
            }));
            ring.position.copy(pts.position);
            scene.add(ring);
        }

        const life = 520;
        effects.push({
            age: 0,
            step(dt) {
                this.age += dt;
                const k = this.age / life;
                const p = geo.attributes.position.array;
                for (let i = 0; i < p.length; i++) p[i] += vel[i] * dt;
                geo.attributes.position.needsUpdate = true;
                mat.opacity = Math.max(0, 1 - k);
                flash.material.opacity = Math.max(0, 1 - k * 3);
                flash.scale.setScalar(50 * scale * (1 + k));
                if (ring) {
                    ring.scale.setScalar(10 + 150 * scale * k);
                    ring.material.opacity = Math.max(0, 0.8 * (1 - k));
                }
                return k < 1;
            },
            dispose() {
                scene.remove(pts); scene.remove(flash); disposeTree(pts); disposeTree(flash);
                if (ring) { scene.remove(ring); disposeTree(ring); }
            }
        });
    }

    function floatScore(x, y, amount) {
        const v = new THREE.Vector3(wx(x), 12, wz(y)).project(camera);
        const el = document.createElement('div');
        el.className = 'float-score';
        el.textContent = '+' + amount;
        el.style.left = ((v.x + 1) / 2 * window.innerWidth) + 'px';
        el.style.top = ((1 - v.y) / 2 * window.innerHeight) + 'px';
        el.addEventListener('animationend', () => el.remove());
        fxLayer.appendChild(el);
    }

    // Same signature as Phaser's camera shake (intensity as a screen fraction).
    function shake(duration, intensity) {
        shakeState.t = 0;
        shakeState.dur = duration;
        shakeState.mag = Math.max(shakeState.mag * 0.5, intensity * 900);
    }

    function stepThrust(dt) {
        const player = DF.world.player;
        const m = meshes.get(player);
        thrust.acc += dt;
        const emit = m && m.visible && DF.state.gameActive;
        while (thrust.acc >= 30) {
            thrust.acc -= 30;
            if (!emit) continue;
            [-15, 15].forEach(side => {
                const s = thrust.pool[thrust.next];
                thrust.next = (thrust.next + 1) % thrust.pool.length;
                s.position.set(m.position.x + side * SHIP_SCALE + (Math.random() - 0.5) * 3,
                    m.position.y, m.position.z + 22 * SHIP_SCALE);
                s.material.color.setHex(Math.random() < 0.5 ? 0x00ccff : 0xffaa33);
                s.userData.age = 0;
                s.visible = true;
            });
        }
        thrust.pool.forEach(s => {
            if (!s.visible) return;
            s.userData.age += dt;
            const k = s.userData.age / 260;
            if (k >= 1) { s.visible = false; return; }
            s.position.z += dt * 0.12;
            s.scale.setScalar(12 * (1 - k));
            s.material.opacity = 1 - k;
        });
    }

    // ---------- scene setup ----------

    function layout() {
        const w = window.innerWidth, h = window.innerHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        // Pull back on narrow screens so the whole 800-wide field stays visible.
        const k = Math.max(1, 1.45 / camera.aspect);
        camBase.set(0, 600 * k, 520 * k).add(new THREE.Vector3(0, 0, lookAt.z * (1 - k)));
        camera.far = 4000 * k;
        camera.updateProjectionMatrix();
        scene.fog.near = 1400 * k;
        scene.fog.far = 3200 * k;
    }

    function buildBackdrop() {
        const n = 1400;
        const pos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 3000;
            pos[i * 3 + 1] = -60 - Math.random() * 700;
            pos[i * 3 + 2] = -1800 + Math.random() * 2600;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        stars = new THREE.Points(geo, new THREE.PointsMaterial({
            color: 0xffffff, size: 4, map: glowTex, transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false
        }));
        scene.add(stars);

        const nebTex = makeNebulaTexture();
        // Large enough that its edge never shows, even with the camera pulled back on phones.
        nebTex.repeat.set(8, 8);
        nebula = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000),
            new THREE.MeshBasicMaterial({ map: nebTex, transparent: true, opacity: 0.55, depthWrite: false }));
        nebula.rotation.x = -Math.PI / 2;
        nebula.position.y = -800;
        scene.add(nebula);
    }

    function init() {
        const container = document.getElementById('game-container');
        fxLayer = document.getElementById('fx-layer');

        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000005, 1);
        container.appendChild(renderer.domElement);

        scene = new THREE.Scene();
        scene.fog = new THREE.Fog(0x000005, 1400, 3200);
        camera = new THREE.PerspectiveCamera(48, 1, 1, 4000);

        scene.add(new THREE.HemisphereLight(0x88aaff, 0x221133, 0.9));
        const sun = new THREE.DirectionalLight(0xffffff, 1.6);
        sun.position.set(250, 600, 300);
        scene.add(sun);
        const rim = new THREE.DirectionalLight(0x3366ff, 0.9);
        rim.position.set(-300, 150, -500);
        scene.add(rim);

        glowTex = makeGlowTexture();
        buildBackdrop();

        for (let i = 0; i < 40; i++) {
            const s = glow(0x00ccff, 10);
            s.visible = false;
            s.userData.age = 0;
            thrust.pool.push(s);
            scene.add(s);
        }

        layout();
        window.addEventListener('resize', layout);
    }

    function render(time, dt) {
        dt = Math.min(dt || 16, 50);
        clockMs += dt;
        const w = DF.world;

        w.enemies.children.each(o => syncObject(o, dt));
        w.allies.children.each(o => syncObject(o, dt));
        w.playerBullets.children.each(o => syncObject(o, dt));
        w.enemyBullets.children.each(o => syncObject(o, dt));
        syncObject(w.player, dt);

        // Backdrop drifts toward the camera for a sense of forward motion.
        const p = stars.geometry.attributes.position.array;
        for (let i = 2; i < p.length; i += 3) {
            p[i] += dt * 0.15;
            if (p[i] > 800) p[i] -= 2600;
        }
        stars.geometry.attributes.position.needsUpdate = true;
        nebula.material.map.offset.y -= dt * 0.000012;

        stepThrust(dt);
        for (let i = effects.length - 1; i >= 0; i--) {
            if (!effects[i].step(dt)) { effects[i].dispose(); effects.splice(i, 1); }
        }

        camera.position.copy(camBase);
        if (shakeState.t < shakeState.dur) {
            shakeState.t += dt;
            const k = shakeState.mag * (1 - shakeState.t / shakeState.dur);
            camera.position.x += (Math.random() - 0.5) * k;
            camera.position.y += (Math.random() - 0.5) * k;
        } else {
            shakeState.mag = 0;
        }
        camera.lookAt(lookAt);
        renderer.render(scene, camera);
    }

    DF.render3d = { init, render };
    DF.effects = { explode, floatScore, shake };
})();
