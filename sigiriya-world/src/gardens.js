
import * as THREE from 'three';

import { pools, walls } from './terrain.js';

export function createGardens(scene) {

    const garden = new THREE.Group();

    garden.name = 'Royal Water Gardens';

    scene.add(garden);

    const fountains = [];

    // MATERIALS

    const brick = new THREE.MeshStandardMaterial({

        color: 0x925b3d,

        roughness: 0.95

    });

    const stone = new THREE.MeshStandardMaterial({

        color: 0x938b72,

        roughness: 0.9

    });

    const pathMaterial =
        new THREE.MeshStandardMaterial({

            color: 0xbcaa82,

            roughness: 1

        });

    const waterMaterial =
        new THREE.MeshPhysicalMaterial({

            color: 0x387e89,

            roughness: 0.15,

            metalness: 0.1,

            transparent: true,

            opacity: 0.88,

            clearcoat: 1

        });

    // BOX HELPER

    function box(w, h, d, x, y, z, material) {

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

        garden.add(mesh);

        return mesh;
    }

    // MAIN ROYAL PATH

    box(

        310, 0.12, 14,

        -285, 0.06, 0,

        pathMaterial

    );

    // CROSS PATHS

    for (const x of [-290, -390]) {

        box(

            9, 0.12, 145,

            x, 0.06, 0,

            pathMaterial

        );
    }

    // POOL STRUCTURES

    for (const pool of pools) {

        const { x, z, w, d } = pool;

        // Foundation

        box(

            w, 0.2, d,

            x, 0.1, z,

            stone

        );

        // Side walls

        box(

            w, 0.75, 1.2,

            x, 0.375, z - d / 2 + 0.6,

            brick

        );

        box(

            w, 0.75, 1.2,

            x, 0.375, z + d / 2 - 0.6,

            brick

        );

        box(

            1.2, 0.75, d,

            x - w / 2 + 0.6, 0.375, z,

            brick

        );

        box(

            1.2, 0.75, d,

            x + w / 2 - 0.6, 0.375, z,

            brick

        );

        // Water surface

        const water = new THREE.Mesh(

            new THREE.PlaneGeometry(
                w - 2.4,
                d - 2.4
            ),

            waterMaterial

        );

        water.rotation.x = -Math.PI / 2;

        water.position.set(
            x, 0.51, z
        );

        water.receiveShadow = true;

        garden.add(water);
    }

    // OUTER BRICK WALLS

    for (const wall of walls) {

        box(

            wall.w,

            3,

            wall.d,

            wall.x,

            1.5,

            wall.z,

            brick

        );

        box(

            wall.w + 0.2,

            0.25,

            wall.d + 0.2,

            wall.x,

            3.1,

            wall.z,

            stone

        );
    }

    // ENTRANCE PILLARS

    for (const z of [-9, 9]) {

        box(

            3, 5, 3,

            -435, 2.5, z,

            brick

        );

        box(

            3.8, 0.4, 3.8,

            -435, 5.2, z,

            stone

        );
    }

    // FOUNTAIN PARTICLES

    function createFountain(x, z) {

        const count = 120;

        const positions =
            new Float32Array(count * 3);

        const angles =
            new Float32Array(count);

        const phases =
            new Float32Array(count);

        for (let i = 0; i < count; i++) {

            angles[i] =
                Math.random() * Math.PI * 2;

            phases[i] =
                Math.random();

        }

        const geometry =
            new THREE.BufferGeometry();

        geometry.setAttribute(

            'position',

            new THREE.BufferAttribute(
                positions, 3
            )

        );

        const material =
            new THREE.PointsMaterial({

                color: 0xc6ecff,

                size: 0.15,

                transparent: true,

                opacity: 0.85

            });

        const particles =
            new THREE.Points(
                geometry,
                material
            );

        particles.frustumCulled = false;

        garden.add(particles);

        fountains.push({

            x,

            z,

            count,

            geometry,

            angles,

            phases

        });
    }

    for (const pool of pools) {

        createFountain(
            pool.x,
            pool.z
        );

    }

    // ANIMATION

    let time = 0;

    function update(delta) {

        time += Math.min(delta, 0.05);

        for (const fountain of fountains) {

            const attribute =
                fountain.geometry.attributes.position;

            for (let i = 0; i < fountain.count; i++) {

                const t =

                    (time * 0.65 +
                    fountain.phases[i]) % 1;

                const radius = t * 2.2;

                const height =
                    0.52 + 9 * t * (1 - t);

                const angle =
                    fountain.angles[i];

                attribute.setXYZ(

                    i,

                    fountain.x +
                    Math.cos(angle) * radius,

                    height,

                    fountain.z +
                    Math.sin(angle) * radius

                );
            }

            attribute.needsUpdate = true;
        }
    }

    update(0);

    return {
        model: garden,
        update
    };
}
