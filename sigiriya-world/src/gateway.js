
import * as THREE from 'three';

import {

    ascentPath,

    enableAscent

} from './terrain.js';

export function createGateway(scene) {

    const gateway = new THREE.Group();

    gateway.name = 'Lion Gateway and Mirror Wall';

    scene.add(gateway);

    // ======================================
    // MATERIALS
    // ======================================

    const stone = new THREE.MeshStandardMaterial({

        color: 0x9b8b72,

        roughness: 0.96

    });

    const brick = new THREE.MeshStandardMaterial({

        color: 0x925f43,

        roughness: 0.95

    });

    const plaster = new THREE.MeshStandardMaterial({

        color: 0xc3a16e,

        roughness: 0.24,

        metalness: 0.05

    });

    const lionMaterial =
        new THREE.MeshStandardMaterial({

            color: 0xb89364,

            roughness: 0.88

        });

    const darkMaterial =
        new THREE.MeshStandardMaterial({

            color: 0x45362b,

            roughness: 1

        });

    // ======================================
    // MESH HELPERS
    // ======================================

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

        gateway.add(mesh);

        return mesh;
    }

    function sphere(
        x, y, z,
        sx, sy, sz,
        material
    ) {

        const mesh = new THREE.Mesh(

            new THREE.SphereGeometry(

                1, 32, 24

            ),

            material

        );

        mesh.position.set(x, y, z);

        mesh.scale.set(sx, sy, sz);

        mesh.castShadow = true;

        mesh.receiveShadow = true;

        gateway.add(mesh);

        return mesh;
    }

    // ======================================
    // ANCIENT ASCENT PATH
    // ======================================

    for (let i = 0; i < ascentPath.length - 1; i++) {

        const a = ascentPath[i];

        const b = ascentPath[i + 1];

        const dx = b.x - a.x;

        const dy = b.y - a.y;

        const dz = b.z - a.z;

        const direction =
            new THREE.Vector3(dx, dy, dz);

        const length = direction.length();

        const horizontalLength =
            Math.hypot(dx, dz);

        const walkway = box(

            6.4,

            0.65,

            length + 0.25,

            (a.x + b.x) / 2,

            (a.y + b.y) / 2 - 0.32,

            (a.z + b.z) / 2,

            stone

        );

        walkway.quaternion.setFromUnitVectors(

            new THREE.Vector3(0, 0, 1),

            direction.normalize()

        );

        // Joint landing

        box(

            6.4, 0.35, 6.4,

            a.x, a.y - 0.175, a.z,

            stone

        );

        // ==================================
        // MIRROR WALL
        // ==================================

        const outwardX =
            dz / horizontalLength;

        const outwardZ =
            -dx / horizontalLength;

        const wall = box(

            0.65,

            2,

            length + 0.15,

            (a.x + b.x) / 2 + outwardX * 3,

            (a.y + b.y) / 2 + 0.9,

            (a.z + b.z) / 2 + outwardZ * 3,

            i < 4 ? plaster : brick

        );

        wall.quaternion.setFromUnitVectors(

            new THREE.Vector3(0, 0, 1),

            new THREE.Vector3(

                dx, dy, dz

            ).normalize()

        );
    }

    // ======================================
    // LION TERRACE
    // ======================================

    box(

        30, 3, 24,

        0, 50.5, -88,

        brick

    );

    box(

        30, 0.3, 24,

        0, 51.85, -88,

        stone

    );

    // ======================================
    // LION PAWS
    // ======================================

    for (const side of [-1, 1]) {

        const x = side * 7;

        // Paw structure

        sphere(

            x, 53.6, -86.5,

            3, 1.6, 4.5,

            lionMaterial

        );

        // Four sculpted toes

        for (let i = 0; i < 4; i++) {

            const toeX =

                x - 1.8 + i * 1.2;

            sphere(

                toeX, 52.85, -90,

                0.65, 0.8, 1.4,

                lionMaterial

            );
        }

        // Legs and shoulders

        sphere(

            x, 57, -80,

            2.8, 5, 3,

            lionMaterial

        );

        sphere(

            side * 5.7, 60, -79,

            3.4, 4, 3.5,

            lionMaterial

        );
    }

    // ======================================
    // LION MANE AND HEAD
    // ======================================

    // Raised body spanning the gateway

    sphere(

        0, 64, -79,

        8, 4.5, 4.5,

        lionMaterial

    );

    // Mane

    sphere(

        0, 67, -82,

        6.5, 6.5, 3.4,

        brick

    );

    // Head

    sphere(

        0, 68, -84,

        4.8, 4.4, 3,

        lionMaterial

    );

    // Ears

    for (const side of [-1, 1]) {

        sphere(

            side * 4,

            71,

            -84,

            1.4, 1.7, 1,

            lionMaterial

        );
    }

    // Eyes

    for (const side of [-1, 1]) {

        sphere(

            side * 2,

            68.7,

            -86.65,

            0.8, 0.55, 0.35,

            darkMaterial

        );

        // Upper muzzle

        sphere(

            side * 1.35,

            66.9,

            -86.7,

            1.65, 1.1, 1.3,

            lionMaterial

        );
    }

    // Nose

    sphere(

        0, 67.5, -88,

        1.1, 0.7, 0.5,

        darkMaterial

    );

    // Sculptural mouth detail

    sphere(

        0, 65, -86.4,

        2.4, 1.5, 0.65,

        darkMaterial

    );

    // ======================================
    // GATEWAY ENTRANCE
    // ======================================

    box(

        7, 0.15, 10,

        0, 52.075, -81,

        stone

    );

    // Upper entrance lintel

    box(

        11, 1.5, 4,

        0, 60.2, -78.5,

        brick

    );

    // Activate elevated player movement

    enableAscent();

    return {

        model: gateway

    };
}
