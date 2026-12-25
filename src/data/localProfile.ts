import {countries} from './countries';
import {adjacentCountryIds, countryName, features, featureCenter} from '../components/globe/geo';

const extra: Record<number,[string,string,string]> = {
  462:['mv','Malé','Asia'], 470:['mt','Valletta','Europe'], 492:['mc','Monaco','Europe'],
  52:['bb','Bridgetown','North America'], 28:['ag','Saint John’s','North America'],
  108:['bi','Gitega','Africa'], 132:['cv','Praia','Africa'], 174:['km','Moroni','Africa'],
  212:['dm','Roseau','North America'],226:['gq','Ciudad de la Paz','Africa'],
  296:['ki','South Tarawa','Oceania'],308:['gd','Saint George’s','North America'],
  438:['li','Vaduz','Europe'], 584:['mh','Majuro','Oceania'],583:['fm','Palikir','Oceania'],
  520:['nr','Yaren (government seat)','Oceania'],585:['pw','Ngerulmud','Oceania'],
  659:['kn','Basseterre','North America'],662:['lc','Castries','North America'],
  670:['vc','Kingstown','North America'],674:['sm','San Marino','Europe'],
  678:['st','São Tomé','Africa'],690:['sc','Victoria','Africa'],776:['to','Nukuʻalofa','Oceania'],
  798:['tv','Funafuti','Oceania'],882:['ws','Apia','Oceania'],887:['ye','Sana’a','Asia'],
  304:['gl','Nuuk','North America'],158:['tw','Taipei','Asia'],630:['pr','San Juan','North America'],
  10:['aq','','Antarctica'],336:['va','Vatican City','Europe']
};
export function localProfile(id:number){
  const known=countries.find(c=>c.id===id);
  const [code,capital,region]=extra[id]??[];
  const center=featureCenter(id);
  const borders=adjacentCountryIds(id).map(n=>features.find(f=>Number(f.id)===n)).filter(f=>!!f).map(f=>countryName(f!)).sort();
  const coordinate=(v:number,a:string,b:string)=>Math.abs(v).toFixed(2)+'° '+(v<0?b:a);
  return {code:known?.code??code,capital:known?.capital??capital,region:known?.region??region,
    center:center?coordinate(center[1],'N','S')+', '+coordinate(center[0],'E','W'):'',
    borders,extra:id===462?[['Currency','Maldivian rufiyaa (MVR)'],['Language','Dhivehi'],['Time zone','UTC+05:00']]:[]};
}
