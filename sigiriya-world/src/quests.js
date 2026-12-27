
import * as THREE from 'three';

import { getTerrainHeight } from './terrain.js';

export function createQuestSystem(
    scene,
    player,
    npcSystem
) {

    const SAVE_KEY = 'sigiriya-story-v1';

    // ======================================
    // MISSIONS
    // ======================================

    const missions = [

        {
            title: 'Speak to a Villager',
            description:
                'Find a villager in the royal gardens and press E.',
            type: 'npc',
            dialogue:
                'Welcome, traveller. An old message lies near the boulder shelter. Seek the stone tablet.'
        },

        {
            title: 'The Forgotten Tablet',
            description:
                'Investigate the stone tablet near the rock shelter.',
            type: 'location',
            x: -168,
            z: -55,
            dialogue:
                'The tablet points towards the ancient Mirror Wall. Another clue awaits along the ascent.'
        },

        {
            title: 'Message on the Mirror Wall',
            description:
                'Follow the ancient ascent and discover the next clue.',
            type: 'location',
            x: -112,
            z: -28,
            dialogue:
                'The message speaks of a guardian carved in the form of a great lion. Continue towards the Lion Gateway.'
        },

        {
            title: 'Guardian of the Lion Gate',
            description:
                'Investigate the Lion Terrace.',
            type: 'location',
            x: 0,
            z: -88,
            dialogue:
                'The final message rests in the royal courtyard above. Ascend to the summit.'
        },

        {
            title: 'The Royal Secret',
            description:
                'Reach the royal palace and uncover the forgotten message.',
            type: 'location',
            x: -10,
            z: -5,
            dialogue:
                'You have uncovered the forgotten message. Your journey through ancient Sigiriya is complete.'
        }

    ];

    // ======================================
    // SAVE AND LOAD
    // ======================================

    function loadProgress() {

        try {

            const value = Number(

                localStorage.getItem(SAVE_KEY)

            );

            return Number.isInteger(value)

                ? THREE.MathUtils.clamp(

                    value, 0, missions.length

                )

                : 0;

        } catch {

            return 0;

        }
    }

    let currentMission = loadProgress();

    function saveProgress() {

        try {

            localStorage.setItem(

                SAVE_KEY,

                String(currentMission)

            );

        } catch {

            // Storage may be disabled.

        }
    }

    // ======================================
    // MISSION HUD
    // ======================================

    const hud =
        document.createElement('div');

    Object.assign(hud.style, {

        position: 'absolute',

        left: '24px',

        bottom: '65px',

        width: '300px',

        maxWidth: '85vw',

        background: 'rgba(15,22,18,0.85)',

        border: '1px solid #b89b6044',

        borderRadius: '10px',

        padding: '18px',

        color: '#ffffff',

        fontFamily: 'Arial, sans-serif',

        zIndex: '100',

        pointerEvents: 'none'

    });

    document.body.appendChild(hud);

    const heading = document.createElement('div');

    heading.textContent = 'CURRENT OBJECTIVE';

    heading.style.cssText =

        'color:#d2b87c;font-size:10px;letter-spacing:2px;margin-bottom:10px;';

    hud.appendChild(heading);

    const title = document.createElement('h3');

    title.style.cssText =

        'font-size:18px;margin-bottom:8px;';

    hud.appendChild(title);

    const description =
        document.createElement('p');

    description.style.cssText =

        'font-size:13px;line-height:1.5;color:#ddd;margin-bottom:14px;';

    hud.appendChild(description);

    const progress = document.createElement('div');

    progress.style.cssText =

        'height:5px;background:#ffffff22;border-radius:5px;overflow:hidden;';

    hud.appendChild(progress);

    const progressBar =
        document.createElement('div');

    progressBar.style.cssText =

        'height:100%;background:#c6a76b;transition:width .3s;';

    progress.appendChild(progressBar);

    const progressText =
        document.createElement('div');

    progressText.style.cssText =

        'font-size:11px;color:#bbb;margin-top:7px;';

    hud.appendChild(progressText);

    // ======================================
    // INTERACTION PROMPT
    // ======================================

    const prompt =
        document.createElement('div');

    Object.assign(prompt.style, {

        position: 'absolute',

        left: '50%',

        bottom: '85px',

        transform: 'translateX(-50%)',

        padding: '12px 22px',

        background: '#111c',

        color: '#fff',

        borderRadius: '8px',

        zIndex: '110',

        pointerEvents: 'none',

        display: 'none',

        fontSize: '14px'

    });

    document.body.appendChild(prompt);

    // ======================================
    // DIALOGUE BOX
    // ======================================

    const dialogue =
        document.createElement('div');

    Object.assign(dialogue.style, {

        position: 'absolute',

        top: '25%',

        left: '50%',

        transform: 'translateX(-50%)',

        width: '460px',

        maxWidth: '85vw',

        padding: '22px',

        background: '#111b16ed',

        border: '1px solid #c6a76b',

        borderRadius: '10px',

        color: '#fff',

        lineHeight: '1.6',

        zIndex: '120',

        display: 'none',

        pointerEvents: 'none'

    });

    document.body.appendChild(dialogue);

    let dialogueTimer;

    function showDialogue(speaker, message) {

        clearTimeout(dialogueTimer);

        dialogue.replaceChildren();

        const name = document.createElement('strong');

        name.textContent = speaker;

        name.style.color = '#c6a76b';

        const text = document.createElement('p');

        text.textContent = message;

        text.style.marginTop = '8px';

        dialogue.append(name, text);

        dialogue.style.display = 'block';

        dialogueTimer = setTimeout(() => {

            dialogue.style.display = 'none';

        }, 9000);
    }

    // ======================================
    // DISCOVERY MARKERS
    // ======================================

    const markers = [];

    missions.forEach((mission, index) => {

        if (mission.type !== 'location') return;

        const marker = new THREE.Group();

        const crystal = new THREE.Mesh(

            new THREE.OctahedronGeometry(0.35),

            new THREE.MeshStandardMaterial({

                color: 0xe6c977,

                emissive: 0xd5a844,

                emissiveIntensity: 1.5,

                roughness: 0.35

            })

        );

        crystal.position.y = 1.3;

        marker.add(crystal);

        const ring = new THREE.Mesh(

            new THREE.TorusGeometry(

                0.75, 0.045, 8, 32

            ),

            new THREE.MeshBasicMaterial({

                color: 0xe6c977

            })

        );

        ring.rotation.x = -Math.PI / 2;

        ring.position.y = 0.08;

        marker.add(ring);

        marker.position.set(

            mission.x,

            getTerrainHeight(

                mission.x,

                mission.z

            ),

            mission.z

        );

        marker.visible = false;

        scene.add(marker);

        markers.push({

            index,

            marker,

            crystal

        });
    });

    // ======================================
    // UPDATE MISSION HUD
    // ======================================

    function refreshHUD() {

        const finished =

            currentMission >= missions.length;

        title.textContent = finished

            ? 'Journey Completed'

            : missions[currentMission].title;

        description.textContent = finished

            ? 'The forgotten message has been discovered. Continue exploring the kingdom.'

            : missions[currentMission].description;

        progressBar.style.width =

            `${currentMission / missions.length * 100}%`;

        progressText.textContent =

            `${currentMission} / ${missions.length} missions completed`;

        for (const item of markers) {

            item.marker.visible =

                item.index === currentMission;

        }
    }

    // ======================================
    // FIND NEAREST NPC
    // ======================================

    function nearestNPC(position) {

        let nearest = null;

        let shortest = 4;

        for (const npc of npcSystem.npcs) {

            const distance =

                position.distanceTo(

                    npc.model.position

                );

            if (distance < shortest) {

                shortest = distance;

                nearest = npc;

            }
        }

        return nearest;
    }

    // ======================================
    // FIND INTERACTION
    // ======================================

    function getInteraction() {

        if (!player.isActive()) return null;

        const position =
            player.getPosition();

        const mission =
            missions[currentMission];

        if (mission?.type === 'location') {

            const marker = markers.find(

                item => item.index === currentMission

            );

            if (

                marker &&

                position.distanceTo(

                    marker.marker.position

                ) <= 3.5

            ) {

                return {

                    type: 'mission'

                };
            }
        }

        const npc =
            nearestNPC(position);

        if (npc) {

            return {

                type: mission?.type === 'npc'

                    ? 'mission'

                    : 'npc'

            };
        }

        return null;
    }

    // ======================================
    // INTERACTION KEY
    // ======================================

    document.addEventListener('keydown', event => {

        if (

            event.code !== 'KeyE' ||

            event.repeat

        ) return;

        const interaction =
            getInteraction();

        if (!interaction) return;

        if (interaction.type === 'npc') {

            showDialogue(

                'Villager',

                'May your journey through the kingdom reveal its wonders.'

            );

            return;
        }

        const mission = missions[currentMission];

        if (!mission) return;

        showDialogue(

            mission.type === 'npc'

                ? 'Villager'

                : 'Discovery',

            mission.dialogue

        );

        currentMission++;

        saveProgress();

        refreshHUD();

    });

    // ======================================
    // RESET STORY
    // ======================================

    const resetButton =
        document.createElement('button');

    resetButton.textContent = 'Reset Story';

    Object.assign(resetButton.style, {

        display: 'block',

        marginTop: '12px',

        padding: '6px 10px',

        background: 'transparent',

        color: '#d2b87c',

        border: '1px solid #d2b87c55',

        borderRadius: '4px',

        cursor: 'pointer',

        pointerEvents: 'auto'

    });

    hud.appendChild(resetButton);

    resetButton.addEventListener('click', () => {

        if (player.isActive()) return;

        if (!window.confirm(

            'Restart all story missions?'

        )) return;

        currentMission = 0;

        saveProgress();

        refreshHUD();

        dialogue.style.display = 'none';

    });

    // ======================================
    // GAME LOOP
    // ======================================

    let time = 0;

    function update(delta) {

        time += delta;

        for (const item of markers) {

            if (!item.marker.visible) continue;

            item.crystal.rotation.y += delta;

            item.crystal.position.y =

                1.3 + Math.sin(time * 2) * 0.15;

        }

        const interaction =
            getInteraction();

        prompt.style.display =

            interaction ? 'block' : 'none';

        prompt.textContent =

            interaction?.type === 'npc' ||

            missions[currentMission]?.type === 'npc'

                ? '[ E ] Speak'

                : '[ E ] Investigate';

        resetButton.style.display =

            player.isActive()

                ? 'none'

                : 'block';

    }

    refreshHUD();

    return {

        update

    };
}
