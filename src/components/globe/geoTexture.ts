
import * as THREE from 'three';
import {features, polygonsFor} from './geo';

// One immutable ID map. Red and green encode ISO number, blue covers land.
// Changing a selection only changes uniforms, never the atlas pixels.
let cached: THREE.CanvasTexture | undefined;
export function createGeoTexture(maxSize: number) {
  const width = Math.min(8192, maxSize);
  if (cached?.image.width === width) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = width / 2;
  const ctx = canvas.getContext('2d', {alpha:false})!;
  ctx.fillStyle = 'black';
  ctx.fillRect(0,0,width,width/2);
  // Unwrap each ring along the shortest longitude path. Repeat across the
  // seam only where the polygon extends beyond this map's bounds.
  const scale = width / 360;
  for (const country of features) {
    const id = Number(country.id) || 0;
    ctx.fillStyle = 'rgb('+(id%256)+','+Math.floor(id/256)+',255)';
    for (const polygon of polygonsFor(country)) {
      const shape = new Path2D();
      let left = Infinity, right = -Infinity;
      for (const ring of polygon) {
        if (ring.length < 3) continue;
        const anchor = left === Infinity ? ring[0][0] : (left+right)/2;
        let lon = ring[0][0] + 360*Math.round((anchor-ring[0][0])/360);
        const start = lon;
        shape.moveTo((lon+180)*scale,(90-ring[0][1])*scale);
        left=Math.min(left,lon); right=Math.max(right,lon);
        for (let i=1;i<ring.length;i++) {
          const [x,y] = ring[i];
          lon = x + 360*Math.round((lon-x)/360);
          left=Math.min(left,lon); right=Math.max(right,lon);
          shape.lineTo((lon+180)*scale,(90-y)*scale);
        }
        // A ring winding around a pole closes along the polar map edge.
        if (Math.abs(lon-start)>180) {
          const pole = ring[0][1]<0 ? canvas.height : 0;
          shape.lineTo((lon+180)*scale,pole);
          shape.lineTo((start+180)*scale,pole);
        }
        shape.closePath();
      }
      ctx.fill(shape,'evenodd');
      if (left < -180 || right > 180) {
        ctx.save();
        ctx.translate(left < -180 ? width : -width,0);
        ctx.fill(shape,'evenodd');
        ctx.restore();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.NoColorSpace;
  cached = texture;
  return texture;
}

export const vertexShader = [
  'varying vec2 vUv; varying vec3 vNormal; varying vec3 vEye;',
  'void main(){',
  ' vUv = uv; vNormal = normalMatrix * normal;',
  ' vec4 p = modelViewMatrix * vec4(position,1.0);',
  ' vEye = -p.xyz; gl_Position = projectionMatrix * p;',
  '}'
].join('\n');

export const fragmentShader = [
  'uniform sampler2D atlas; uniform float selected; uniform float missed;',
  'varying vec2 vUv; varying vec3 vNormal; varying vec3 vEye;',
  'void main(){',
  ' vec3 data = texture2D(atlas,vUv).rgb;',
  ' float id = floor(data.r*255.0+.5)+256.0*floor(data.g*255.0+.5);',
  ' vec3 ocean = mix(vec3(.135,.46,.82),vec3(.095,.54,.94),sin(vUv.y*3.14159));',
  ' vec2 grid = vUv * vec2(24.0,12.0);',
  ' vec2 d = abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.00001));',
  ' ocean += .055*smoothstep(.01,.1,min(vUv.y,1.0-vUv.y))*(1.0-smoothstep(.0,.85,min(d.x,d.y)));',
  ' vec3 land = vec3(.43,.81,.36);',
  ' if(abs(id-selected)<.5) land=vec3(1.0,.68,.055);',
  ' if(abs(id-missed)<.5) land=vec3(1.0,.105,.075);',
  ' vec3 n = normalize(vNormal);',
  ' float light=.88+.12*max(0.0,dot(n,normalize(vec3(-.4,.6,1.0))));',
  ' vec3 color=mix(ocean,land,data.b)*light;',
  ' float rim=pow(1.0-clamp(dot(n,normalize(vEye)),0.0,1.0),4.0);',
  ' gl_FragColor=vec4(color+vec3(.09,.27,.41)*rim,1.0);',
  ' #include <colorspace_fragment>',
  '}'
].join('\n');
