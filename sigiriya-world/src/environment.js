import * as THREE from 'three';
import { getTerrainHeight, isGardenArea } from './terrain.js';
import {isVillageArea} from './villageLayout.js';

// Counts can be reduced on slower computers.
const TREE_COUNT = 1800;
const BRANCHES_PER_TREE = 4;
const CANOPIES_PER_TREE = 5;
const CARDS_PER_TREE = 6;
const GRASS_COUNT = 11000;
const BUSH_COUNT = 350;

function seededRandom(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function groundMaps() {
    const size = 512;
    const colorCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    colorCanvas.width = colorCanvas.height = size;
    bumpCanvas.width = bumpCanvas.height = size;
    const colorCtx = colorCanvas.getContext('2d');
    const bumpCtx = bumpCanvas.getContext('2d');
    const c = colorCtx.createImageData(size, size);
    const b = bumpCtx.createImageData(size, size);
    const rand = seededRandom(451);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size * Math.PI * 2;
            const v = y / size * Math.PI * 2;
            const broad = Math.sin(u * 4 + Math.sin(v * 3) * 1.7) * Math.cos(v * 5 - u * 2);
            const fine = Math.sin(u * 29 + v * 17) * Math.sin(v * 43 - u * 18);
            const grain = rand();
            const i = (y * size + x) * 4;
            const tint = 220 + broad * 15 + fine * 6 + grain * 13;
            c.data[i] = tint;
            c.data[i + 1] = tint;
            c.data[i + 2] = tint - 8;
            c.data[i + 3] = 255;
            const relief = 124 + broad * 25 + fine * 12 + grain * 25;
            b.data[i] = b.data[i + 1] = b.data[i + 2] = relief;
            b.data[i + 3] = 255;
        }
    }
    colorCtx.putImageData(c, 0, 0);
    bumpCtx.putImageData(b, 0, 0);
    function texture(canvas, isColor) {
        const t = new THREE.CanvasTexture(canvas);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(75, 75);
        t.anisotropy = 4;
        if (isColor) t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }
    return { map: texture(colorCanvas, true), bumpMap: texture(bumpCanvas, false) };
}

// Draw a transparent leaf cluster; alpha-tested cards soften the solid canopies.
function leafCardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(811);
    const colors = ['#a0a65c','#83933e','#667f32','#526b28','#9ea84f','#738944'];
    for (let i = 0; i < 230; i++) {
        const angle = rand() * Math.PI * 2;
        const radius = Math.sqrt(rand()) * 105;
        const x = 128 + Math.cos(angle) * radius;
        const y = 128 + Math.sin(angle) * radius * .84;
        const w = 3 + rand() * 5;
        const h = 8 + rand() * 12;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + (rand() - .5) * 2);
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.quadraticCurveTo(w * 1.3, -h * .25, 0, h);
        ctx.quadraticCurveTo(-w * 1.3, -h * .25, 0, -h);
        ctx.fill();
        ctx.strokeStyle = '#485b2a';
        ctx.lineWidth = .55;
        ctx.beginPath(); ctx.moveTo(0, -h * .65); ctx.lineTo(0, h * .6); ctx.stroke();
        ctx.restore();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

function organicCanopy() {
    const geometry = new THREE.IcosahedronGeometry(1, 1);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const wobble = 1 + Math.sin(x * 9 + y * 4) * Math.cos(z * 8 - y * 6) * .12;
        p.setXYZ(i, x * wobble, y * wobble, z * wobble);
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
    return geometry;
}

function grassClumpGeometry() {
    const p = [], idx = [];
    const rand = seededRandom(722);
    // Five bent grass blades, each made of two connected triangles and a tip.
    for (let i = 0; i < 5; i++) {
        const angle = rand() * Math.PI * 2;
        const r = rand() * .17;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const h = .20 + rand() * .35;
        const w = .025 + rand() * .025;
        const sx = Math.cos(angle) * w;
        const sz = Math.sin(angle) * w;
        const bendX = Math.sin(angle) * .14;
        const bendZ = -Math.cos(angle) * .14;
        const base = p.length / 3;
        p.push(x-sx,0,z-sz, x+sx,0,z+sz,
            x-sx*.55+bendX*.4,h*.55,z-sz*.55+bendZ*.4,
            x+sx*.55+bendX*.4,h*.55,z+sz*.55+bendZ*.4,
            x+bendX,h,z+bendZ);
        idx.push(base,base+1,base+2, base+1,base+3,base+2, base+2,base+3,base+4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}

export function createEnvironment(scene) {
    const random = seededRandom(2026);
    const root = new THREE.Group();
    root.name = 'Environment V2.2';
    scene.add(root);

    // Existing height function: generate terrain before gateway and summit are enabled.
    const terrainGeometry = new THREE.PlaneGeometry(2000, 2000, 220, 220);
    terrainGeometry.rotateX(-Math.PI/2);
    const position = terrainGeometry.attributes.position;
    const terrainColors = [];
    const color = new THREE.Color();
    const grass = new THREE.Color(0x647a42);
    const darkGrass = new THREE.Color(0x41572c);
    const drySoil = new THREE.Color(0xa18b64);
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), z = position.getZ(i);
        position.setY(i, getTerrainHeight(x,z));
        const variation = (Math.sin(x*.027 + Math.sin(z*.011)*3) * Math.cos(z*.031) + 1)/2;
        color.copy(grass).lerp(darkGrass, variation*.65);
        if (isGardenArea(x,z)) color.lerp(drySoil,.72);
        if (isVillageArea(x,z)) color.lerp(drySoil,.48);
        terrainColors.push(color.r,color.g,color.b);
    }
    terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors,3));
    position.needsUpdate = true;
    terrainGeometry.computeVertexNormals();
    const maps = groundMaps();
    const terrain = new THREE.Mesh(terrainGeometry, new THREE.MeshStandardMaterial({
        vertexColors:true, map:maps.map, bumpMap:maps.bumpMap,
        bumpScale:.32, roughness:.98
    }));
    terrain.name = 'Textured terrain';
    terrain.receiveShadow = true;
    root.add(terrain);

    // Efficient instanced vegetation, independent of the existing gameplay systems.
    const bark = new THREE.MeshStandardMaterial({color:0x6a5140,roughness:1});
    const leafCore = new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
    const leafCard = new THREE.MeshStandardMaterial({
        map:leafCardTexture(), alphaTest:.48, side:THREE.DoubleSide,
        roughness:1, transparent:false
    });
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.62,1,8),bark,TREE_COUNT);
    const branches = new THREE.InstancedMesh(new THREE.CylinderGeometry(.10,.32,1,6),bark,TREE_COUNT*BRANCHES_PER_TREE);
    const canopyGeometry = organicCanopy();
    const cores = new THREE.InstancedMesh(canopyGeometry,leafCore,TREE_COUNT*CANOPIES_PER_TREE);
    const cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),leafCard,TREE_COUNT*CARDS_PER_TREE);
    for (const mesh of [trunk,branches,cores]) {mesh.castShadow=true;mesh.receiveShadow=true;}
    cards.receiveShadow = true; // no expensive alpha-tested shadow casting
    root.add(trunk,branches,cores,cards);

    const dummy = new THREE.Object3D();
    const axis = new THREE.Vector3(0,1,0);
    const direction = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const leafColors = [0x4b672b,0x5f7937,0x6b833d,0x3c5929,0x75874a];
    function branchMatrix(mesh,index,start,end,thickness){
        direction.subVectors(end,start);
        mid.addVectors(start,end).multiplyScalar(.5);
        dummy.position.copy(mid);
        dummy.quaternion.setFromUnitVectors(axis,direction.clone().normalize());
        dummy.scale.set(thickness,direction.length(),thickness);
        dummy.updateMatrix();
        mesh.setMatrixAt(index,dummy.matrix);
    }
    function clearOfSite(x,z,pad=12) {
        return Math.hypot(x,z)>160 && !isGardenArea(x,z,pad) && !isVillageArea(x,z,pad);
    }
    for(let i=0;i<TREE_COUNT;i++){
        let x,z;
        do {
            // Most trees near the archaeological complex; remainder cover distant hills.
            const span = i < TREE_COUNT*.65 ? 1150 : 1850;
            x=(random()-.5)*span;z=(random()-.5)*span;
        } while(!clearOfSite(x,z,12));
        const y = getTerrainHeight(x,z);
        const h = 7 + random()*9;
        const w = 2.5 + random()*3.2;
        const rotation = random()*Math.PI*2;
        a.set(x,y,z);b.set(x+Math.sin(rotation)*.38,y+h*.8,z+Math.cos(rotation)*.38);
        branchMatrix(trunk,i,a,b,.65+random()*.5);
        for(let j=0;j<BRANCHES_PER_TREE;j++){
            const angle=rotation+j/BRANCHES_PER_TREE*Math.PI*2;
            a.set(x,y+h*.48,z);
            b.set(x+Math.cos(angle)*w*.66,y+h*.87,z+Math.sin(angle)*w*.66);
            branchMatrix(branches,i*BRANCHES_PER_TREE+j,a,b,.58+random()*.3);
        }
        for(let j=0;j<CANOPIES_PER_TREE;j++){
            const angle=rotation+j/CANOPIES_PER_TREE*Math.PI*2;
            dummy.position.set(x+Math.cos(angle)*w*.6,y+h*(.82+random()*.12),z+Math.sin(angle)*w*.6);
            dummy.rotation.set(random()*.7,angle,random()*.5);
            dummy.scale.set(w*.67,w*.48,w*.69);
            dummy.updateMatrix();
            const id=i*CANOPIES_PER_TREE+j;
            cores.setMatrixAt(id,dummy.matrix);
            cores.setColorAt(id,new THREE.Color(leafColors[Math.floor(random()*leafColors.length)]));
        }
        for(let j=0;j<CARDS_PER_TREE;j++){
            const angle=rotation+j/CARDS_PER_TREE*Math.PI*2;
            dummy.position.set(x+Math.cos(angle)*w*.75,y+h*(.82+random()*.18),z+Math.sin(angle)*w*.75);
            dummy.rotation.set((random()-.5)*1.4,angle+Math.PI/2,(random()-.5)*.6);
            dummy.scale.set(w*1.7,w*1.6,1);
            dummy.updateMatrix();cards.setMatrixAt(i*CARDS_PER_TREE+j,dummy.matrix);
        }
    }
    for(const m of [trunk,branches,cores,cards]){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}
    if(cores.instanceColor)cores.instanceColor.needsUpdate=true;

    // Low-growing shrubs around the woodland.
    const bushes=new THREE.InstancedMesh(canopyGeometry,leafCore,BUSH_COUNT);
    bushes.receiveShadow=true;
    for(let i=0;i<BUSH_COUNT;i++){
        let x,z;
        do{x=(random()-.5)*1000;z=(random()-.5)*800;}while(!clearOfSite(x,z,6));
        const scale=.55+random()*1.2;
        dummy.position.set(x,getTerrainHeight(x,z)+scale*.44,z);
        dummy.rotation.set(0,random()*Math.PI*2,0);
        dummy.scale.set(scale,scale*.66,scale*.9);
        dummy.updateMatrix();bushes.setMatrixAt(i,dummy.matrix);
        bushes.setColorAt(i,new THREE.Color(leafColors[Math.floor(random()*leafColors.length)]));
    }
    bushes.instanceMatrix.needsUpdate=true;if(bushes.instanceColor)bushes.instanceColor.needsUpdate=true;
    bushes.computeBoundingSphere();root.add(bushes);

    // Instanced grass clumps only in the useful foreground area.
    const grassMesh=new THREE.InstancedMesh(grassClumpGeometry(),new THREE.MeshStandardMaterial({
        color:0xffffff,roughness:1,side:THREE.DoubleSide
    }),GRASS_COUNT);
    const grassColors=[0x7e9250,0x667f3d,0x93a25f,0x586f36,0xa49a57];
    for(let i=0;i<GRASS_COUNT;i++){
        let x,z;
        do{x=(random()-.5)*1000-50;z=(random()-.5)*650;}while(!clearOfSite(x,z,3));
        const s=.6+random()*.9;
        dummy.position.set(x,getTerrainHeight(x,z)-.035,z);
        dummy.rotation.set(0,random()*Math.PI*2,0);
        dummy.scale.set(s,s,s);
        dummy.updateMatrix();grassMesh.setMatrixAt(i,dummy.matrix);
        grassMesh.setColorAt(i,new THREE.Color(grassColors[Math.floor(random()*grassColors.length)]));
    }
    grassMesh.instanceMatrix.needsUpdate=true;if(grassMesh.instanceColor)grassMesh.instanceColor.needsUpdate=true;
    grassMesh.computeBoundingSphere();root.add(grassMesh);
    console.log('Environment V2.2:',{trees:TREE_COUNT,grassClumps:GRASS_COUNT,bushes:BUSH_COUNT});
    return {model:root};
}
