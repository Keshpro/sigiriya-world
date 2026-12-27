
import * as THREE from 'three';

import {

    boulderLocations,

    getTerrainHeight

} from './terrain.js';

export function createBoulderGardens(scene) {

    const group = new THREE.Group();

    group.name = 'Boulder Gardens';

    scene.add(group);

    // ======================================
    // MATERIALS
    // ======================================

    const rockMaterial =

        new THREE.MeshStandardMaterial({

            vertexColors: true,

            roughness: 0.98,

            metalness: 0

        });

    const stoneMaterial =

        new THREE.MeshStandardMaterial({

            color: 0x97866e,

            roughness: 0.95

        });

    const brickMaterial =

        new THREE.MeshStandardMaterial({

            color: 0x845337,

            roughness: 1

        });

    // ======================================
    // PROCEDURAL ROCK GENERATOR
    // ======================================

    function createRock(
        x, y, z,
        width, height, depth,
        seed = 1
    ) {

        const geometry =

            new THREE.SphereGeometry(

                1,

                48,

                32

            );

        const position =

            geometry.attributes.position;

        const colors = [];

        const color = new THREE.Color();

        for (let i = 0; i < position.count; i++) {

            const px = position.getX(i);

            const py = position.getY(i);

            const pz = position.getZ(i);

            const noise =

                Math.sin(

                    px * 7 +

                    py * 4 +

                    seed

                ) * 0.065 +

                Math.cos(

                    pz * 9 +

                    py * 6

                ) * 0.035;

            const radius = 1 + noise;

            position.setXYZ(

                i,

                px * radius,

                py * radius,

                pz * radius

            );

            const base =

                0.35 +

                Math.sin(

                    px * 13 +

                    pz * 10 +

                    py * 6

                ) * 0.065;

            color.setRGB(

                base + 0.10,

                base + 0.055,

                base

            );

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

        const rock = new THREE.Mesh(

            geometry,

            rockMaterial

        );

        rock.position.set(
            x, y, z
        );

        rock.scale.set(

            width / 2,

            height / 2,

            depth / 2

        );

        rock.castShadow = true;

        rock.receiveShadow = true;

        group.add(rock);

        return rock;
    }

    // ======================================
    // BOULDER GARDENS
    // ======================================

    boulderLocations.forEach((data, index) => {

        const groundHeight =

            getTerrainHeight(

                data.x,

                data.z

            );

        const rock = createRock(

            data.x,

            groundHeight + data.h / 2 - 0.6,

            data.z,

            data.r * 2,

            data.h,

            data.r * 1.8,

            index * 2.7

        );

        rock.rotation.y = index * 0.9;

    });

    // ======================================
    // WALKABLE ROCK SHELTER
    // ======================================

    // Cave roof

    createRock(

        -168, 6.6, -66,

        31, 6, 19,

        11

    );

    // Smaller roof formations

    createRock(

        -175, 8.2, -67,

        15, 4, 12,

        17

    );

    // Cave floor

    const caveFloor = new THREE.Mesh(

        new THREE.BoxGeometry(

            15, 0.14, 13

        ),

        stoneMaterial

    );

    caveFloor.position.set(

        -168, 0.07, -65

    );

    caveFloor.receiveShadow = true;

    group.add(caveFloor);

    // ======================================
    // ANCIENT BOULDER ARCHWAY
    // ======================================

    createRock(

        -184, 9, 0,

        8, 4, 24,

        21

    );

    // ======================================
    // BOX HELPER
    // ======================================

    function box(
        w, h, d,
        x, y, z,
        material
    ) {

        const mesh = new THREE.Mesh(

            new THREE.BoxGeometry(
                w, h, d
            ),

            material

        );

        mesh.position.set(
            x, y, z
        );

        mesh.castShadow = true;

        mesh.receiveShadow = true;

        group.add(mesh);

        return mesh;
    }

    // ======================================
    // ANCIENT STAIRWAY
    // ======================================

    const totalSteps = 8;

    for (let i = 0; i < totalSteps; i++) {

        const height =

            (i + 1) * 0.3;

        const x =

            -142 + i * 3 + 1.5;

        box(

            3,

            height + 0.08,

            10,

            x,

            height / 2,

            0,

            stoneMaterial

        );

        // Stairway side borders

        for (const z of [-5.6, 5.6]) {

            box(

                3,

                height + 0.45,

                0.7,

                x,

                (height + 0.45) / 2,

                z,

                brickMaterial

            );
        }
    }

    // Landing platform

    box(

        3, 2.48, 10,

        -116.5, 1.2, 0,

        stoneMaterial

    );

    return {

        model: group

    };
}
