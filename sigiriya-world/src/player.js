
import * as THREE from 'three';

import { PointerLockControls } from
    'three/addons/controls/PointerLockControls.js';

import { createCharacter } from './character.js';

// Terrain height

function getTerrainHeight(x, z) {

    const distance =
        Math.sqrt(x * x + z * z);

    const hills =

        Math.sin(x * 0.008) *
        Math.cos(z * 0.006) * 12 +

        Math.sin(
            x * 0.025 + z * 0.015
        ) * 4 +

        Math.cos(z * 0.04) * 1.5;

    return hills *
        THREE.MathUtils.smoothstep(
            distance, 130, 250
        );
}

export function createPlayer(
    camera,
    renderer,
    orbitControls,
    scene
) {

    // Pointer controls

    const pointer =
        new PointerLockControls(
            camera,
            renderer.domElement
        );

    pointer.minPolarAngle = 0.4;

    pointer.maxPolarAngle = 1.7;

    // Character

    const character = createCharacter();

    scene.add(character.model);

    character.model.visible = false;

    const keys = {};

    let mode = 'third';

    const position = new THREE.Vector3();

    const forward = new THREE.Vector3();

    const right = new THREE.Vector3();

    const movement = new THREE.Vector3();

    const direction = new THREE.Vector3();

    const target = new THREE.Vector3();

    const up = new THREE.Vector3(0, 1, 0);

    const savedPosition = new THREE.Vector3();

    const savedTarget = new THREE.Vector3();

    // Explore button

    const button = document.createElement('button');

    button.textContent = 'Explore World';

    Object.assign(button.style, {

        position: 'absolute',

        right: '30px',

        top: '30px',

        padding: '14px 22px',

        background: '#18251cdd',

        color: '#fff',

        border: '1px solid #ffffff44',

        borderRadius: '8px',

        cursor: 'pointer',

        zIndex: '100',

        fontSize: '14px'

    });

    document.body.appendChild(button);

    // Crosshair

    const crosshair =
        document.createElement('div');

    Object.assign(crosshair.style, {

        position: 'absolute',

        top: '50%',

        left: '50%',

        transform: 'translate(-50%, -50%)',

        width: '5px',

        height: '5px',

        background: 'white',

        borderRadius: '50%',

        display: 'none',

        pointerEvents: 'none',

        zIndex: '100'

    });

    document.body.appendChild(crosshair);

    const hud =
        document.getElementById('controls');

    function updateHUD() {

        character.model.visible =
            pointer.isLocked && mode === 'third';

        crosshair.style.display =

            pointer.isLocked && mode === 'first'

                ? 'block'
                : 'none';

        if (hud) {

            hud.textContent =

                mode === 'third'

                ? 'Third Person | WASD: Move | Shift: Run | V: Camera | ESC: Exit'

                : 'First Person | WASD: Move | Shift: Run | V: Camera | ESC: Exit';

        }
    }

    // Start exploration

    button.addEventListener('click', () => {

        pointer.lock();

    });

    pointer.addEventListener('lock', () => {

        savedPosition.copy(camera.position);

        savedTarget.copy(orbitControls.target);

        orbitControls.enabled = false;

        position.set(
            0, getTerrainHeight(0, 220), 220
        );

        character.model.position.copy(position);

        character.model.rotation.y = Math.PI;

        camera.position.set(
            0, position.y + 1.6, 225
        );

        camera.lookAt(
            0, position.y + 1.6, 0
        );

        mode = 'third';

        button.style.display = 'none';

        updateHUD();
    });

    // Exit exploration

    pointer.addEventListener('unlock', () => {

        Object.keys(keys).forEach(
            key => keys[key] = false
        );

        character.model.visible = false;

        crosshair.style.display = 'none';

        button.style.display = 'block';

        camera.position.copy(savedPosition);

        orbitControls.target.copy(savedTarget);

        orbitControls.enabled = true;

        orbitControls.update();

        if (hud) {

            hud.textContent =
                'Left Click: Rotate | Right Click: Pan | Scroll: Zoom';

        }
    });

    // Keyboard controls

    document.addEventListener('keydown', event => {

        if (!pointer.isLocked) return;

        keys[event.code] = true;

        if (event.code === 'KeyV' && !event.repeat) {

            mode =
                mode === 'third'
                    ? 'first'
                    : 'third';

            updateHUD();
        }
    });

    document.addEventListener('keyup', event => {

        keys[event.code] = false;

    });

    window.addEventListener('blur', () => {

        Object.keys(keys).forEach(
            key => keys[key] = false
        );

    });

    // Player update

    function update(delta) {

        if (!pointer.isLocked) return;

        delta = Math.min(delta, 0.05);

        const running =
            Boolean(
                keys.ShiftLeft || keys.ShiftRight
            );

        const speed = running ? 8 : 3.5;

        camera.getWorldDirection(direction);

        forward.copy(direction);

        forward.y = 0;

        forward.normalize();

        right.crossVectors(
            forward, up
        ).normalize();

        movement.set(0, 0, 0);

        if (keys.KeyW) movement.add(forward);

        if (keys.KeyS) movement.sub(forward);

        if (keys.KeyA) movement.sub(right);

        if (keys.KeyD) movement.add(right);

        let moving = movement.lengthSq() > 0;

        if (moving) {

            movement.normalize();

            const nextX =
                THREE.MathUtils.clamp(

                    position.x +
                    movement.x * speed * delta,

                    -900, 900

                );

            const nextZ =
                THREE.MathUtils.clamp(

                    position.z +
                    movement.z * speed * delta,

                    -900, 900

                );

            // Basic rock collision

            const distance = Math.sqrt(
                nextX * nextX + nextZ * nextZ
            );

            if (distance >= 115) {

                position.x = nextX;

                position.z = nextZ;

            } else {

                moving = false;

            }

            // Face movement direction

            let desiredAngle = Math.atan2(
                movement.x,
                movement.z
            );

            const currentAngle =
                character.model.rotation.y;

            const difference =

                Math.atan2(

                    Math.sin(desiredAngle - currentAngle),

                    Math.cos(desiredAngle - currentAngle)

                );

            character.model.rotation.y +=

                difference *

                Math.min(delta * 12, 1);
        }

        // Terrain following

        position.y = getTerrainHeight(
            position.x,
            position.z
        );

        character.model.position.copy(
            position
        );

        character.animate(
            delta, moving, running
        );

        // Camera system

        if (mode === 'first') {

            camera.position.copy(position);

            camera.position.y += 1.67;

        } else {

            target.copy(position);

            target.y += 1.5;

            camera.position.copy(target);

            camera.position.addScaledVector(
                direction,
                -4.5
            );

            camera.position.y += 0.3;

            const minimumHeight =

                getTerrainHeight(

                    camera.position.x,

                    camera.position.z

                ) + 0.25;

            camera.position.y = Math.max(
                camera.position.y,
                minimumHeight
            );
        }
    }

    return {

        update,

        isActive: () => pointer.isLocked

    };
}
