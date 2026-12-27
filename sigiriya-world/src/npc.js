
import * as THREE from 'three';

import { createCharacter } from './character.js';

import {

    getTerrainHeight,

    isBlocked

} from './terrain.js';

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

    function chooseDestination(npc) {

        // NPCs walk between locations on the main avenue

        const x = -425 + Math.random() * 280;

        const z = (Math.random() - 0.5) * 10;

        npc.destination.set(
            x, 0, z
        );

        npc.state = 'walking';
    }

    function spawnNPC(index) {

        const character =
            createCharacter();

        const model =
            character.model;

        model.name = `NPC_${index + 1}`;

        model.scale.setScalar(

            0.9 + Math.random() * 0.15

        );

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

                    clothingColors[

                        index % clothingColors.length

                    ]

                );
            }
        });

        // Spawn along the central avenue

        const x =

            -415 + index / NPC_COUNT * 265;

        const z =

            (Math.random() - 0.5) * 10;

        model.position.set(

            x,

            getTerrainHeight(x, z),

            z

        );

        scene.add(model);

        npcs.push({

            model,

            character,

            destination: new THREE.Vector3(),

            direction: new THREE.Vector3(),

            state: 'idle',

            speed: 0.8 + Math.random() * 0.7,

            idleTime: Math.random() * 5

        });
    }

    for (let i = 0; i < NPC_COUNT; i++) {

        spawnNPC(i);

    }

    function update(delta) {

        delta = Math.min(delta, 0.05);

        for (const npc of npcs) {

            if (npc.state === 'idle') {

                npc.idleTime -= delta;

                npc.character.animate(

                    delta, false, false

                );

                if (npc.idleTime <= 0) {

                    chooseDestination(npc);

                }

                continue;
            }

            npc.direction.subVectors(

                npc.destination,

                npc.model.position

            );

            npc.direction.y = 0;

            const distance =
                npc.direction.length();

            if (distance < 0.6) {

                npc.state = 'idle';

                npc.idleTime =
                    2 + Math.random() * 8;

                continue;
            }

            npc.direction.normalize();

            const step = Math.min(

                distance,

                npc.speed * delta

            );

            const nextX =

                npc.model.position.x +

                npc.direction.x * step;

            const nextZ =

                npc.model.position.z +

                npc.direction.z * step;

            if (isBlocked(nextX, nextZ)) {

                npc.state = 'idle';

                npc.idleTime = 1;

                continue;
            }

            npc.model.position.set(

                nextX,

                getTerrainHeight(nextX, nextZ),

                nextZ

            );

            const desired = Math.atan2(

                npc.direction.x,

                npc.direction.z

            );

            const difference = Math.atan2(

                Math.sin(

                    desired - npc.model.rotation.y

                ),

                Math.cos(

                    desired - npc.model.rotation.y

                )

            );

            npc.model.rotation.y +=

                difference *

                Math.min(delta * 6, 1);

            npc.character.animate(

                delta * 0.45,

                true,

                false

            );
        }
    }

    return {

        update,

        npcs,

        count: NPC_COUNT

    };
}
