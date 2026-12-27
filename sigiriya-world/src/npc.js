
import * as THREE from 'three';

import { createCharacter } from './character.js';

// ==========================================
// TERRAIN HEIGHT
// ==========================================

function getTerrainHeight(x, z) {

    const distance = Math.sqrt(
        x * x + z * z
    );

    const hills =

        Math.sin(x * 0.008) *
        Math.cos(z * 0.006) * 12 +

        Math.sin(
            x * 0.025 + z * 0.015
        ) * 4 +

        Math.cos(z * 0.04) * 1.5;

    return hills *
        THREE.MathUtils.smoothstep(
            distance,
            130,
            250
        );
}

// ==========================================
// NPC MANAGER
// ==========================================

export function createNPCSystem(scene) {

    const npcs = [];

    const NPC_COUNT = 20;

    const clothingColors = [

        0xc6ad78,

        0x8a623b,

        0xc5c0a5,

        0x76543c,

        0x9c7950,

        0x8a8962

    ];

    // ======================================
    // RANDOM DESTINATION
    // ======================================

    function chooseDestination(npc) {

        const currentAngle = Math.atan2(
            npc.model.position.z,
            npc.model.position.x
        );

        const angle =

            currentAngle +

            (Math.random() - 0.5) * 0.35;

        const radius =
            135 + Math.random() * 45;

        npc.destination.set(

            Math.cos(angle) * radius,

            0,

            Math.sin(angle) * radius

        );

        npc.state = 'walking';
    }

    // ======================================
    // SPAWN NPC
    // ======================================

    function spawnNPC(index) {

        const character =
            createCharacter();

        const model =
            character.model;

        model.name = `NPC_${index + 1}`;

        // Random height

        const scale =
            0.90 + Math.random() * 0.15;

        model.scale.setScalar(scale);

        // Different clothing colours

        const clothingColor =

            clothingColors[

                index % clothingColors.length

            ];

        model.traverse(object => {

            if (

                object.isMesh &&

                object.material?.color &&

                object.material.color.getHex()
                    === 0xc6ad78

            ) {

                object.material =
                    object.material.clone();

                object.material.color.setHex(
                    clothingColor
                );
            }
        });

        // Spawn position

        const angle =

            index / NPC_COUNT *

            Math.PI * 2;

        const radius =
            135 + Math.random() * 35;

        const x =
            Math.cos(angle) * radius;

        const z =
            Math.sin(angle) * radius;

        model.position.set(

            x,

            getTerrainHeight(x, z),

            z

        );

        scene.add(model);

        const npc = {

            model,

            character,

            destination:
                new THREE.Vector3(),

            direction:
                new THREE.Vector3(),

            speed:
                0.8 + Math.random() * 0.7,

            state:
                'idle',

            idleTime:
                Math.random() * 5

        };

        npcs.push(npc);
    }

    // ======================================
    // CREATE ALL NPCS
    // ======================================

    for (let i = 0; i < NPC_COUNT; i++) {

        spawnNPC(i);

    }

    // ======================================
    // UPDATE INDIVIDUAL NPC
    // ======================================

    function updateNPC(npc, delta) {

        // Idle behaviour

        if (npc.state === 'idle') {

            npc.idleTime -= delta;

            npc.character.animate(
                delta,
                false,
                false
            );

            if (npc.idleTime <= 0) {

                chooseDestination(npc);

            }

            return;
        }

        // Walking direction

        npc.direction.subVectors(

            npc.destination,

            npc.model.position

        );

        npc.direction.y = 0;

        const distance =
            npc.direction.length();

        // Destination reached

        if (distance < 0.6) {

            npc.state = 'idle';

            npc.idleTime =
                2 + Math.random() * 8;

            return;
        }

        npc.direction.normalize();

        const step = Math.min(

            npc.speed * delta,

            distance

        );

        const nextX =

            npc.model.position.x +

            npc.direction.x * step;

        const nextZ =

            npc.model.position.z +

            npc.direction.z * step;

        // Avoid walking into the rock

        const rockDistance = Math.sqrt(

            nextX * nextX +

            nextZ * nextZ

        );

        if (rockDistance < 125) {

            chooseDestination(npc);

            npc.character.animate(
                delta,
                false,
                false
            );

            return;
        }

        // Move NPC

        npc.model.position.x = nextX;

        npc.model.position.z = nextZ;

        npc.model.position.y =

            getTerrainHeight(
                nextX,
                nextZ
            );

        // Rotate towards movement direction

        const desiredAngle = Math.atan2(

            npc.direction.x,

            npc.direction.z

        );

        const currentAngle =
            npc.model.rotation.y;

        const difference = Math.atan2(

            Math.sin(
                desiredAngle - currentAngle
            ),

            Math.cos(
                desiredAngle - currentAngle
            )

        );

        npc.model.rotation.y +=

            difference *

            Math.min(delta * 6, 1);

        // Play walking animation

        npc.character.animate(

            delta * 0.45,

            true,

            false

        );
    }

    // ======================================
    // UPDATE ALL NPCS
    // ======================================

    function update(delta) {

        delta = Math.min(delta, 0.05);

        for (const npc of npcs) {

            updateNPC(npc, delta);

        }
    }

    return {

        update,

        npcs,

        count: NPC_COUNT

    };
}
