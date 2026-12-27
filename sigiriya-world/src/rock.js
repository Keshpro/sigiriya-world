
import * as THREE from 'three';

import { GLTFLoader } from
    'three/addons/loaders/GLTFLoader.js';

export function createSigiriyaRock(scene) {

    const group = new THREE.Group();

    group.name = 'Real Sigiriya Rock';

    scene.add(group);

    const loader = new GLTFLoader();

    const modelPath =

        `${import.meta.env.BASE_URL}models/sigiriya.glb`;

    loader.load(

        modelPath,

        gltf => {

            const model = gltf.scene;

            model.updateMatrixWorld(true);

            const originalBounds =

                new THREE.Box3().setFromObject(model);

            const originalSize =

                originalBounds.getSize(

                    new THREE.Vector3()

                );

            if (originalSize.y <= 0) {

                console.error(
                    'Invalid model height'
                );

                return;

            }

            // Scale to published approximate rock height

            const targetHeight = 180;

            const scale =

                targetHeight / originalSize.y;

            model.scale.multiplyScalar(scale);

            model.updateMatrixWorld(true);

            // Calculate scaled dimensions

            const bounds =

                new THREE.Box3().setFromObject(model);

            const center =

                bounds.getCenter(

                    new THREE.Vector3()

                );

            // Centre the rock and align ground

            model.position.x -= center.x;

            model.position.y -= bounds.min.y;

            model.position.z -= center.z;

            // Enable shadows

            model.traverse(object => {

                if (object.isMesh) {

                    object.castShadow = true;

                    object.receiveShadow = true;

                }
            });

            group.add(model);

            const finalBounds =

                new THREE.Box3().setFromObject(model);

            const finalSize =

                finalBounds.getSize(

                    new THREE.Vector3()

                );

            console.log(

                'Sigiriya Model Dimensions:',

                {

                    width: finalSize.x.toFixed(2),

                    height: finalSize.y.toFixed(2),

                    depth: finalSize.z.toFixed(2)

                }

            );

        },

        progress => {

            if (progress.total > 0) {

                const percentage =

                    progress.loaded /

                    progress.total * 100;

                console.log(

                    `Loading Sigiriya: ${percentage.toFixed(1)}%`

                );
            }

        },

        error => {

            console.error(

                'Sigiriya model loading failed:',

                error

            );

        }

    );

    return group;
}
