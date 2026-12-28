import * as T from 'three';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { featureAt, linesFor, features, lonLatToVector } from './geo';
import { createGeoTexture } from './geoTexture';
import type { GlobeControlsHandle } from './GlobeControls';
import { playCountryClick } from '../../utils/sounds';
function borderGeometry() {
    const positions: number[] = [];
    for (const country of features)
        for (const line of linesFor(country)) {
            let previous: T.Vector3 | undefined;
            for (const [x, y] of line) {
                const p = lonLatToVector(x, y, 2.00025);
                if (previous)
                    positions.push(previous.x, previous.y, previous.z, p.x, p.y, p.z);
                previous = p;
            }
        }
    return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(positions, 3));
}
// All network requests and GPU resources belong to the explorer only.
function createAtlas(canvas: HTMLCanvasElement, select: (id: number) => void) {
    let disposed = false;
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, .01, 50), rad = Math.PI / 180;
    let lon = 56, lat = 21, zoom = 1, frame = 0, timer = 0, dragged = false;
    function surface(w: number, h: number) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const value = new T.CanvasTexture(c);
        value.generateMipmaps = false;
        value.minFilter = T.LinearFilter;
        return { ctx: c.getContext('2d')!, value };
    }
    const width = Math.min(4096, renderer.capabilities.maxTextureSize);
    const base = surface(width, width / 2), fine = surface(1536, 1536);
    const u = { windowUV: { value: new T.Vector3() }, base, fine, mask: { value: createGeoTexture(width) }, selected: { value: -1 }, cloud: { value: 0 }, density: { value: 0 } };
    const globe = new T.Mesh(new T.SphereGeometry(2, 384, 224), new T.ShaderMaterial({ uniforms: u,
        vertexShader: `varying vec2 st; varying vec3 N,E,P;
 void main(){st=uv;N=normalMatrix*normal;P=normal;vec4 p=modelViewMatrix*vec4(position,1.);E=-p.xyz;gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec2 st;varying vec3 N,E,P;
 uniform sampler2D base,fine,mask;uniform vec3 windowUV;uniform float selected,cloud,density;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 a=vec3(1,0,0);
 return mix(mix(mix(hash(i),hash(i+a),f.x),mix(hash(i+a.yxz),hash(i+a+a.yxz),f.x),f.y),
 mix(mix(hash(i+a.zyx),hash(i+a+a.zyx),f.x),mix(hash(i+a.yxz+a.zyx),hash(i+1.),f.x),f.y),f.z);}
 void main(){
 vec3 n=normalize(N),e=normalize(E);float edge=1.-clamp(dot(n,e),0.,1.);
 vec4 photo=texture2D(base,st);vec3 data=texture2D(mask,st).rgb;
 float id=floor(data.r*255.+.5)+256.*floor(data.g*255.+.5);
 vec2 m=vec2(data.b,abs(id-selected)<.5?data.b:0.);
 vec3 col=mix(vec3(.06,.48,.78),vec3(.45,.77,.37),m.r);
 {
 vec3 rgb=photo.rgb;
 vec2 t=vec2(fract(st.x-windowUV.x),.5-atanh(clamp(sin((st.y-.5)*3.14159265),-.99999,.99999))/6.2831853-windowUV.y)*windowUV.z;
 if(windowUV.z>0.&&all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))){
 vec4 image=texture2D(fine,vec2(t.x,1.-t.y));
 float blend=smoothstep(0.,.06,min(min(t.x,t.y),min(1.-t.x,1.-t.y)));
 rgb=mix(rgb,image.rgb,blend*image.a);photo.a=max(photo.a,image.a);}
 float ocean=clamp((rgb.b-rgb.r)*4.,0.,1.);
 vec3 sea=vec3(.02,.18,.36)+rgb*vec3(.6,.85,.95);
 vec3 land=rgb*1.09+vec3(.075,.12,.045);
 col=mix(col,mix(land,sea,ocean),photo.a);
 if(cloud>.5){vec3 p=normalize(P)*12.;p.y+=noise(p*.55)*1.8;
 float f=noise(p)*.5+noise(p*2.4)*.25+noise(p*5.4)*.15+noise(p*15.)*.1;
 col=mix(col,vec3(1.),smoothstep(.52,.76,f)*.71*(1.-density));}
 col*=.84+.24*max(dot(n,normalize(vec3(-.5,.6,1.))),0.);
 col=mix(col,vec3(.43,.85,1.),pow(edge,3.)*.88);
 }
 col=mix(col,vec3(1.,.71,.08),m.g*.43);
 gl_FragColor=vec4(col,1.);}` }));
    const borders = new T.LineSegments(borderGeometry(), new T.LineBasicMaterial({ color: 0xfff6d7, transparent: true, opacity: .72, depthWrite: false }));
    scene.add(globe, borders);
    function draw() { if (!disposed && !frame)
        frame = requestAnimationFrame(() => { frame = 0; renderer.render(scene, camera); }); }
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
        if (disposed)
            return;
        base.ctx.drawImage(image, 0, 0, width, width / 2);
        base.value.needsUpdate = true;
        draw();
    };
    image.src = 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg';
    // Request visible Mercator tiles after navigation settles, centre first.
    const cache = new Map<string, Promise<HTMLImageElement | null>>();
    function tile(z: number, x: number, y: number): Promise<HTMLImageElement | null> {
        const n = 2 ** z;
        x = (x % n + n) % n;
        const key = z + '/' + y + '/' + x;
        const existing = cache.get(key);
        if (existing)
            return existing;
        const tileImage = new Image();
        tileImage.crossOrigin = 'anonymous';
        tileImage.src = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + key;
        cache.set(key, tileImage.decode().then(() => tileImage).catch(() => { cache.delete(key); return null; }));
        if (cache.size > 72)
            cache.delete(cache.keys().next().value!);
        return cache.get(key)!;
    }
    let current = '';
    async function refine() {
        const center = ((lon + 180) % 360 + 360) % 360;
        if (zoom < 1.8 || Math.abs(lat) > 84) {
            current = '';
            u.windowUV.value.z = 0;
            draw();
            return;
        }
        const z = Math.min(11, Math.max(4, Math.floor(Math.log2(zoom * Math.cos(lat * rad))) + 3)), n = 2 ** z;
        const x = Math.round(center / 360 * n) - 3, y = Math.max(0, Math.min(n - 6, Math.round((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) * .5 * n) - 3));
        const key = [x, y, z].join('/');
        if (current === key)
            return;
        current = key;
        const tasks: {
            i: number;
            j: number;
        }[] = [];
        for (let j = 0; j < 6; j++)
            for (let i = 0; i < 6; i++)
                tasks.push({ i, j });
        tasks.sort((a, b) => Math.hypot(a.i - 2.5, a.j - 2.5) - Math.hypot(b.i - 2.5, b.j - 2.5));
        let started = false;
        async function load() {
            while (!disposed && tasks.length && current === key) {
                const { i, j } = tasks.shift()!, img = await tile(z, x + i, y + j);
                if (!img || current !== key || disposed)
                    continue;
                if (!started) {
                    started = true;
                    fine.ctx.clearRect(0, 0, 1536, 1536);
                    u.windowUV.value.set(x / n, y / n, n / 6);
                }
                fine.ctx.drawImage(img, i * 256, j * 256);
                fine.value.needsUpdate = true;
                draw();
            }
        }
        await Promise.all(Array.from({ length: 5 }, load));
        if (!started && current === key)
            current = "";
    }
    function update() {
        const fit = Math.min(.78, camera.aspect * .86);
        const dist = 2 + (2 * Math.sqrt(1 + 1 / (fit * Math.tan(21 * rad)) ** 2) - 2) / zoom;
        camera.position.copy(lonLatToVector(lon, lat, dist));
        camera.lookAt(0, 0, 0);
        u.density.value = Math.min(1, Math.max(0, (zoom - 1) / 3));
        clearTimeout(timer);
        timer = window.setTimeout(refine, 220);
        draw();
    }
    const resize = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h)
            return;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        update();
    });
    resize.observe(canvas);
    function scale(f: number) { zoom = Math.min(85, Math.max(.8, zoom * f)); update(); }
    canvas.onwheel = e => { e.preventDefault(); scale(Math.exp(-Math.sign(e.deltaY) * Math.min(.32, Math.abs(e.deltaY) * .0025))); };
    const touches = new Map<number, PointerEvent>();
    const gap = () => { const [a, b] = touches.values(); return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, e); dragged = touches.size > 1; };
    canvas.onpointermove = e => {
        const prev = touches.get(e.pointerId);
        if (!prev)
            return;
        if (touches.size === 2) {
            const before = gap();
            touches.set(e.pointerId, e);
            if (before > 0)
                scale(gap() / before);
            return;
        }
        const dx = e.x - prev.x, dy = e.y - prev.y;
        if (!dragged && Math.hypot(dx, dy) < 4)
            return;
        dragged = true;
        touches.set(e.pointerId, e);
        const speed = (camera.position.length() - 2) * 22 / canvas.clientHeight;
        lon = ((lon - dx * speed / Math.max(.14, Math.cos(lat * rad)) + 540) % 360 + 360) % 360 - 180;
        lat = Math.min(89.98, Math.max(-89.98, lat + dy * speed));
        update();
    };
    canvas.onpointercancel = e => touches.delete(e.pointerId);
    canvas.onpointerup = e => {
        touches.delete(e.pointerId);
        if (dragged)
            return;
        const rect = canvas.getBoundingClientRect();
        const ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(2 * (e.x - rect.left) / rect.width - 1, 1 - 2 * (e.y - rect.top) / rect.height), camera);
        const p = ray.ray.intersectSphere(new T.Sphere(new T.Vector3(), 2), new T.Vector3());
        const coord = p && [Math.atan2(-p.z, p.x) / rad, Math.asin(p.y / 2) / rad];
        if (!coord)
            return;
        const country = featureAt(coord[0], coord[1]);
        const id = Number(country?.id);
        if (Number.isFinite(id)) {
            playCountryClick();
            select(id);
        }
    };
    return {
        zoomIn: () => scale(1.55), zoomOut: () => scale(1 / 1.55),
        reset: () => { lon = 56; lat = 21; zoom = 1; update(); },
        focusOn: (x: number, y: number) => { lon = x; lat = y; update(); },
        sync: (id: number | undefined, lines: boolean, clouds: boolean) => {
            u.selected.value = id ?? -1;
            u.cloud.value = Number(clouds);
            borders.visible = lines;
            draw();
        },
        dispose: () => {
            disposed = true;
            current = '';
            image.onload = null;
            resize.disconnect();
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            cache.clear();
            canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = canvas.onwheel = null;
            for (const object of [globe, borders]) {
                object.geometry.dispose();
                object.material.dispose();
            }
            base.value.dispose();
            fine.value.dispose();
            renderer.dispose();
        }
    };
}
type Props = {
    highlight?: number;
    onCountry: (id: number) => void;
};
export const AtlasEarth = forwardRef<GlobeControlsHandle, Props>(function AtlasEarth({ highlight, onCountry }, ref) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const atlas = useRef<ReturnType<typeof createAtlas> | null>(null);
    const callback = useRef(onCountry);
    const [lines, setLines] = useState(true), [clouds, setClouds] = useState(false);
    useEffect(() => { callback.current = onCountry; }, [onCountry]);
    useEffect(() => {
        const instance = createAtlas(canvas.current!, id => callback.current(id));
        atlas.current = instance;
        return () => { instance.dispose(); atlas.current = null; };
    }, []);
    useImperativeHandle(ref, () => ({
        zoomIn: () => atlas.current?.zoomIn(), zoomOut: () => atlas.current?.zoomOut(),
        reset: () => atlas.current?.reset(), focusOn: (x, y) => atlas.current?.focusOn(x, y)
    }), []);
    useEffect(() => { atlas.current?.sync(highlight, lines, clouds); }, [highlight, lines, clouds]);
    return <>
   <canvas ref={canvas} className="atlas-earth" aria-label="Satellite globe. Drag to rotate, scroll or pinch to zoom."/>
   <div className="atlas-layers">
     <button aria-pressed={lines} onClick={() => setLines(!lines)}>Borders</button>
     <button aria-pressed={clouds} onClick={() => setClouds(!clouds)}>Clouds</button>
   </div>
   <div className="atlas-credit">NASA Blue Marble · Natural Earth · Imagery © Esri, Maxar, Earthstar Geographics</div>
 </>;
});
