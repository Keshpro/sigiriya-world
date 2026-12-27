
import * as THREE from 'three';

import {

    getTerrainHeight,

    isGardenArea

} from './terrain.js';

let seed = 2026;

function random() {

    seed = (

        Math.imul(1664525, seed)

        + 1013904223

    ) >>> 0;

    return seed / 4294967296;
}

export function createEnvironment(scene) {

    seed = 2026;

    // TERRAIN

    const geometry =
        new THREE.PlaneGeometry(

            2000,

            2000,

            200,

            200

        );

    geometry.rotateX(-Math.PI / 2);

    const position =
        geometry.attributes.position;

    const colors = [];

    const color = new THREE.Color();

    const grass =
        new THREE.Color(0x526b35);

    const lightGrass =
        new THREE.Color(0x71874a);

    const dryGround =
        new THREE.Color(0x897554);

    for (let i = 0; i < position.count; i++) {

        const x = position.getX(i);

        const z = position.getZ(i);

        position.setY(

            i,

            getTerrainHeight(x, z)

        );

        const variation =

            (Math.sin(x * 0.035) *

            Math.cos(z * 0.029) + 1) / 2;

        color.copy(grass);

        color.lerp(
            lightGrass, variation * 0.7
        );

        if (isGardenArea(x, z)) {

            color.lerp(dryGround, 0.7);

        }

        colors.push(

            color.r,

            color.g,

            color.b

        );
    }

    geometry.setAttribute(

        'color',

        new THREE.Float32BufferAttribute(
            colors, 3
        )

    );

    position.needsUpdate = true;

    geometry.computeVertexNormals();

    const terrain = new THREE.Mesh(

        geometry,

        new THREE.MeshStandardMaterial({

            vertexColors: true,

            roughness: 1

        })

    );

    terrain.receiveShadow = true;

    scene.add(terrain);

    // TREES

    const count = 1500;

    const trunks = new THREE.InstancedMesh(

        new THREE.CylinderGeometry(
            0.25, 0.55, 1, 6
        ),

        new THREE.MeshStandardMaterial({
            color: 0x534333,
            roughness: 1
        }),

        count

    );

    const leaves = new THREE.InstancedMesh(

        new THREE.IcosahedronGeometry(1, 1),

        new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 1,
            flatShading: true
        }),

        count * 3

    );

    trunks.castShadow = true;
    trunks.receiveShadow = true;

    leaves.castShadow = true;
    leaves.receiveShadow = true;

    const dummy = new THREE.Object3D();

    const leafColors = [

        0x324d20,

        0x45652a,

        0x587d35,

        0x637d40,

        0x28471f

    ];

    for (let i = 0; i < count; i++) {

        let x, z;

        do {

            x = (random() - 0.5) * 1800;

            z = (random() - 0.5) * 1800;

        } while (

            Math.hypot(x, z) < 160

            ||

            isGardenArea(x, z, 10)

        );

        const groundHeight =
            getTerrainHeight(x, z);

        const height =
            5 + random() * 9;

        const width =
            2 + random() * 2.8;

        const rotation =
            random() * Math.PI * 2;

        dummy.position.set(

            x,

            groundHeight + height / 2,

            z

        );

        dummy.rotation.set(
            0, rotation, 0
        );

        dummy.scale.set(
            1, height, 1
        );

        dummy.updateMatrix();

        trunks.setMatrixAt(
            i, dummy.matrix
        );

        for (let j = 0; j < 3; j++) {

            const angle =

                j / 3 * Math.PI * 2

                + rotation;

            dummy.position.set(

                x + Math.cos(angle) * width * 0.5,

                groundHeight + height + random() * 1.5,

                z + Math.sin(angle) * width * 0.5

            );

            dummy.rotation.set(

                random() * 2,

                rotation,

                random() * 2

            );

            dummy.scale.set(

                width,

                width * 0.7,

                width

            );

            dummy.updateMatrix();

            const index = i * 3 + j;

            leaves.setMatrixAt(

                index,

                dummy.matrix

            );

            leaves.setColorAt(

                index,

                new THREE.Color(

                    leafColors[

                        Math.floor(

                            random() * leafColors.length

                        )

                    ]

                )

            );
        }
    }

    trunks.instanceMatrix.needsUpdate = true;

    leaves.instanceMatrix.needsUpdate = true;

    leaves.instanceColor.needsUpdate = true;

    scene.add(trunks);

    scene.add(leaves);
}
