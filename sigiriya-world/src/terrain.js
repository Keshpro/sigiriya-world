
import * as THREE from 'three';

// Royal garden boundaries

export const gardenBounds = {
    minX: -450,
    maxX: -120,
    minZ: -85,
    maxZ: 85
};

// Pool coordinates

export const pools = [

    { x: -245, z: -36, w: 64, d: 38 },

    { x: -245, z: 36, w: 64, d: 38 },

    { x: -335, z: -36, w: 64, d: 38 },

    { x: -335, z: 36, w: 64, d: 38 }

];

// Garden wall coordinates

export const walls = [

    { x: -285, z: -79, w: 300, d: 2 },

    { x: -285, z: 79, w: 300, d: 2 },

    { x: -435, z: -45, w: 2, d: 68 },

    { x: -435, z: 45, w: 2, d: 68 }

];

export function isGardenArea(x, z, padding = 0) {

    return (

        x >= gardenBounds.minX - padding &&

        x <= gardenBounds.maxX + padding &&

        z >= gardenBounds.minZ - padding &&

        z <= gardenBounds.maxZ + padding

    );
}

export function getTerrainHeight(x, z) {

    const distance =
        Math.sqrt(x * x + z * z);

    const hills =

        Math.sin(x * 0.008) *
        Math.cos(z * 0.006) * 12 +

        Math.sin(x * 0.025 + z * 0.015) * 4 +

        Math.cos(z * 0.04) * 1.5;

    const rockInfluence =
        THREE.MathUtils.smoothstep(
            distance, 130, 250
        );

    const dx = Math.max(

        gardenBounds.minX - x,

        x - gardenBounds.maxX,

        0

    );

    const dz = Math.max(

        gardenBounds.minZ - z,

        z - gardenBounds.maxZ,

        0

    );

    const gardenInfluence =

        THREE.MathUtils.smoothstep(

            Math.hypot(dx, dz),

            0,

            35

        );

    return hills *
        rockInfluence *
        gardenInfluence;
}

// Basic rectangular collisions

export function isBlocked(x, z, padding = 0.4) {

    // Rock collision

    if (Math.hypot(x, z) < 115) {

        return true;

    }

    // Pools and walls

    for (const object of [...pools, ...walls]) {

        if (

            Math.abs(x - object.x)
                < object.w / 2 + padding

            &&

            Math.abs(z - object.z)
                < object.d / 2 + padding

        ) {

            return true;

        }
    }

    return false;
}
