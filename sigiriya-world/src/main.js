
import * as THREE from 'three';

import { OrbitControls } from
    'three/addons/controls/OrbitControls.js';

import { createSigiriyaRock } from './rock.js';

import { createEnvironment } from './environment.js';

import { createGardens } from './gardens.js';

import { createBoulderGardens } from './boulders.js';

import { createGateway } from './gateway.js';

import { createPalace } from './palace.js';

import { createPlayer } from './player.js';

import { createNPCSystem } from './npc.js';

import { createQuestSystem } from './quests.js';

import './style.css';

// ==========================================
// 01. SCENE
// ==========================================

const scene = new THREE.Scene();

scene.background =
    new THREE.Color(0xa9cbe0);

scene.fog = new THREE.Fog(

    0xa9cbe0,

    650,

    2200

);

// ==========================================
// 02. CAMERA
// ==========================================

const camera =
    new THREE.PerspectiveCamera(

        60,

        window.innerWidth /

        window.innerHeight,

        0.1,

        3000

    );

camera.position.set(

    -520, 280, 350

);

// ==========================================
// 03. RENDERER
// ==========================================

const renderer =

    new THREE.WebGLRenderer({

        antialias: true,

        powerPreference: 'high-performance'

    });

renderer.setSize(

    window.innerWidth,

    window.innerHeight

);

renderer.setPixelRatio(

    Math.min(

        window.devicePixelRatio,

        1.75

    )

);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type =
    THREE.PCFSoftShadowMap;

renderer.toneMapping =
    THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.15;

renderer.outputColorSpace =
    THREE.SRGBColorSpace;

document.body.appendChild(

    renderer.domElement

);

// ==========================================
// 04. ORBIT CONTROLS
// ==========================================

const controls = new OrbitControls(

    camera,

    renderer.domElement

);

controls.target.set(

    -120, 75, 0

);

controls.enableDamping = true;

controls.dampingFactor = 0.05;

controls.minDistance = 30;

controls.maxDistance = 1500;

controls.maxPolarAngle =
    Math.PI / 2 - 0.02;

controls.update();

// ==========================================
// 05. CINEMATIC LIGHTING
// ==========================================

const ambient =

    new THREE.AmbientLight(

        0xffffff,

        0.45

    );

scene.add(ambient);

const hemisphere =

    new THREE.HemisphereLight(

        0xc3e0ff,

        0x6a6446,

        1.8

    );

scene.add(hemisphere);

// Main sunlight

const sun = new THREE.DirectionalLight(

    0xffe0ac,

    3.5

);

sun.position.set(

    -250, 350, 200

);

sun.target.position.set(

    -100, 80, 0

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

sun.shadow.camera.far = 1200;

sun.shadow.normalBias = 0.2;

sun.shadow.bias = -0.0001;

scene.add(sun);

// Soft secondary light

const fillLight =

    new THREE.DirectionalLight(

        0xb4d8ff,

        0.45

    );

fillLight.position.set(

    200, 120, -180

);

scene.add(fillLight);

// ==========================================
// 06. CREATE GAME WORLD
// ==========================================

// Terrain and forest

createEnvironment(scene);

// High-detail rock

createSigiriyaRock(scene);

// Historical structures

const gardens =

    createGardens(scene);

createBoulderGardens(scene);

createGateway(scene);

createPalace(scene);

// ==========================================
// 07. PLAYER SYSTEM
// ==========================================

const player = createPlayer(

    camera,

    renderer,

    controls,

    scene

);

// ==========================================
// 08. NPC SYSTEM
// ==========================================

const npcSystem =

    createNPCSystem(scene);

// ==========================================
// 09. STORY SYSTEM
// ==========================================

const questSystem = createQuestSystem(

    scene,

    player,

    npcSystem

);

// ==========================================
// 10. VERSION HUD
// ==========================================

const versionLabel =

    document.querySelector('#hud span');

if (versionLabel) {

    versionLabel.textContent =

        'Version 2.0 | Visual Upgrade';

}

// ==========================================
// 11. GAME LOOP
// ==========================================

let previousTime =

    performance.now();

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

    questSystem.update(delta);

    renderer.render(

        scene,

        camera

    );
}

animate();

// ==========================================
// 12. RESPONSIVE RENDERING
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
