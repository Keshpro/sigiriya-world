
import * as THREE from 'three';

import { OrbitControls } from
    'three/addons/controls/OrbitControls.js';

import { createEnvironment } from './environment.js';

import { createGardens } from './gardens.js';

import { createBoulderGardens } from './boulders.js';

import { createPlayer } from './player.js';

import { createNPCSystem } from './npc.js';

import './style.css';

// ==========================================
// SCENE
// ==========================================

const scene = new THREE.Scene();

scene.background =
    new THREE.Color(0x9fc8e5);

scene.fog =
    new THREE.Fog(0x9fc8e5, 500, 2000);

// ==========================================
// CAMERA
// ==========================================

const camera =

    new THREE.PerspectiveCamera(

        60,

        window.innerWidth / window.innerHeight,

        0.1,

        3000

    );

camera.position.set(
    -520, 300, 350
);

// ==========================================
// RENDERER
// ==========================================

const renderer =

    new THREE.WebGLRenderer({

        antialias: true

    });

renderer.setSize(

    window.innerWidth,

    window.innerHeight

);

renderer.setPixelRatio(

    Math.min(window.devicePixelRatio, 2)

);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type =
    THREE.PCFSoftShadowMap;

renderer.toneMapping =
    THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.1;

document.body.appendChild(
    renderer.domElement
);

// ==========================================
// ORBIT CONTROLS
// ==========================================

const controls = new OrbitControls(

    camera,

    renderer.domElement

);

controls.target.set(-160, 65, 0);

controls.enableDamping = true;

controls.dampingFactor = 0.05;

controls.minDistance = 30;

controls.maxDistance = 1200;

controls.maxPolarAngle =
    Math.PI / 2 - 0.02;

controls.update();

// ==========================================
// LIGHTING
// ==========================================

scene.add(

    new THREE.AmbientLight(

        0xffffff, 0.8

    )

);

scene.add(

    new THREE.HemisphereLight(

        0xb7dcff,

        0x52613b,

        1.5

    )

);

const sun = new THREE.DirectionalLight(

    0xffeed2, 3

);

sun.position.set(

    -100, 350, 150

);

sun.target.position.set(

    -180, 0, 0

);

scene.add(sun.target);

sun.castShadow = true;

sun.shadow.mapSize.set(

    2048, 2048

);

sun.shadow.camera.left = -350;

sun.shadow.camera.right = 350;

sun.shadow.camera.top = 350;

sun.shadow.camera.bottom = -350;

sun.shadow.camera.near = 1;

sun.shadow.camera.far = 1000;

sun.shadow.normalBias = 0.3;

scene.add(sun);

// ==========================================
// ENVIRONMENT
// ==========================================

createEnvironment(scene);

// ==========================================
// SIGIRIYA ROCK
// ==========================================

const segments = 256;

const layers = 140;

const positions = [];

const indices = [];

const colors = [];

const uvs = [];

const profile = [

    [0.00, 1.20],

    [0.08, 1.10],

    [0.20, 0.96],

    [0.40, 0.91],

    [0.65, 0.87],

    [0.85, 0.77],

    [0.95, 0.73],

    [1.00, 0.70]

];

function getRadius(t) {

    for (let i = 1; i < profile.length; i++) {

        if (t <= profile[i][0]) {

            const start = profile[i - 1];

            const end = profile[i];

            return THREE.MathUtils.lerp(

                start[1],

                end[1],

                (t - start[0]) /

                (end[0] - start[0])

            );
        }
    }

    return 0.70;
}

// Rock geometry

for (let y = 0; y <= layers; y++) {

    const t = y / layers;

    const radius = getRadius(t);

    for (let i = 0; i <= segments; i++) {

        const angle =

            i / segments * Math.PI * 2;

        const formation =

            Math.sin(angle * 3 + 0.8) * 9 +

            Math.cos(angle * 5 - t * 3) * 5 +

            Math.sin(angle * 11 + t * 8) * 2.5;

        const detail =

            Math.sin(angle * 35 + t * 50) * 0.8 +

            Math.cos(angle * 71 - t * 95) * 0.4;

        const x =

            Math.cos(angle) *

            (85 * radius + formation + detail)

            + Math.sin(t * 2) * 10;

        const z =

            Math.sin(angle) *

            (65 * radius + formation + detail)

            + Math.cos(t * 3) * 5;

        positions.push(
            x,
            t * 180,
            z
        );

        uvs.push(
            i / segments,
            t
        );

        const grain = Math.sin(

            angle * 55 + t * 120

        ) * 0.035;

        const stain = Math.sin(

            angle * 12 + t * 14

        ) * 0.065;

        const base =
            0.38 + grain + stain;

        colors.push(

            base + 0.12,

            base + 0.045,

            base

        );
    }
}

// Rock triangles

for (let y = 0; y < layers; y++) {

    for (let i = 0; i < segments; i++) {

        const a =

            y * (segments + 1) + i;

        const b = a + 1;

        const c = a + segments + 1;

        const d = c + 1;

        indices.push(a, c, b);

        indices.push(b, c, d);

    }
}

// Summit geometry

const center = positions.length / 3;

positions.push(

    Math.sin(2) * 10,

    180,

    Math.cos(3) * 5

);

colors.push(
    0.44, 0.38, 0.30
);

uvs.push(
    0.5, 0.5
);

const topStart =
    layers * (segments + 1);

for (let i = 0; i < segments; i++) {

    indices.push(

        center,

        topStart + i + 1,

        topStart + i

    );
}

// ==========================================
// PROCEDURAL ROCK TEXTURE
// ==========================================

const canvas =

    document.createElement('canvas');

canvas.width = 512;

canvas.height = 512;

const context =
    canvas.getContext('2d');

const pixels =
    context.createImageData(512, 512);

for (let y = 0; y < 512; y++) {

    for (let x = 0; x < 512; x++) {

        const index =
            (y * 512 + x) * 4;

        const noise =

            Math.sin(

                x * 0.091 +

                Math.sin(y * 0.018) * 5

            ) * 25;

        const value =

            150 + noise + Math.random() * 60;

        pixels.data[index] = value;

        pixels.data[index + 1] = value;

        pixels.data[index + 2] = value;

        pixels.data[index + 3] = 255;
    }
}

context.putImageData(
    pixels, 0, 0
);

const rockTexture =
    new THREE.CanvasTexture(canvas);

rockTexture.wrapS =
    THREE.RepeatWrapping;

rockTexture.wrapT =
    THREE.RepeatWrapping;

rockTexture.repeat.set(
    6, 4
);

// ==========================================
// BUFFER GEOMETRY
// ==========================================

const geometry =
    new THREE.BufferGeometry();

geometry.setAttribute(

    'position',

    new THREE.Float32BufferAttribute(

        positions, 3

    )

);

geometry.setAttribute(

    'color',

    new THREE.Float32BufferAttribute(

        colors, 3

    )

);

geometry.setAttribute(

    'uv',

    new THREE.Float32BufferAttribute(

        uvs, 2

    )

);

geometry.setIndex(indices);

geometry.computeVertexNormals();

const material =
    new THREE.MeshStandardMaterial({

        vertexColors: true,

        bumpMap: rockTexture,

        bumpScale: 0.9,

        roughness: 0.96,

        metalness: 0

    });

const rock = new THREE.Mesh(

    geometry,

    material

);

rock.name = 'Sigiriya Rock';

rock.castShadow = true;

rock.receiveShadow = true;

scene.add(rock);

// ==========================================
// ROYAL WATER GARDENS
// ==========================================

const gardens =
    createGardens(scene);

// ==========================================
// BOULDER GARDENS
// ==========================================

const boulderGardens =
    createBoulderGardens(scene);

// ==========================================
// PLAYER
// ==========================================

const player = createPlayer(

    camera,

    renderer,

    controls,

    scene

);

// ==========================================
// NPC SYSTEM
// ==========================================

const npcSystem =
    createNPCSystem(scene);

// ==========================================
// VERSION HUD
// ==========================================

const versionLabel =

    document.querySelector('#hud span');

if (versionLabel) {

    versionLabel.textContent =

        'Version 0.7 | Boulder Gardens';

}

// ==========================================
// GAME LOOP
// ==========================================

let previousTime = performance.now();

function animate() {

    requestAnimationFrame(animate);

    const currentTime =
        performance.now();

    const delta = Math.min(

        (currentTime - previousTime) / 1000,

        0.05

    );

    previousTime = currentTime;

    gardens.update(delta);

    npcSystem.update(delta);

    if (player.isActive()) {

        player.update(delta);

    } else {

        controls.update();

    }

    renderer.render(

        scene,

        camera

    );
}

animate();

// ==========================================
// WINDOW RESIZE
// ==========================================

window.addEventListener('resize', () => {

    camera.aspect =

        window.innerWidth /

        window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(

        window.innerWidth,

        window.innerHeight

    );
});
