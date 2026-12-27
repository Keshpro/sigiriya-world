import * as THREE from 'three';

import { GLTFLoader } from
    'three/addons/loaders/GLTFLoader.js';

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import {
    ascentPath, summitPath, lionTerrace, summitBounds, getTerrainHeight
} from './terrain.js';

// ==========================================
// ROCK DIMENSIONS
// ==========================================

const TARGET_HEIGHT = 180;

const TARGET_WIDTH = 195;

const TARGET_DEPTH = 150;

// ==========================================
// ROCK SURFACE (painted per pixel, so it stays sharp on any mesh)
// ==========================================

const NOISE_GLSL = `
varying vec3 vRockPos;
varying vec3 vRockNormal;
float rHash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(rHash(i),rHash(i+vec3(1,0,0)),f.x),mix(rHash(i+vec3(0,1,0)),rHash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(rHash(i+vec3(0,0,1)),rHash(i+vec3(1,0,1)),f.x),mix(rHash(i+vec3(0,1,1)),rHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rFbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*rNoise(p);p*=2.13;a*=.5;}return v/.9375;}
`;

const COLOR_GLSL = `
vec3 p = vRockPos;
float up = normalize(vRockNormal).y;
float steep = 1. - smoothstep(.35, .8, up);
vec3 rock = mix(vec3(.23,.19,.155), vec3(.42,.34,.25), smoothstep(.3,.7,rFbm(p*.035)));
// orange-ochre faces, strongest on the western side
float west = .6 + .4*smoothstep(40., -60., p.x);
float ochre = smoothstep(.45,.68,rFbm(p*vec3(.03,.018,.03)+17.)) * west;
rock = mix(rock, vec3(.50,.21,.075), ochre*.85);
rock = mix(rock, vec3(.55,.45,.32), smoothstep(.62,.8,rFbm(p*.09+5.))*.6);
// black vertical water streaks running down from the top
float wob = rNoise(p*.08)*2.;
float streak = smoothstep(.48,.72,rFbm(vec3(p.x*.22+wob, p.y*.012, p.z*.22+wob)));
streak *= steep * smoothstep(25.,110.,p.y);
rock = mix(rock, vec3(.028,.025,.022), streak*.88);
// cracks and grain
float crack = 1. - smoothstep(.0,.035,abs(rNoise(p*vec3(.09,.2,.09)+rNoise(p*.3))-.5));
rock *= 1. - crack*.3;
rock *= .8 + .4*rFbm(p*1.3);
// moss and grass on ledges, damp shade near the ground
float green = smoothstep(.55,.85,up + (rNoise(p*.25)-.5)*.5);
rock = mix(rock, mix(vec3(.05,.095,.02), vec3(.16,.2,.05), rNoise(p*.5)), green);
rock *= mix(.6, 1., smoothstep(0.,28.,p.y));
diffuseColor.rgb = rock;
`;

const BUMP_GLSL = `
{
 float h = rFbm(vRockPos*.22)*2.2 + rFbm(vRockPos*1.1)*.35
         + rNoise(vec3(vRockPos.x*.3, vRockPos.y*.03, vRockPos.z*.3))*1.2;
 vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
 vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
 float det = dot(sx, r1);
 vec3 grad = sign(det) * (dFdx(h)*r1 + dFdy(h)*r2);
 normal = normalize(abs(det)*normal - grad);
}
`;

function rockMaterial(source) {
    const material = new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0 });
    // keep the model's own sculpted detail if it has a normal map
    if (source?.normalMap) {
        material.normalMap = source.normalMap;
        material.normalScale.copy(source.normalScale);
    }
    material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 vRockPos;\nvarying vec3 vRockNormal;\n' +
            shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
            vRockPos = (modelMatrix * vec4(transformed,1.)).xyz;
            vRockNormal = inverseTransformDirection(transformedNormal, viewMatrix);`);
        shader.fragmentShader = NOISE_GLSL + shader.fragmentShader
            .replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR_GLSL)
            .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP_GLSL);
    };
    return material;
}

function applyRockSurface(model) {
    model.traverse(object => {
        if (!object.isMesh) return;
        if (!object.geometry.attributes.normal) object.geometry.computeVertexNormals();
        object.material = rockMaterial(object.material);
        object.castShadow = true;
        object.receiveShadow = true;
    });
}

// ==========================================
// VEGETATION ON THE ROCK AND AROUND ITS FOOT
// ==========================================

const SUMMIT_SHRUBS = 1400;
const FOOT_TREES = 420;

function seeded(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function leafTexture(random) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d');
    const colors = ['#5f7d2c', '#46641f', '#77943a', '#8ca044'];
    for (let i = 0; i < 110; i++) {
        const a = random() * 7, r = Math.sqrt(random()) * 54;
        g.fillStyle = colors[random() * 4 | 0];
        g.beginPath();
        g.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 8, 3.5, random() * 7, 0, 7);
        g.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

// A rounded bunch of leaf cards, radius about 1.
function clumpGeometry(random, cards) {
    const dummy = new THREE.Object3D(), parts = [];
    for (let i = 0; i < cards; i++) {
        dummy.position.set(random() - .5, random() - .4, random() - .5).multiplyScalar(1.4);
        dummy.rotation.set((random() - .5) * 2.4, random() * 7, random() - .5);
        dummy.scale.setScalar(.8 + random() * .5);
        dummy.updateMatrix();
        const g = new THREE.PlaneGeometry(1, 1).applyMatrix4(dummy.matrix);
        const p = g.attributes.position, n = g.attributes.normal;
        const v = new THREE.Vector3();
        for (let k = 0; k < p.count; k++) {
            v.fromBufferAttribute(p, k).normalize();
            v.y += .5;
            v.normalize();
            n.setXYZ(k, v.x, v.y, v.z);
        }
        parts.push(g);
    }
    return mergeGeometries(parts);
}

// True when a point is close to somewhere the player walks.
function nearGameplay(point, gap) {
    const segment = new THREE.Line3(), closest = new THREE.Vector3();
    for (const path of [ascentPath, summitPath]) {
        for (let i = 0; i < path.length - 1; i++) {
            segment.start.copy(path[i]);
            segment.end.copy(path[i + 1]);
            segment.closestPointToPoint(point, true, closest);
            // ignore height a little, so leaves do not hang over the path
            const dx = point.x - closest.x, dz = point.z - closest.z;
            const dy = (point.y - closest.y) * .5;
            if (Math.hypot(dx, dy, dz) < gap) return true;
        }
    }
    return [lionTerrace, summitBounds].some(r =>
        point.x > r.minX - gap && point.x < r.maxX + gap &&
        point.z > r.minZ - gap && point.z < r.maxZ + gap &&
        Math.abs(point.y - r.height) < 14);
}

function addVegetation(group, rock) {
    const random = seeded(1500);
    const map = leafTexture(random);
    const leaves = new THREE.MeshStandardMaterial({
        map, alphaTest: .45, side: THREE.DoubleSide, roughness: .9,
        emissive: 0x1d280c, emissiveMap: map, emissiveIntensity: .5
    });
    const depth = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45
    });
    const dummy = new THREE.Object3D();
    function instances(geometry, material, matrices) {
        const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.castShadow = mesh.receiveShadow = true;
        if (material === leaves) mesh.customDepthMaterial = depth;
        mesh.computeBoundingSphere();
        group.add(mesh);
    }
    function matrix(x, y, z, sx, sy, sz) {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, random() * 7, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        return dummy.matrix.clone();
    }

    // Shrubs on flat ledges and the summit
    const meshes = [];
    rock.traverse(o => { if (o.isMesh) meshes.push(o); });
    const shrubs = [], point = new THREE.Vector3(), normal = new THREE.Vector3();
    for (const mesh of meshes) {
        const sampler = new MeshSurfaceSampler(mesh).setRandomGenerator(random).build();
        const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
        const tries = Math.ceil(SUMMIT_SHRUBS * 6 / meshes.length);
        const limit = shrubs.length + Math.ceil(SUMMIT_SHRUBS / meshes.length);
        for (let i = 0; i < tries && shrubs.length < limit; i++) {
            sampler.sample(point, normal);
            point.applyMatrix4(mesh.matrixWorld);
            normal.applyNormalMatrix(normalMatrix);
            if (normal.y < .72 || point.y < 12 || nearGameplay(point, 8)) continue;
            const s = .8 + random() * 1.8;
            shrubs.push(matrix(point.x, point.y + s * .35, point.z, s, s * .75, s));
        }
    }
    instances(clumpGeometry(random, 12), leaves, shrubs);

    // Forest ring hiding the join between the rock and the ground
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
    const trunks = [], crowns = [];
    for (let i = 0; i < FOOT_TREES * 4 && trunks.length < FOOT_TREES; i++) {
        const a = random() * Math.PI * 2, r = 72 + random() * 88;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (x < -60 && Math.abs(z) < 16) continue; // western entrance
        const ground = getTerrainHeight(x, z);
        ray.set(point.set(x, 400, z), down);
        const hit = ray.intersectObject(rock, true)[0];
        if (hit && hit.point.y > ground + 2) continue;
        if (nearGameplay(point.set(x, ground + 6, z), 11)) continue;
        const h = 6 + random() * 7, w = 2.6 + random() * 2;
        trunks.push(matrix(x, ground + h * .4, z, 1, h * .85, 1));
        crowns.push(matrix(x, ground + h, z, w, w * .75, w));
    }
    const bark = new THREE.MeshStandardMaterial({ color: 0x4e3f30, roughness: 1 });
    instances(new THREE.CylinderGeometry(.18, .42, 1, 6), bark, trunks);
    instances(clumpGeometry(random, 34), leaves, crowns);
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

            // Stone surface, then plants
            applyRockSurface(container);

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

            addVegetation(group, container);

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