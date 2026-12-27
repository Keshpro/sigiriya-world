
import * as THREE from 'three';

export function createCharacter() {

    const character = new THREE.Group();

    const body = new THREE.Group();

    character.add(body);

    // Materials

    const skin = new THREE.MeshStandardMaterial({
        color: 0x99613c,
        roughness: 0.9
    });

    const cloth = new THREE.MeshStandardMaterial({
        color: 0xc6ad78,
        roughness: 1
    });

    const belt = new THREE.MeshStandardMaterial({
        color: 0x713d24,
        roughness: 1
    });

    const hair = new THREE.MeshStandardMaterial({
        color: 0x241a15,
        roughness: 1
    });

    const eyes = new THREE.MeshStandardMaterial({
        color: 0x241a15
    });

    // Mesh helper

    function mesh(geometry, material, parent, x, y, z) {

        const object = new THREE.Mesh(
            geometry,
            material
        );

        object.position.set(x, y, z);

        object.castShadow = true;
        object.receiveShadow = true;

        parent.add(object);

        return object;
    }

    // ==========================================
    // TORSO
    // ==========================================

    const torso = mesh(

        new THREE.CapsuleGeometry(
            0.19, 0.31, 6, 12
        ),

        skin,
        body,
        0, 1.12, 0

    );

    torso.scale.set(1, 1, 0.65);

    // Waist cloth

    mesh(

        new THREE.CylinderGeometry(
            0.18, 0.23, 0.4, 16
        ),

        cloth,
        body,
        0, 0.75, 0

    );

    // Belt

    mesh(

        new THREE.CylinderGeometry(
            0.193, 0.193, 0.09, 16
        ),

        belt,
        body,
        0, 0.95, 0

    );

    // Neck

    mesh(

        new THREE.CylinderGeometry(
            0.065, 0.08, 0.13, 12
        ),

        skin,
        body,
        0, 1.48, 0

    );

    // ==========================================
    // HEAD
    // ==========================================

    const head = mesh(

        new THREE.SphereGeometry(
            0.14, 20, 16
        ),

        skin,
        body,
        0, 1.66, 0

    );

    head.scale.set(0.85, 1.15, 0.9);

    // Hair

    const hairMesh = mesh(

        new THREE.SphereGeometry(
            0.145,
            16,
            12,
            0,
            Math.PI * 2,
            0,
            Math.PI * 0.58
        ),

        hair,
        body,
        0, 1.70, 0

    );

    hairMesh.scale.set(0.88, 1, 1);

    // Eyes

    mesh(

        new THREE.SphereGeometry(
            0.015, 8, 8
        ),

        eyes,
        body,
        -0.047, 1.68, 0.11

    );

    mesh(

        new THREE.SphereGeometry(
            0.015, 8, 8
        ),

        eyes,
        body,
        0.047, 1.68, 0.11

    );

    // Nose

    mesh(

        new THREE.SphereGeometry(
            0.025, 8, 8
        ),

        skin,
        body,
        0, 1.63, 0.125

    );

    // ==========================================
    // ARMS
    // ==========================================

    function createArm(x) {

        const arm = new THREE.Group();

        arm.position.set(
            x, 1.37, 0
        );

        body.add(arm);

        mesh(

            new THREE.CapsuleGeometry(
                0.06, 0.19, 4, 8
            ),

            skin,
            arm,
            0, -0.13, 0

        );

        mesh(

            new THREE.CapsuleGeometry(
                0.048, 0.17, 4, 8
            ),

            skin,
            arm,
            0, -0.36, 0

        );

        mesh(

            new THREE.SphereGeometry(
                0.055, 10, 8
            ),

            skin,
            arm,
            0, -0.49, 0

        );

        return arm;
    }

    const leftArm = createArm(-0.25);

    const rightArm = createArm(0.25);

    // ==========================================
    // LEGS
    // ==========================================

    function createLeg(x) {

        const leg = new THREE.Group();

        leg.position.set(
            x, 0.77, 0
        );

        body.add(leg);

        mesh(

            new THREE.CapsuleGeometry(
                0.075, 0.24, 4, 10
            ),

            skin,
            leg,
            0, -0.21, 0

        );

        mesh(

            new THREE.CapsuleGeometry(
                0.055, 0.18, 4, 10
            ),

            skin,
            leg,
            0, -0.55, 0

        );

        mesh(

            new THREE.BoxGeometry(
                0.12, 0.09, 0.23
            ),

            skin,
            leg,
            0, -0.725, 0.045

        );

        return leg;
    }

    const leftLeg = createLeg(-0.10);

    const rightLeg = createLeg(0.10);

    // ==========================================
    // CHARACTER ANIMATIONS
    // ==========================================

    let animationTime = 0;

    function animate(delta, moving, running) {

        if (moving) {

            const frequency = running ? 12 : 7;

            const amplitude = running ? 0.85 : 0.5;

            animationTime += delta * frequency;

            const swing =
                Math.sin(animationTime) * amplitude;

            leftLeg.rotation.x = swing;

            rightLeg.rotation.x = -swing;

            leftArm.rotation.x = -swing * 0.8;

            rightArm.rotation.x = swing * 0.8;

            body.position.y =
                Math.abs(
                    Math.sin(animationTime)
                ) * 0.035;

        } else {

            const blend =
                1 - Math.exp(-delta * 12);

            leftLeg.rotation.x =
                THREE.MathUtils.lerp(
                    leftLeg.rotation.x, 0, blend
                );

            rightLeg.rotation.x =
                THREE.MathUtils.lerp(
                    rightLeg.rotation.x, 0, blend
                );

            leftArm.rotation.x =
                THREE.MathUtils.lerp(
                    leftArm.rotation.x, 0, blend
                );

            rightArm.rotation.x =
                THREE.MathUtils.lerp(
                    rightArm.rotation.x, 0, blend
                );

            body.position.y = 0;
        }
    }

    return {
        model: character,
        animate
    };
}
