import {useEffect,useRef} from 'react';
import {geoPath,geoOrthographic,geoMercator,geoGraticule} from 'd3-geo';
import {features} from './geo';
let worldPreview: HTMLCanvasElement | undefined;
export function AtlasArt({countryId}:{countryId?:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
 const canvas=ref.current,ctx=canvas?.getContext('2d');if(!canvas||!ctx)return;
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 if(countryId!==undefined){const f=features.find(x=>Number(x.id)===countryId);if(!f)return;const path=geoPath(geoMercator().fitExtent([[70,35],[w-70,h-35]],f as any),ctx);ctx.beginPath();path(f as any);ctx.fillStyle='#67e6bd';ctx.fill();ctx.strokeStyle='#c7ffe9';ctx.lineWidth=2;ctx.stroke();}
 else {if(worldPreview){ctx.drawImage(worldPreview,0,0);return;}const path=geoPath(geoOrthographic().rotate([-60,-12,0]).translate([w/2,h/2]).scale(h*.43).clipAngle(90),ctx);const g=ctx.createRadialGradient(w*.44,h*.35,h*.03,w*.5,h*.5,h*.48);g.addColorStop(0,'#5ebdfa');g.addColorStop(1,'#286aaa');ctx.shadowBlur=45;ctx.shadowColor='#428edb';ctx.beginPath();path({type:'Sphere'} as any);ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;ctx.beginPath();path(geoGraticule().step([15,15])());ctx.strokeStyle='#6294af33';ctx.stroke();for(const f of features){ctx.beginPath();path(f as any);ctx.fillStyle='#a9e891';ctx.fill();ctx.strokeStyle='#244c58';ctx.lineWidth=.8;ctx.stroke();}ctx.beginPath();path({type:'Sphere'} as any);ctx.strokeStyle='#92e3ee';ctx.lineWidth=2;ctx.stroke();worldPreview=document.createElement("canvas");worldPreview.width=w;worldPreview.height=h;worldPreview.getContext("2d")?.drawImage(canvas,0,0);}
 },[countryId]);
 return <canvas ref={ref} width={1000} height={countryId===undefined?900:470} className="atlas-art" role="img" aria-label={countryId===undefined?'Illustrated world globe':'Country silhouette'}/>;
}
