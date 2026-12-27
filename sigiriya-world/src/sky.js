import * as THREE from 'three';

// 4 real minutes = 24 game hours.
export const DAY_DURATION_SECONDS = 240;
const START_HOUR = 8.5;
const SKY_RADIUS = 1850;

function seededRandom(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function smooth(a,b,x) {
    return THREE.MathUtils.smoothstep(x,a,b);
}

function makeSky() {
    const uniforms = {
        sunDirection: {value: new THREE.Vector3(1,0,0)},
        daylight: {value: 1},
        twilight: {value: 0},
        night: {value: 0}
    };
    const material = new THREE.ShaderMaterial({
        uniforms,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        vertexShader: /* glsl */`
            varying vec3 vDirection;
            void main(){
                vDirection=position;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
            }
        `,
        fragmentShader: /* glsl */`
            varying vec3 vDirection;
            uniform vec3 sunDirection;
            uniform float daylight;
            uniform float twilight;
            uniform float night;
            void main(){
                vec3 dir=normalize(vDirection);
                float altitude=clamp(dir.y,0.0,1.0);
                vec3 dayHorizon=vec3(.58,.77,.90);
                vec3 dayZenith=vec3(.10,.31,.61);
                vec3 nightHorizon=vec3(.023,.040,.075);
                vec3 nightZenith=vec3(.003,.009,.028);
                vec3 dayColor=mix(dayHorizon,dayZenith,pow(altitude,.6));
                vec3 nightColor=mix(nightHorizon,nightZenith,pow(altitude,.5));
                vec3 col=mix(nightColor,dayColor,daylight);

                // Warm sunset/sunrise appears near the sun and horizon.
                float towardSun=max(dot(dir,normalize(sunDirection)),0.0);
                float warmBand=exp(-abs(dir.y)*5.0)*(.24+.76*pow(towardSun,3.0));
                col=mix(col,vec3(.92,.30,.075),twilight*warmBand*.75);

                float sunDot=dot(dir,normalize(sunDirection));
                float sunDisk=smoothstep(.99940,.99978,sunDot);
                float sunGlow=pow(max(sunDot,0.0),72.0);
                float sunVisible=smoothstep(-.075,.015,sunDirection.y);
                col+=vec3(1.0,.57,.20)*sunGlow*.28*sunVisible;
                col+=vec3(4.2,3.0,1.65)*sunDisk*sunVisible;

                // Stylized moon, opposite the sun.
                vec3 moonDir=-normalize(sunDirection);
                float moonDot=dot(dir,moonDir);
                float moonDisk=smoothstep(.99966,.99984,moonDot);
                float moonGlow=pow(max(moonDot,0.0),180.0);
                col+=vec3(.35,.54,.82)*moonGlow*.1*night;
                col+=vec3(.8,1.0,1.4)*moonDisk*night;

                gl_FragColor=vec4(col,1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }
        `
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS,48,24),material);
    sky.renderOrder=-100;
    sky.frustumCulled=false;
    return {sky,uniforms};
}

function makeStars() {
    const rand=seededRandom(88203);
    const positions=[],colors=[];
    const warm=new THREE.Color(0xffe8cf),cool=new THREE.Color(0xb9d6ff),color=new THREE.Color();
    for(let i=0;i<1100;i++){
        const azimuth=rand()*Math.PI*2;
        const y=.07+rand()*.93;
        const r=Math.sqrt(1-y*y);
        positions.push(Math.cos(azimuth)*r*1600,y*1600,Math.sin(azimuth)*r*1600);
        color.copy(warm).lerp(cool,rand()).multiplyScalar(.55+rand()*.45);
        colors.push(color.r,color.g,color.b);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const material=new THREE.PointsMaterial({
        size:1.55,sizeAttenuation:false,vertexColors:true,transparent:true,
        opacity:0,depthWrite:false,fog:false,toneMapped:false
    });
    const stars=new THREE.Points(geometry,material);
    stars.frustumCulled=false;
    return stars;
}

export function createDayNightSystem(scene,{sun,ambient,hemisphere,fill,renderer}) {
    const {sky,uniforms}=makeSky();
    const stars=makeStars();
    scene.add(sky,stars);

    const moon=new THREE.DirectionalLight(0xadcfff,0);
    const moonTarget=new THREE.Object3D();
    moonTarget.position.copy(sun.target.position);
    moon.target=moonTarget;
    scene.add(moon,moonTarget); // Moon light has no shadow map to reduce GPU cost.

    let hour=START_HOUR;
    let paused=false;
    const sunDirection=new THREE.Vector3();
    const dayFog=new THREE.Color(0xa9cbe0);
    const nightFog=new THREE.Color(0x101e32);
    const warmFog=new THREE.Color(0xa67051);
    const fogColor=new THREE.Color();
    const noonSun=new THREE.Color(0xffe3bc);
    const edgeSun=new THREE.Color(0xffa25e);
    const dayHemi=new THREE.Color(0xc3e0ff);
    const nightHemi=new THREE.Color(0x8098c2);

    // Small game clock and time controls.
    const clock=document.createElement('div');
    Object.assign(clock.style,{
        position:'absolute',right:'30px',top:'83px',
        background:'rgba(15,22,18,.76)',border:'1px solid #ffffff25',
        borderRadius:'8px',padding:'10px 14px',color:'white',
        fontFamily:'Arial,sans-serif',zIndex:'90',textAlign:'right',pointerEvents:'none'
    });
    const clockTime=document.createElement('div');
    clockTime.style.cssText='font-size:20px;font-weight:600;letter-spacing:1px';
    const phase=document.createElement('div');
    phase.style.cssText='color:#d8c6a3;font-size:11px;margin-top:4px;letter-spacing:1px';
    const help=document.createElement('div');
    help.style.cssText='color:#b8b8b8;font-size:10px;margin-top:5px';
    help.textContent='1–4: Time presets  |  T: Pause';
    clock.append(clockTime,phase,help);
    document.body.appendChild(clock);

    function keyHandler(event){
        if(event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
        if(event.target instanceof HTMLElement&&['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
        if(event.code==='KeyT')paused=!paused;
        const times={Digit1:6.1,Digit2:12,Digit3:17.8,Digit4:0};
        if(event.code in times)hour=times[event.code];
    }
    document.addEventListener('keydown',keyHandler);

    function update(delta,camera){
        if(!paused)hour=(hour+Math.min(Math.max(delta,0),.05)*24/DAY_DURATION_SECONDS)%24;
        const angle=(hour-6)/24*Math.PI*2;
        // East at sunrise (+X), west at sunset (-X).
        sunDirection.set(Math.cos(angle),Math.sin(angle),-.12).normalize();
        const elevation=sunDirection.y;
        const daylight=smooth(-.12,.20,elevation);
        const twilight=(1-smooth(.015,.30,Math.abs(elevation)))*smooth(-.22,-.06,elevation);
        const night=1-smooth(-.20,.02,elevation);
        const direct=smooth(-.025,.18,elevation);
        uniforms.sunDirection.value.copy(sunDirection);
        uniforms.daylight.value=daylight;
        uniforms.twilight.value=twilight;
        uniforms.night.value=night;
        sky.position.copy(camera.position);
        stars.position.copy(camera.position);
        stars.material.opacity=night*.92;
        stars.visible=night>.015;

        sun.position.copy(sun.target.position).addScaledVector(sunDirection,550);
        sun.intensity=3.5*direct;
        sun.color.copy(noonSun).lerp(edgeSun,twilight*.8);
        // Do not waste shadow rendering while the sun is below the horizon.
        sun.castShadow=direct>.01;
        moon.position.copy(moonTarget.position).addScaledVector(sunDirection,-500);
        moon.intensity=.65*night;
        ambient.intensity=THREE.MathUtils.lerp(.25,.50,daylight);
        hemisphere.intensity=THREE.MathUtils.lerp(.45,1.65,daylight);
        hemisphere.color.copy(nightHemi).lerp(dayHemi,daylight);
        fill.intensity=THREE.MathUtils.lerp(.10,.40,daylight);
        renderer.toneMappingExposure=THREE.MathUtils.lerp(.95,1.1,daylight);
        fogColor.copy(nightFog).lerp(dayFog,daylight).lerp(warmFog,twilight*.42);
        if(scene.fog)scene.fog.color.copy(fogColor);
        if(scene.background?.isColor)scene.background.copy(fogColor);

        const minute=Math.floor(hour*60);
        clockTime.textContent=`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
        const name=hour<5.5||hour>=19?'Night':hour<7?'Sunrise':hour<16.5?'Daylight':hour<19?'Sunset':'Night';
        phase.textContent=name.toUpperCase()+(paused?' • PAUSED':'');
    }
    function dispose(){
        document.removeEventListener('keydown',keyHandler);
        clock.remove();scene.remove(sky,stars,moon,moonTarget);
        sky.geometry.dispose();sky.material.dispose();stars.geometry.dispose();stars.material.dispose();
    }
    return {update,dispose,getHour:()=>hour};
}
