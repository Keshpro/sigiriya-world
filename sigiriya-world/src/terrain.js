
import * as THREE from 'three';

// ==========================================
// ROYAL GARDENS
// ==========================================

export const gardenBounds = {

    minX: -450,
    maxX: -120,
    minZ: -85,
    maxZ: 85

};

export const pools = [

    { x: -245, z: -36, w: 64, d: 38 },

    { x: -245, z: 36, w: 64, d: 38 },

    { x: -335, z: -36, w: 64, d: 38 },

    { x: -335, z: 36, w: 64, d: 38 }

];

export const walls = [

    { x: -285, z: -79, w: 300, d: 2 },

    { x: -285, z: 79, w: 300, d: 2 },

    { x: -435, z: -45, w: 2, d: 68 },

    { x: -435, z: 45, w: 2, d: 68 }

];

// ==========================================
// BOULDERS
// ==========================================

export const boulderLocations = [

    { x: -195, z: -19, r: 8, h: 16 },

    { x: -193, z: 22, r: 10, h: 19 },

    { x: -173, z: -23, r: 9, h: 14 },

    { x: -171, z: 27, r: 8, h: 15 },

    { x: -150, z: -22, r: 7, h: 13 },

    { x: -150, z: 25, r: 10, h: 17 },

    // Cave supports

    { x: -179, z: -65, r: 5, h: 7 },

    { x: -157, z: -65, r: 5, h: 7 },

    { x: -168, z: -73, r: 7, h: 6 },

    // Boulder arch supports

    { x: -184, z: -9, r: 3, h: 9 },

    { x: -184, z: 9, r: 3, h: 10 }

];

// ==========================================
// GARDEN REGION
// ==========================================

export function isGardenArea(
    x, z, padding = 0
) {

    return (

        x >= gardenBounds.minX - padding &&

        x <= gardenBounds.maxX + padding &&

        z >= gardenBounds.minZ - padding &&

        z <= gardenBounds.maxZ + padding

    );
}

// ==========================================
// TERRAIN HEIGHT
// ==========================================

export function getTerrainHeight(x, z) {

    const distance =
        Math.hypot(x, z);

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

    const baseHeight =

        hills * rockInfluence * gardenInfluence;

    // Stairway elevation

    const stairSlope =

        THREE.MathUtils.clamp(

            (x + 142) / 24,

            0,

            1

        ) * 2.4;

    const sideFade =

        1 - THREE.MathUtils.smoothstep(

            Math.abs(z),

            5,

            9

        );

    const endFade =

        1 - THREE.MathUtils.smoothstep(

            x,

            -115,

            -105

        );

    const stairHeight =

        stairSlope * sideFade * endFade;

    return baseHeight + stairHeight;
}

// ==========================================
// COLLISION SYSTEM
// ==========================================

export function isBlocked(
    x, z, padding = 0.4
) {

    // Main rock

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

    // Boulder collisions

    for (const boulder of boulderLocations) {

        const distance = Math.hypot(

            x - boulder.x,

            z - boulder.z

        );

        if (distance < boulder.r + padding) {

            return true;

        }
    }

    return false;
}
