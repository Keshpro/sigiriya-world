
import * as THREE from 'three';

import {

    summitPath,

    enableSummit

} from './terrain.js';

export function createPalace(scene) {

    const palace = new THREE.Group();

    palace.name = 'Summit Royal Palace';

    scene.add(palace);

    const floorY = 180.12;

    // ======================================
    // MATERIALS
    // ======================================

    const brick = new THREE.MeshStandardMaterial({

        color: 0x92583a,

        roughness: 0.95

    });

    const stone = new THREE.MeshStandardMaterial({

        color: 0xa3987c,

        roughness: 0.9

    });

    const wood = new THREE.MeshStandardMaterial({

        color: 0x573722,

        roughness: 0.9

    });

    const roofMaterial =
        new THREE.MeshStandardMaterial({

            color: 0x85432e,

            roughness: 0.95

        });

    const plaster =
        new THREE.MeshStandardMaterial({

            color: 0xd6bf99,

            roughness: 0.8

        });

    const gold =
        new THREE.MeshStandardMaterial({

            color: 0xc7a14d,

            metalness: 0.65,

            roughness: 0.35

        });

    const waterMaterial =
        new THREE.MeshPhysicalMaterial({

            color: 0x316f80,

            roughness: 0.12,

            metalness: 0.1,

            clearcoat: 1,

            transparent: true,

            opacity: 0.9

        });

    // ======================================
    // BOX HELPER
    // ======================================

    function box(w, h, d, x, y, z, material) {

        const mesh = new THREE.Mesh(

            new THREE.BoxGeometry(

                w, h, d

            ),

            material

        );

        mesh.position.set(x, y, z);

        mesh.castShadow = true;

        mesh.receiveShadow = true;

        palace.add(mesh);

        return mesh;
    }

    // ======================================
    // UPPER ASCENT PATH
    // ======================================

    for (let i = 0; i < summitPath.length - 1; i++) {

        const a = summitPath[i];

        const b = summitPath[i + 1];

        // Lion Terrace is already built

        if (i === 0) continue;

        const direction = new THREE.Vector3(

            b.x - a.x,

            b.y - a.y,

            b.z - a.z

        );

        const length = direction.length();

        const walkway = box(

            6.4,

            0.7,

            length + 0.2,

            (a.x + b.x) / 2,

            (a.y + b.y) / 2 - 0.35,

            (a.z + b.z) / 2,

            stone

        );

        walkway.quaternion.setFromUnitVectors(

            new THREE.Vector3(0, 0, 1),

            direction.clone().normalize()

        );

        // Landing

        box(

            6.4, 0.4, 6.4,

            a.x, a.y - 0.2, a.z,

            stone

        );

        // Protective parapets

        const horizontalLength = Math.hypot(

            b.x - a.x,

            b.z - a.z

        );

        const nx =

            (b.z - a.z) / horizontalLength;

        const nz =

            -(b.x - a.x) / horizontalLength;

        for (const side of [-1, 1]) {

            const wall = box(

                0.4,

                0.8,

                length,

                (a.x + b.x) / 2 + nx * 3 * side,

                (a.y + b.y) / 2 + 0.4,

                (a.z + b.z) / 2 + nz * 3 * side,

                brick

            );

            wall.quaternion.copy(

                walkway.quaternion

            );
        }
    }

    // ======================================
    // PALACE COURTYARD
    // ======================================

    box(

        76, 0.12, 47,

        6, 180.06, -3.5,

        stone

    );

    // Main corridor

    box(

        37, 0.06, 7,

        -10, floorY + 0.03, -5,

        plaster

    );

    // ======================================
    // ROYAL AUDIENCE HALL
    // ======================================

    // Northern wall

    box(

        24, 4.5, 0.7,

        20, floorY + 2.25, -15,

        plaster

    );

    // Southern wall

    box(

        24, 4.5, 0.7,

        20, floorY + 2.25, 3,

        plaster

    );

    // Rear wall

    box(

        0.7, 4.5, 18,

        32, floorY + 2.25, -6,

        brick

    );

    // Doorway remains open on the west

    // ======================================
    // WOODEN COLUMNS
    // ======================================

    for (const x of [12, 20, 28]) {

        for (const z of [-12, 0]) {

            box(

                0.8, 4.7, 0.8,

                x, floorY + 2.35, z,

                wood

            );

            box(

                1, 0.25, 1,

                x, floorY + 0.125, z,

                stone

            );

            box(

                1.1, 0.24, 1.1,

                x, floorY + 4.7, z,

                wood

            );
        }
    }

    // ======================================
    // TRADITIONAL PITCHED ROOF
    // ======================================

    for (const side of [-1, 1]) {

        const roof = box(

            26,

            0.3,

            10.2,

            20,

            floorY + 5.8,

            -6 + side * 4.8,

            roofMaterial

        );

        roof.rotation.x =
            side * 0.25;

    }

    // Roof ridge

    box(

        26, 0.45, 0.6,

        20, floorY + 7, -6,

        roofMaterial

    );

    // ======================================
    // ROYAL THRONE
    // ======================================

    // Throne platform

    box(

        4, 0.65, 4,

        28, floorY + 0.325, -6,

        stone

    );

    // Seat

    box(

        1.6, 0.35, 1.5,

        28, floorY + 1.4, -6,

        gold

    );

    // Backrest

    box(

        0.25, 2.4, 1.6,

        28.75, floorY + 2, -6,

        gold

    );

    // Armrests

    for (const z of [-6.8, -5.2]) {

        box(

            1.5, 0.3, 0.22,

            28, floorY + 1.9, z,

            wood

        );

    }

    // ======================================
    // ROYAL POOL
    // ======================================

    box(

        18, 0.18, 10,

        17, floorY + 0.09, 13,

        stone

    );

    for (const z of [8.35, 17.65]) {

        box(

            18, 0.8, 0.7,

            17, floorY + 0.4, z,

            brick

        );
    }

    for (const x of [8.35, 25.65]) {

        box(

            0.7, 0.8, 10,

            x, floorY + 0.4, 13,

            brick

        );
    }

    const water = new THREE.Mesh(

        new THREE.PlaneGeometry(

            16.6, 8.6

        ),

        waterMaterial

    );

    water.rotation.x = -Math.PI / 2;

    water.position.set(

        17, floorY + 0.55, 13

    );

    palace.add(water);

    // ======================================
    // SUMMIT PROTECTIVE PARAPETS
    // ======================================

    for (const z of [-26.7, 19.7]) {

        box(

            76, 0.9, 0.5,

            6, floorY + 0.45, z,

            brick

        );
    }

    box(

        0.5, 0.9, 47,

        43.7, floorY + 0.45, -3.5,

        brick

    );

    // Western wall with entrance gap

    box(

        0.5, 0.9, 18,

        -31.7, floorY + 0.45, -18,

        brick

    );

    box(

        0.5, 0.9, 21,

        -31.7, floorY + 0.45, 9.5,

        brick

    );

    enableSummit();

    return {

        model: palace

    };
}
