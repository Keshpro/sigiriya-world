
import * as THREE from 'three';

// ==========================================
// 01. SEEDED RANDOM GENERATOR
// ==========================================

let seed = 2026;

function random() {
    seed = (Math.imul(1664525, seed)
        + 1013904223) >>> 0;

    return seed / 4294967296;
}

// ==========================================
// 02. TERRAIN HEIGHT FUNCTION
// ==========================================

function getTerrainHeight(x, z) {

    const distance = Math.sqrt(x * x + z * z);

    const hills =
        Math.sin(x * 0.008) *
        Math.cos(z * 0.006) * 12 +

        Math.sin(x * 0.025 + z * 0.015) * 4 +

        Math.cos(z * 0.04) * 1.5;

    const influence = THREE.MathUtils.smoothstep(
        distance,
        130,
        250
    );

    return hills * influence;
}

// ==========================================
// 03. CREATE ENVIRONMENT
// ==========================================

export function createEnvironment(scene) {

    seed = 2026;

    // TERRAIN GEOMETRY

    const terrainGeometry =
        new THREE.PlaneGeometry(
            2000,
            2000,
            200,
            200
        );

    terrainGeometry.rotateX(-Math.PI / 2);

    const position =
        terrainGeometry.attributes.position;

    const terrainColors = [];

    const color = new THREE.Color();

    const grassColor =
        new THREE.Color(0x526b35);

    const lightGrass =
        new THREE.Color(0x71874a);

    const dryGround =
        new THREE.Color(0x897554);

    for (let i = 0; i < position.count; i++) {

        const x = position.getX(i);
        const z = position.getZ(i);

        const height = getTerrainHeight(x, z);

        position.setY(i, height);

        const variation =
            (Math.sin(x * 0.035) *
            Math.cos(z * 0.029) + 1) / 2;

        color.copy(grassColor);

        color.lerp(
            lightGrass,
            variation * 0.7
        );

        const distance =
            Math.sqrt(x * x + z * z);

        if (distance < 150) {

            color.lerp(
                dryGround,
                (1 - distance / 150) * 0.65
            );
        }

        terrainColors.push(
            color.r,
            color.g,
            color.b
        );
    }

    terrainGeometry.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
            terrainColors,
            3
        )
    );

    position.needsUpdate = true;

    terrainGeometry.computeVertexNormals();

    const terrainMaterial =
        new THREE.MeshStandardMaterial({

            vertexColors: true,
            roughness: 1,
            metalness: 0

        });

    const terrain = new THREE.Mesh(
        terrainGeometry,
        terrainMaterial
    );

    terrain.receiveShadow = true;

    scene.add(terrain);

    // ======================================
    // 04. TREE GEOMETRY
    // ======================================

    const treeCount = 1500;

    const trunkGeometry =
        new THREE.CylinderGeometry(
            0.25,
            0.55,
            1,
            6
        );

    const trunkMaterial =
        new THREE.MeshStandardMaterial({
            color: 0x534333,
            roughness: 1
        });

    const leafGeometry =
        new THREE.IcosahedronGeometry(
            1,
            1
        );

    const leafMaterial =
        new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 1,
            flatShading: true
        });

    // Instanced meshes improve performance

    const trunks = new THREE.InstancedMesh(
        trunkGeometry,
        trunkMaterial,
        treeCount
    );

    const leaves = new THREE.InstancedMesh(
        leafGeometry,
        leafMaterial,
        treeCount * 3
    );

    trunks.castShadow = true;
    trunks.receiveShadow = true;

    leaves.castShadow = true;
    leaves.receiveShadow = true;

    // ======================================
    // 05. FOREST GENERATION
    // ======================================

    const dummy = new THREE.Object3D();

    const leafColors = [
        0x324d20,
        0x45652a,
        0x587d35,
        0x637d40,
        0x28471f
    ];

    for (let i = 0; i < treeCount; i++) {

        let x;
        let z;
        let distance;

        // Keep trees away from Sigiriya rock

        do {

            x = (random() - 0.5) * 1800;
            z = (random() - 0.5) * 1800;

            distance = Math.sqrt(
                x * x + z * z
            );

        } while (distance < 160);

        const groundHeight =
            getTerrainHeight(x, z);

        const height = 5 + random() * 9;

        const width = 2 + random() * 2.8;

        const rotation =
            random() * Math.PI * 2;

        // Tree trunk

        dummy.position.set(
            x,
            groundHeight + height / 2,
            z
        );

        dummy.rotation.set(
            0,
            rotation,
            0
        );

        dummy.scale.set(
            1,
            height,
            1
        );

        dummy.updateMatrix();

        trunks.setMatrixAt(
            i,
            dummy.matrix
        );

        // Tree canopy - three clusters

        for (let j = 0; j < 3; j++) {

            const angle =
                (j / 3) * Math.PI * 2
                + rotation;

            dummy.position.set(

                x + Math.cos(angle) * width * 0.5,

                groundHeight + height
                + random() * 1.5,

                z + Math.sin(angle) * width * 0.5
            );

            dummy.rotation.set(
                random() * 2,
                rotation,
                random() * 2
            );

            dummy.scale.set(
                width,
                width * 0.7,
                width
            );

            dummy.updateMatrix();

            const index = i * 3 + j;

            leaves.setMatrixAt(
                index,
                dummy.matrix
            );

            const colorIndex = Math.floor(
                random() * leafColors.length
            );

            leaves.setColorAt(
                index,
                new THREE.Color(
                    leafColors[colorIndex]
                )
            );
        }
    }

    trunks.instanceMatrix.needsUpdate = true;

    leaves.instanceMatrix.needsUpdate = true;
    leaves.instanceColor.needsUpdate = true;

    scene.add(trunks);
    scene.add(leaves);
}
