
import * as THREE from 'three';

// GARDEN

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

// BOULDERS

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

// LOWER ASCENT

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

// UPPER ASCENT

export const summitPath = [

    { x: 0, y: 52, z: -92 },

    { x: 0, y: 52, z: -76 },

    { x: 0, y: 56, z: -70 },

    { x: 24, y: 65, z: -74 },

    { x: 57, y: 78, z: -66 },

    { x: 81, y: 91, z: -43 },

    { x: 95, y: 104, z: -10 },

    { x: 91, y: 117, z: 28 },

    { x: 66, y: 130, z: 59 },

    { x: 29, y: 143, z: 75 },

    { x: -20, y: 157, z: 76 },

    { x: -61, y: 170, z: 52 },

    { x: -83, y: 180, z: 20 },

    { x: -76, y: 180.12, z: -5 },

    { x: -52, y: 180.12, z: -5 },

    { x: -26, y: 180.12, z: -5 }

];

export const summitBounds = {

    minX: -32,

    maxX: 44,

    minZ: -27,

    maxZ: 20,

    height: 180.12

};

// Palace collision objects

export const palaceObstacles = [

    { x: 20, z: -15, w: 24, d: 0.7 },

    { x: 20, z: 3, w: 24, d: 0.7 },

    { x: 32, z: -6, w: 0.7, d: 18 },

    { x: 17, z: 13, w: 18, d: 10 },

    { x: 28, z: -6, w: 4, d: 4 },

    ...[12, 20, 28].flatMap(x => [

        { x, z: -12, w: 0.8, d: 0.8 },

        { x, z: 0, w: 0.8, d: 0.8 }

    ])

];

let ascentEnabled = false;

let summitEnabled = false;

export function enableAscent() {

    ascentEnabled = true;

}

export function enableSummit() {

    summitEnabled = true;

}

// REGION HELPERS

function insideRegion(region, x, z, padding = 0) {

    return (

        x >= region.minX - padding &&

        x <= region.maxX + padding &&

        z >= region.minZ - padding &&

        z <= region.maxZ + padding

    );
}

export function isGardenArea(x, z, padding = 0) {

    return insideRegion(

        gardenBounds, x, z, padding

    );
}

function overlapsRectangle(
    object, x, z, padding = 0.4
) {

    return (

        Math.abs(x - object.x) <

            object.w / 2 + padding

        &&

        Math.abs(z - object.z) <

            object.d / 2 + padding

    );
}

function getPathSurface(x, z) {

    let result = {

        distance: Infinity,

        height: 0

    };

    const paths = summitEnabled

        ? [ascentPath, summitPath]

        : [ascentPath];

    for (const path of paths) {

        for (let i = 0; i < path.length - 1; i++) {

            const a = path[i];

            const b = path[i + 1];

            const dx = b.x - a.x;

            const dz = b.z - a.z;

            const t = THREE.MathUtils.clamp(

                ((x - a.x) * dx +

                (z - a.z) * dz) /

                (dx * dx + dz * dz),

                0, 1

            );

            const distance = Math.hypot(

                x - (a.x + dx * t),

                z - (a.z + dz * t)

            );

            if (distance < result.distance) {

                result.distance = distance;

                result.height =

                    THREE.MathUtils.lerp(

                        a.y, b.y, t

                    );
            }
        }
    }

    return result;
}

// TERRAIN HEIGHT

export function getTerrainHeight(x, z) {

    if (summitEnabled && insideRegion(

        summitBounds, x, z

    )) {

        return summitBounds.height;

    }

    if (ascentEnabled) {

        const path = getPathSurface(x, z);

        if (path.distance <= 3.2) {

            return path.height;

        }

        if (insideRegion(lionTerrace, x, z)) {

            return lionTerrace.height;

        }
    }

    const distance = Math.hypot(x, z);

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

    const stairs =

        THREE.MathUtils.clamp(

            (x + 142) / 24, 0, 1

        ) * 2.4 *

        (1 - THREE.MathUtils.smoothstep(

            Math.abs(z), 5, 9

        )) *

        (1 - THREE.MathUtils.smoothstep(

            x, -115, -105

        ));

    return hills *

        rockInfluence *

        gardenInfluence +

        stairs;
}

// COLLISIONS

export function isBlocked(x, z, padding = 0.4) {

    if (summitEnabled) {

        if (insideRegion(

            summitBounds, x, z, -0.4

        )) {

            return palaceObstacles.some(

                object => overlapsRectangle(

                    object, x, z, padding

                )

            );
        }
    }

    if (ascentEnabled) {

        const path = getPathSurface(x, z);

        // Lion paws

        for (const side of [-1, 1]) {

            if (

                Math.abs(x - side * 7) < 3.1 &&

                z > -91 &&

                z < -76

            ) {

                return true;

            }
        }

        if (

            path.distance < 2.7 ||

            insideRegion(lionTerrace, x, z, -0.5)

        ) {

            return false;

        }

        if (

            path.distance < 5.5 &&

            path.height > 3.5

        ) {

            return true;

        }

        if (insideRegion(

            lionTerrace, x, z, 2

        )) {

            return true;

        }

        if (summitEnabled && insideRegion(

            summitBounds, x, z, 3

        )) {

            return true;

        }
    }

    if (Math.hypot(x, z) < 115) {

        return true;

    }

    for (const object of [...pools, ...walls]) {

        if (overlapsRectangle(

            object, x, z, padding

        )) {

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
