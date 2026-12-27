
import * as THREE from 'three';

import { GLTFLoader } from
    'three/addons/loaders/GLTFLoader.js';

// ==========================================
// ROCK DIMENSIONS
// ==========================================

const TARGET_HEIGHT = 180;

const TARGET_WIDTH = 195;

const TARGET_DEPTH = 150;

// ==========================================
// ROCK COLOUR GENERATOR
// ==========================================

function applyRockColors(model) {

    const baseColor =
        new THREE.Color(0x81766a);

    const lightStone =
        new THREE.Color(0xb3a18a);

    const darkStone =
        new THREE.Color(0x494741);

    const rustColor =
        new THREE.Color(0xa16b43);

    const mossColor =
        new THREE.Color(0x58613c);

    const finalColor =
        new THREE.Color();

    const point =
        new THREE.Vector3();

    const normal =
        new THREE.Vector3();

    model.updateMatrixWorld(true);

    model.traverse(object => {

        if (!object.isMesh) return;

        // Preserve original geometry

        object.geometry =
            object.geometry.clone();

        const geometry =
            object.geometry;

        if (!geometry.attributes.normal) {

            geometry.computeVertexNormals();

        }

        const positions =
            geometry.attributes.position;

        const normals =
            geometry.attributes.normal;

        const normalMatrix =
            new THREE.Matrix3().getNormalMatrix(

                object.matrixWorld

            );

        const colors =
            new Float32Array(

                positions.count * 3

            );

        for (let i = 0; i < positions.count; i++) {

            point.fromBufferAttribute(

                positions, i

            );

            point.applyMatrix4(

                object.matrixWorld

            );

            normal.fromBufferAttribute(

                normals, i

            );

            normal.applyNormalMatrix(

                normalMatrix

            );

            const x = point.x;

            const y = point.y;

            const z = point.z;

            // Natural stone formations

            const variation =

                (

                    Math.sin(x * 0.15 + y * 0.07) *

                    Math.cos(z * 0.12)

                    + 1

                ) / 2;

            const fineGrain =

                (

                    Math.sin(x * 2.8 + y * 3.4) *

                    Math.cos(z * 3.1)

                    + 1

                ) / 2;

            // Vertical mineral streaks

            const weathering =

                (

                    Math.sin(

                        x * 0.5 +

                        Math.cos(z * 0.3) * 3 +

                        y * 0.025

                    ) + 1

                ) / 2;

            finalColor.copy(baseColor);

            finalColor.lerp(

                lightStone,

                variation * 0.45

            );

            finalColor.lerp(

                darkStone,

                weathering * 0.28

            );

            // Brown mineral deposits

            const rust =

                (

                    Math.sin(

                        x * 0.06 +

                        y * 0.04 +

                        z * 0.08

                    ) + 1

                ) / 2;

            finalColor.lerp(

                rustColor,

                rust * 0.3

            );

            // Natural fine colour variation

            finalColor.multiplyScalar(

                0.85 + fineGrain * 0.25

            );

            // Moss near lower rock surfaces

            if (y < 45) {

                const moss =

                    (1 - y / 45) *

                    Math.max(normal.y, 0) *

                    variation;

                finalColor.lerp(

                    mossColor,

                    moss * 0.7

                );

            }

            colors[i * 3] =
                finalColor.r;

            colors[i * 3 + 1] =
                finalColor.g;

            colors[i * 3 + 2] =
                finalColor.b;

        }

        geometry.setAttribute(

            'color',

            new THREE.BufferAttribute(

                colors, 3

            )

        );

        // New natural stone material

        object.material =

            new THREE.MeshStandardMaterial({

                color: 0xffffff,

                vertexColors: true,

                roughness: 0.96,

                metalness: 0,

                flatShading: false

            });

        object.castShadow = true;

        object.receiveShadow = true;

    });
}

// ==========================================
// LOAD SIGIRIYA GLB
// ==========================================

export function createSigiriyaRock(scene) {

    const group = new THREE.Group();

    group.name = 'Sigiriya Real Rock';

    scene.add(group);

    const loader = new GLTFLoader();

    const modelPath =

        `${import.meta.env.BASE_URL}models/sigiriya.glb`;

    loader.load(

        modelPath,

        gltf => {

            const model = gltf.scene;

            const container =
                new THREE.Group();

            container.add(model);

            model.updateMatrixWorld(true);

            // Detect original model dimensions

            let bounds =

                new THREE.Box3().setFromObject(

                    container

                );

            let size = bounds.getSize(

                new THREE.Vector3()

            );

            // Align longer horizontal axis

            if (size.z > size.x) {

                model.rotation.y += Math.PI / 2;

            }

            container.updateMatrixWorld(true);

            bounds =

                new THREE.Box3().setFromObject(

                    container

                );

            size = bounds.getSize(

                new THREE.Vector3()

            );

            if (

                size.x <= 0 ||

                size.y <= 0 ||

                size.z <= 0

            ) {

                console.error(
                    'Invalid Sigiriya model dimensions'
                );

                return;

            }

            // Set world dimensions

            container.scale.set(

                TARGET_WIDTH / size.x,

                TARGET_HEIGHT / size.y,

                TARGET_DEPTH / size.z

            );

            container.updateMatrixWorld(true);

            // Align with game terrain

            const scaledBounds =

                new THREE.Box3().setFromObject(

                    container

                );

            const center =

                scaledBounds.getCenter(

                    new THREE.Vector3()

                );

            container.position.set(

                -center.x,

                -scaledBounds.min.y,

                -center.z

            );

            group.add(container);

            group.updateMatrixWorld(true);

            // Apply natural rock colours

            applyRockColors(container);

            // Verify final dimensions

            const finalBounds =

                new THREE.Box3().setFromObject(

                    group

                );

            const finalSize =

                finalBounds.getSize(

                    new THREE.Vector3()

                );

            console.log(

                'SIGIRIYA MODEL LOADED'

            );

            console.table({

                Width: finalSize.x.toFixed(2),

                Height: finalSize.y.toFixed(2),

                Depth: finalSize.z.toFixed(2)

            });

        },

        progress => {

            if (progress.total > 0) {

                console.log(

                    'Loading Sigiriya:',

                    (

                        progress.loaded /

                        progress.total * 100

                    ).toFixed(1) + '%'

                );

            }

        },

        error => {

            console.error(

                'Sigiriya GLB Error:',

                error

            );

        }

    );

    return group;
}
