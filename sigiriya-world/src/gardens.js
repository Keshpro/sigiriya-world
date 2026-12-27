import * as THREE from 'three';
import { pools, walls } from './terrain.js';

function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function texture(base, { bricks = false, seed = 3 } = {}) {
    const r = rng(seed), c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const shade = k => '#' + new THREE.Color(base).multiplyScalar(k).getHexString();
    g.fillStyle = shade(bricks ? 1.25 : 1);
    g.fillRect(0, 0, 512, 512);
    if (bricks) for (let row = 0; row < 16; row++) for (let col = 0; col < 8; col++) {
        g.fillStyle = shade(0.7 + r() * 0.45);
        g.fillRect(col * 64 + 2, row * 32 + 2, 60, 28);
    }
    for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(35,30,15,.2)' : 'rgba(235,220,180,.16)';
        const s = 1 + r() * 4;
        g.fillRect(r() * 512, r() * 512, s, s);
    }
    // pasi (moss) lapa
    for (let i = 0; i < 160; i++) {
        g.fillStyle = 'rgba(65,85,35,.09)';
        g.fillRect(r() * 512, r() * 512, 8 + r() * 30, 4 + r() * 14);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

// Wathura rali sandaha normal map
function rippleMap() {
    const n = 128, data = new Uint8Array(n * n * 4), k = Math.PI * 2 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = Math.cos(k * (3 * x + y)) + 0.6 * Math.cos(k * (7 * x - 4 * y));
        const dy = Math.cos(k * (2 * y - x)) + 0.6 * Math.cos(k * (5 * y + 6 * x));
        data.set([128 + dx * 40, 128 + dy * 40, 235, 255], (y * n + x) * 4);
    }
    const t = new THREE.DataTexture(data, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
}

export function createGardens(scene) {
    const garden = new THREE.Group();
    garden.name = 'Royal Water Gardens';
    scene.add(garden);
    const fountains = [], random = rng(99);

    const textured = (color, opts, roughness = 0.95) => {
        const map = texture(color, opts);
        return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness });
    };
    const brick = textured(0x925b3d, { bricks: true, seed: 5 });
    const stone = textured(0x938b72, { seed: 13 });
    const path = textured(0xbcaa82, { seed: 21 }, 1);
    const bed = textured(0x3f5a48, { seed: 29 }, 1);
    const flat = color => new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide });
    const ripple = rippleMap();
    const water = new THREE.MeshPhysicalMaterial({
        color: 0x3d7a72, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.72,
        normalMap: ripple, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false
    });

    function add(geometry, material, x, y, z) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = mesh.receiveShadow = true;
        garden.add(mesh);
        return mesh;
    }

    // Texture eka size ekata anuwa tile wena box ekak
    function box(w, h, d, x, y, z, material, tile = 4) {
        const geometry = new THREE.BoxGeometry(w, h, d);
        const uv = geometry.attributes.uv;
        const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
        for (let i = 0; i < uv.count; i++) {
            const [u, v] = sizes[Math.floor(i / 4)];
            uv.setXY(i, uv.getX(i) * u / tile, uv.getY(i) * v / tile);
        }
        return add(geometry, material, x, y, z);
    }

    // PATHS + gal kerb
    box(310, 0.12, 14, -285, 0.06, 0, path);
    for (const s of [-7.2, 7.2]) box(310, 0.28, 0.45, -285, 0.14, s, stone);
    for (const x of [-290, -390]) box(9, 0.1, 145, x, 0.05, 0, path);

    // POOLS
    const lilies = [];
    for (const { x, z, w, d } of pools) {
        box(w, 0.2, d, x, 0.1, z, bed);
        for (const s of [-1, 1]) {
            box(w, 0.75, 1.2, x, 0.375, z + s * (d / 2 - 0.6), brick);
            box(1.2, 0.75, d - 2.4, x + s * (w / 2 - 0.6), 0.375, z, brick);
            box(w + 0.3, 0.16, 1.5, x, 0.83, z + s * (d / 2 - 0.6), stone);
            box(1.5, 0.16, d - 2.7, x + s * (w / 2 - 0.6), 0.83, z, stone);
        }
        // athule piyagata
        box(w - 2.4, 0.2, 0.8, x, 0.3, z - d / 2 + 1.6, stone);
        box(w - 2.4, 0.2, 0.8, x, 0.3, z + d / 2 - 1.6, stone);

        const plane = new THREE.PlaneGeometry(w - 2.4, d - 2.4);
        const uv = plane.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 7, uv.getY(i) * d / 7);
        add(plane, water, x, 0.56, z).rotation.x = -Math.PI / 2;

        for (let i = 0; i < 14; i++) {
            const lx = x + (random() < 0.5 ? -1 : 1) * random() * Math.max(0, w / 2 - 3);
            const lz = z + (random() < 0.5 ? -1 : 1) * random() * Math.max(0, d / 2 - 3);
            if (Math.hypot(lx - x, lz - z) > 3) lilies.push([lx, lz]);
        }

        // Wathura mal gal thatiya (sidru sahitha)
        add(new THREE.CylinderGeometry(1.1, 1.3, 0.5, 24), stone, x, 0.45, z);
        for (let i = 0; i < 9; i++) {
            const a = i * Math.PI / 4, r = i === 8 ? 0 : 0.65;
            add(new THREE.CircleGeometry(0.08, 8), flat(0x1c1a15),
                x + Math.cos(a) * r, 0.705, z + Math.sin(a) * r).rotation.x = -Math.PI / 2;
        }
        createFountain(x, z);
    }

    // Instanced vasthu: eka draw call ekakin godak
    function scatter(geometry, material, points, y, scale = () => 1) {
        const mesh = new THREE.InstancedMesh(geometry, material, points.length);
        const dummy = new THREE.Object3D();
        points.forEach(([x, z], i) => {
            const s = scale(i);
            dummy.position.set(x, y * s, z);
            dummy.rotation.y = i * 2.4;
            dummy.scale.setScalar(s);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.castShadow = mesh.receiveShadow = true;
        garden.add(mesh);
    }

    // NELUM KOLA + MAL
    const pad = new THREE.CircleGeometry(0.6, 16, 0.3, Math.PI * 2 - 0.6).rotateX(-Math.PI / 2);
    scatter(pad, flat(0x47702f), lilies, 0.58);
    scatter(new THREE.ConeGeometry(0.22, 0.3, 8, 1, true).rotateX(Math.PI), flat(0xe58aa8),
        lilies.filter((_, i) => i % 4 === 0), 0.76);

    // GAS saha THANAKOLA (path, pool, wall walin eeth)
    const free = (x, z, m) =>
        Math.abs(z) > 8 + m && [-290, -390].every(px => Math.abs(x - px) > 5 + m) &&
        [...pools, ...walls].every(o => Math.abs(x - o.x) > o.w / 2 + m || Math.abs(z - o.z) > o.d / 2 + m);
    function spots(count, margin) {
        const out = [];
        for (let i = 0; i < count * 8 && out.length < count; i++) {
            const x = -440 + random() * 310, z = -75 + random() * 150;
            if (free(x, z, margin)) out.push([x, z]);
        }
        return out;
    }
    const trees = spots(90, 4), size = i => 0.75 + (i % 7) * 0.09;
    scatter(new THREE.CylinderGeometry(0.25, 0.5, 4, 8), flat(0x5b4430), trees, 2, size);
    [[0, 5, 0, 2.4, 0x3f6b2c], [1.5, 4.4, 0.6, 1.7, 0x4d7a33], [-1.3, 4.6, -0.8, 1.8, 0x355c27]]
        .forEach(([dx, y, dz, r, color]) => {
            const leaves = new THREE.IcosahedronGeometry(r, 2);
            const p = leaves.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
                const k = 1 + 0.22 * Math.sin(vx * 5) * Math.sin(vy * 6) * Math.sin(vz * 4 + 1);
                p.setXYZ(i, vx * k + dx, vy * k * 0.75, vz * k + dz);
            }
            leaves.computeVertexNormals();
            scatter(leaves, flat(color), trees, y, size);
        });
    scatter(new THREE.ConeGeometry(0.3, 0.6, 5), flat(0x5f8038), spots(900, 1), 0.3, size);

    // OUTER WALLS
    for (const wall of walls) {
        box(wall.w + 0.4, 0.5, wall.d + 0.4, wall.x, 0.25, wall.z, stone);
        box(wall.w, 3, wall.d, wall.x, 1.5, wall.z, brick);
        box(wall.w + 0.2, 0.25, wall.d + 0.2, wall.x, 3.1, wall.z, stone);
    }

    // ENTRANCE PILLARS
    for (const z of [-9, 9]) {
        box(3.8, 0.6, 3.8, -435, 0.3, z, stone);
        box(3, 5, 3, -435, 2.5, z, brick);
        box(3.8, 0.4, 3.8, -435, 5.2, z, stone);
        box(2.6, 0.5, 2.6, -435, 5.65, z, brick);
    }

    // FOUNTAINS
    function createFountain(x, z) {
        const count = 270;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
        const particles = new THREE.Points(geometry, new THREE.PointsMaterial({
            color: 0xdff4ff, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false
        }));
        particles.frustumCulled = false;
        garden.add(particles);
        const phases = Float32Array.from({ length: count }, Math.random);
        fountains.push({ x, z, count, geometry, phases });
    }

    let time = 0;
    function update(delta) {
        time += Math.min(delta, 0.05);
        ripple.offset.set(time * 0.025, time * 0.015);
        for (const { x, z, count, geometry, phases } of fountains) {
            const attribute = geometry.attributes.position;
            for (let i = 0; i < count; i++) {
                const t = (time * 0.9 + phases[i]) % 1;
                const jet = i % 9, a = jet * Math.PI / 4;
                const start = jet === 8 ? 0 : 0.65;
                const r = start + (jet === 8 ? 0.15 : 0.9) * t;
                const h = (jet === 8 ? 10 : 6) * t * (1 - t);
                attribute.setXYZ(i, x + Math.cos(a) * r, 0.71 + h, z + Math.sin(a) * r);
            }
            attribute.needsUpdate = true;
        }
    }
    update(0);

    return { model: garden, update };
}