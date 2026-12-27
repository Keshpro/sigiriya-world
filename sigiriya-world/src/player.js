
import * as THREE from 'three';

import { PointerLockControls } from
    'three/addons/controls/PointerLockControls.js';

import { createCharacter } from './character.js';

import {

    getTerrainHeight,

    isBlocked

} from './terrain.js';

export function createPlayer(
    camera,
    renderer,
    orbitControls,
    scene
) {

    const pointer = new PointerLockControls(

        camera,

        renderer.domElement

    );

    pointer.minPolarAngle = 0.4;

    pointer.maxPolarAngle = 1.7;

    const character = createCharacter();

    scene.add(character.model);

    character.model.visible = false;

    const keys = {};

    let mode = 'third';

    const position = new THREE.Vector3();

    const forward = new THREE.Vector3();

    const right = new THREE.Vector3();

    const direction = new THREE.Vector3();

    const movement = new THREE.Vector3();

    const target = new THREE.Vector3();

    const up = new THREE.Vector3(0, 1, 0);

    const savedPosition = new THREE.Vector3();

    const savedTarget = new THREE.Vector3();

    // EXPLORE BUTTON

    const button =
        document.createElement('button');

    button.textContent = 'Explore World';

    Object.assign(button.style, {

        position: 'absolute',

        right: '30px',

        top: '30px',

        padding: '14px 22px',

        background: '#18251cdd',

        color: '#ffffff',

        border: '1px solid #ffffff44',

        borderRadius: '8px',

        cursor: 'pointer',

        zIndex: '100'

    });

    document.body.appendChild(button);

    // CROSSHAIR

    const crosshair =
        document.createElement('div');

    Object.assign(crosshair.style, {

        position: 'absolute',

        top: '50%',

        left: '50%',

        width: '5px',

        height: '5px',

        transform: 'translate(-50%, -50%)',

        background: '#ffffff',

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

                `${mode === 'third' ? 'Third Person' : 'First Person'} | WASD: Move | Shift: Run | V: Camera | E: Interact | ESC: Exit`;

        }
    }

    button.addEventListener('click', () => {

        pointer.lock();

    });

    // START EXPLORATION

    let hasSpawned = false;

    pointer.addEventListener('lock', () => {

        savedPosition.copy(camera.position);

        savedTarget.copy(orbitControls.target);

        orbitControls.enabled = false;

        if (!hasSpawned) {

            position.set(

                -425,

                getTerrainHeight(-425, 0),

                0

            );

            hasSpawned = true;
        }

        character.model.position.copy(position);

        character.model.rotation.y =

            Math.PI / 2;

        camera.position.set(

            position.x - 5,

            position.y + 1.6,

            position.z

        );

        camera.lookAt(

            position.x + 10,

            position.y + 1.6,

            position.z

        );

        mode = 'third';

        button.style.display = 'none';

        updateHUD();

    });

    // EXIT EXPLORATION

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

    // KEYBOARD

    document.addEventListener('keydown', event => {

        if (!pointer.isLocked) return;

        keys[event.code] = true;

        if (

            event.code === 'KeyV' &&

            !event.repeat

        ) {

            mode = mode === 'third'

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

    // PLAYER MOVEMENT

    function update(delta) {

        if (!pointer.isLocked) return;

        delta = Math.min(delta, 0.05);

        const running = Boolean(

            keys.ShiftLeft ||

            keys.ShiftRight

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

        let moving = false;

        if (movement.lengthSq() > 0) {

            movement.normalize();

            const nextX =

                THREE.MathUtils.clamp(

                    position.x +

                    movement.x * speed * delta,

                    -900,

                    900

                );

            const nextZ =

                THREE.MathUtils.clamp(

                    position.z +

                    movement.z * speed * delta,

                    -900,

                    900

                );

            function canMove(x, z) {

                if (isBlocked(x, z)) {

                    return false;

                }

                const nextHeight =

                    getTerrainHeight(x, z);

                return Math.abs(

                    nextHeight -

                    getTerrainHeight(

                        position.x,

                        position.z

                    )

                ) < 1;
            }

            if (canMove(nextX, position.z)) {

                moving ||= nextX !== position.x;

                position.x = nextX;

            }

            if (canMove(position.x, nextZ)) {

                moving ||= nextZ !== position.z;

                position.z = nextZ;

            }

            const desired = Math.atan2(

                movement.x,

                movement.z

            );

            const difference = Math.atan2(

                Math.sin(

                    desired -

                    character.model.rotation.y

                ),

                Math.cos(

                    desired -

                    character.model.rotation.y

                )

            );

            character.model.rotation.y +=

                difference *

                Math.min(delta * 12, 1);
        }

        position.y =

            getTerrainHeight(

                position.x,

                position.z

            );

        character.model.position.copy(
            position
        );

        character.animate(

            delta,

            moving,

            running

        );

        // CAMERA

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

            camera.position.y = Math.max(

                camera.position.y,

                getTerrainHeight(

                    camera.position.x,

                    camera.position.z

                ) + 0.25

            );
        }
    }

    return {

        update,

        isActive: () => pointer.isLocked,

        getPosition: () => position.clone()

    };
}
