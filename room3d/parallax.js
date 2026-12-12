import {Vector3,ShaderChunk} from 'three';

// Capture position and room envelope, metres. Fade the correction across openings.
export const rooms={
 outside:[[-4.65,1.61,-22],[-11,-.1,-28],[3,6,-18]],
 reception:[[-5.7,1.56,-12.4],[-9,0,-18.5],[-.1,4.3,-9.2]],
 lab:[[3.7,1.58,-12.8],[-.1,0,-18.5],[7.5,4.3,-9.2]],
 deck:[[3.86,1.72,-2.1],[-8,0,-9.2],[8,4.7,9.2]],
 plant:[[13.8,1.8,-3.8],[8,-.1,-13],[20,10,3.5]],
 lounge:[[0,1.55,13.3],[-6,0,9.1],[6,4.5,18.3]],
 trophy:[[10.2,1.55,5.7],[7.9,0,1],[16.7,4.4,10.4]],
 pool:[[-10,1.5,5.7],[-21,-2,0],[-7.9,7,11]]
};
export function localSpecular(scene,study,sides){
 const uniforms={captureAt:{value:new Vector3()},boundsMin:{value:new Vector3()},boundsMax:{value:new Vector3()}};
 if(sides)Object.assign(uniforms,{westMap:{value:sides[0]},eastMap:{value:sides[1]}});
 let block=ShaderChunk.envmap_physical_pars_fragment.replace(
 'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`
 reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
 vec3 pos = cameraPosition - vViewPosition * mat3(viewMatrix);
 vec3 insideRoom = min(boundsMax-pos,pos-boundsMin);
 float weight = smoothstep(-.12,.12,min(insideRoom.x,min(insideRoom.y,insideRoom.z))) *
                (1.0-smoothstep(.28,.68,roughness));
 vec3 target = mix(boundsMin,boundsMax,step(vec3(0.),reflectVec));
 vec3 t = abs(target-pos)/max(abs(reflectVec),vec3(.0001));
 vec3 hit = pos + reflectVec*min(t.x,min(t.y,t.z));
 reflectVec = normalize(mix(reflectVec,normalize(hit-captureAt),weight));
 `);
 if(sides){
  block='uniform sampler2D westMap,eastMap;\n'+block.replace('return envMapColor.rgb * envMapIntensity;',`
    vec3 other = normalize(hit-captureAt-vec3(sign(pos.x)*3.,0.,0.));
    vec3 side = pos.x<0. ? textureCubeUV(westMap,other,roughness).rgb
                        : textureCubeUV(eastMap,other,roughness).rgb;
    return mix(envMapColor.rgb,side,weight*smoothstep(.18,3.05,abs(pos.x)))*envMapIntensity;
  `);
 }
 const seen=new WeakSet();
 scene.traverse(obj=>{
  if(!obj.isMesh)return;
  for(const m of [].concat(obj.material)){
   if(!m?.isMeshStandardMaterial||m.envMap||seen.has(m)||m.roughness>.68&&!m.clearcoat)continue;
   seen.add(m);
   const old=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+(sides?'-suite3':'-box-v1');
   m.onBeforeCompile=function(s,r){
    old.call(this,s,r);
    Object.assign(s.uniforms,uniforms);
    s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',
      'uniform vec3 boundsMin,boundsMax,captureAt;\n'+block);
   };
   m.needsUpdate=true;
  }
 });
 return id=>{
  const [at,low,high]=study?[[0,1.65,0],[-6,0,-4],[6,3.6,4]]:rooms[id];
  uniforms.captureAt.value.set(...at);
  uniforms.boundsMin.value.set(...low);
  uniforms.boundsMax.value.set(...high);
 };
}
