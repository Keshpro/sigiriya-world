
import * as THREE from 'three';

// ==========================================
// GARDEN REGION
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

export const boulderLocations = [

    { x: -195, z: -19, r: 8, h: 16 },
    { x: -193, z: 22, r: 10, h: 19 },
    { x: -173, z: -23, r: 9, h: 14 },
    { x: -171, z: 27, r: 8, h: 15 },
    { x: -150, z: -22, r: 7, h: 13 },
    { x: -150, z: 25, r: 10, h: 17 },

    { x: -179, z: -65, r: 5, h: 7 },
    { x: -157, z: -65, r: 5, h: 7 },
    { x: -168, z: -73, r: 7, h: 6 },

    { x: -184, z: -9, r: 3, h: 9 },
    { x: -184, z: 9, r: 3, h: 10 }

];

// ==========================================
// ASCENT PATH
// ==========================================

export const ascentPath = [

    { x: -116, y: 2.4, z: 0 },

    { x: -112, y: 8, z: -28 },

    { x: -112, y: 15, z: -45 },

    { x: -100, y: 25, z: -72 },

    { x: -76, y: 35, z: -92 },

    { x: -48, y: 44, z: -104 },

    { x: -20, y: 50, z: -103 },

    { x: -12, y: 52, z: -96 },

    { x: 0, y: 52, z: -92 }

];

export const lionTerrace = {

    minX: -15,

    maxX: 15,

    minZ: -100,

    maxZ: -76,

    height: 52

};

let ascentEnabled = false;

export function enableAscent() {

    ascentEnabled = true;

}

function insideTerrace(x, z, padding = 0) {

    return (

        x >= lionTerrace.minX - padding &&

        x <= lionTerrace.maxX + padding &&

        z >= lionTerrace.minZ - padding &&

        z <= lionTerrace.maxZ + padding

    );
}

// Distance from ascent path

function getPathSurface(x, z) {

    let bestDistance = Infinity;

    let height = 0;

    for (let i = 0; i < ascentPath.length - 1; i++) {

        const a = ascentPath[i];

        const b = ascentPath[i + 1];

        const dx = b.x - a.x;

        const dz = b.z - a.z;

        const lengthSquared =
            dx * dx + dz * dz;

        const t = THREE.MathUtils.clamp(

            ((x - a.x) * dx +

                (z - a.z) * dz) /

                lengthSquared,

            0,

            1

        );

        const px = a.x + dx * t;

        const pz = a.z + dz * t;

        const distance =
            Math.hypot(x - px, z - pz);

        if (distance < bestDistance) {

            bestDistance = distance;

            height = THREE.MathUtils.lerp(

                a.y, b.y, t

            );
        }
    }

    return {

        distance: bestDistance,

        height

    };
}

// ==========================================
// BASE TERRAIN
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

export function getTerrainHeight(x, z) {

    // Elevated pathway

    if (ascentEnabled) {

        const path = getPathSurface(x, z);

        if (path.distance <= 3.2) {

            return path.height;

        }

        if (insideTerrace(x, z)) {

            return lionTerrace.height;

        }
    }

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

            Math.hypot(dx, dz), 0, 35

        );

    const stairHeight =

        THREE.MathUtils.clamp(

            (x + 142) / 24, 0, 1

        ) * 2.4 *

        (1 - THREE.MathUtils.smoothstep(

            Math.abs(z), 5, 9

        )) *

        (1 - THREE.MathUtils.smoothstep(

            x, -115, -105

        ));

    return (

        hills * rockInfluence * gardenInfluence

        + stairHeight

    );
}

// ==========================================
// COLLISIONS
// ==========================================

export function isBlocked(x, z, padding = 0.4) {

    if (ascentEnabled) {

        const path = getPathSurface(x, z);

        // Lion paw and body collisions

        for (const side of [-1, 1]) {

            if (

                Math.abs(x - side * 7) < 3.1

                &&

                z > -91

                &&

                z < -76

            ) {

                return true;

            }
        }

        // Walkable elevated areas

        if (

            path.distance < 2.7 ||

            insideTerrace(x, z, -0.5)

        ) {

            return false;

        }

        // Prevent falling from path

        if (

            path.distance < 5.5 &&

            path.height > 3.5

        ) {

            return true;

        }

        if (insideTerrace(x, z, 2)) {

            return true;

        }
    }

    if (Math.hypot(x, z) < 115) {

        return true;

    }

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

    for (const boulder of boulderLocations) {

        if (

            Math.hypot(

                x - boulder.x,

                z - boulder.z

            ) < boulder.r + padding

        ) {

            return true;

        }
    }

    return false;
}
