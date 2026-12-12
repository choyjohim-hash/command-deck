import {Data3DTexture,RepeatWrapping,LinearFilter,RedFormat,TextureLoader} from 'three';

// Bake coordinates are shared with bake-light.py. Static room-scale visibility
// complements screen-space AO, which only sees the current camera's depth.
export function installLightField(scene,renderer,redraw){
  const film=typeof CINEMA!=='undefined'&&CINEMA;
  const bounced=new Data3DTexture(new Uint8Array([0,0,0,255]),1,1,1);
  bounced.minFilter=bounced.magFilter=LinearFilter;
  bounced.needsUpdate=true;
  const volume=new Data3DTexture(new Uint8Array([255]),1,1,1);
  volume.format=RedFormat;
  volume.minFilter=volume.magFilter=LinearFilter;
  volume.needsUpdate=true;
  const floor=new TextureLoader().load('materials/floor-transfer.png',redraw);
  floor.flipY=false;
  floor.anisotropy=4;
  // Reuse the scanned plaster relief for fine stipple on painted metal and
  // untextured mouldings. Keep it in object coordinates on moving parts.
  const relief = new TextureLoader().load('materials/plaster-nor_gl.webp',redraw);
  relief.wrapS=relief.wrapT=RepeatWrapping;
  relief.anisotropy=4;
  const done=new WeakSet();
  function apply(mat){
    if(!mat.isMeshStandardMaterial||mat.transparent||done.has(mat))return;
    done.add(mat);
    const prev=mat.onBeforeCompile;
    const key=mat.customProgramCacheKey();
    const granular=!mat.normalMap && !mat.emissiveMap && !mat.alphaTest;
    mat.customProgramCacheKey=()=>key+'-visibility-3-'+granular;
    mat.onBeforeCompile=function(shader,renderer){
      prev.call(this,shader,renderer);
      if(granular){
        shader.uniforms.fineSurface={value:relief};
        shader.vertexShader='varying vec3 finishPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          finishPoint=position;
          #ifdef USE_INSTANCING
            finishPoint=(instanceMatrix*vec4(position,1.)).xyz;
          #endif`);
        shader.fragmentShader='varying vec3 finishPoint; uniform sampler2D fineSurface;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          vec2 fp=finishPoint.xy+vec2(.68,-.79)*finishPoint.z;
          vec2 finishNoise=texture2D(fineSurface,fp*2.35).rg-.5;
          float detail=1.-smoothstep(1.5,6.,length(vViewPosition));
          vec3 grain=mat3(viewMatrix)*vec3(finishNoise,finishNoise.x-finishNoise.y);
          normal=normalize(normal+detail*grain*mix(.12,.062,metalnessFactor));
          roughnessFactor=clamp(roughnessFactor+detail*finishNoise.x*.24,.09,1.);
        `);
      }
      if(film)shader.uniforms.bouncedLight={value:bounced};
      shader.uniforms.visibilityField={value:volume};
      shader.uniforms.floorTransfer={value:floor};
      shader.vertexShader='varying vec3 fieldPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 fieldP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          fieldP=instanceMatrix*fieldP;
        #endif
        fieldPosition=(modelMatrix*fieldP).xyz;`);
      shader.fragmentShader=`varying vec3 fieldPosition;
        uniform highp sampler3D visibilityField;
        ${film?'uniform highp sampler3D bouncedLight;':''}
        uniform sampler2D floorTransfer;
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 Nfield=inverseTransformDirection(normal,viewMatrix);
        vec3 probe=(fieldPosition+Nfield*.128+vec3(21.,2.,28.))/vec3(42.,8.,48.);
        float access=texture(visibilityField,probe).r;
        float occlusion=mix(.26,1.,access);
        if(abs(fieldPosition.y)<.057 && Nfield.y>.65){
          vec2 floorUV=(fieldPosition.xz+vec2(21.,28.))/vec2(42.,48.);
          float contact=texture2D(floorTransfer,floorUV).r;
          occlusion*=mix(.13,1.,contact);
        }
        // Keep direct highlights and self-lit surfaces legible in recesses.
        // Approximate a warm floor bounce on surfaces facing the floor.
        vec3 indirect = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular;
        float floorFacing = max(0.,-Nfield.y);
        float bounce = floorFacing*exp(-max(0.,fieldPosition.y)*.72)*access;
        outgoingLight = max(vec3(0.),outgoingLight-indirect*(1.-occlusion));
        ${film?`
        vec3 energy=texture(bouncedLight,probe).rgb;
        outgoingLight += energy * material.diffuseColor * (.31+.14*floorFacing) * access;
        `:'outgoingLight += reflectedLight.indirectDiffuse*vec3(.22,.135,.076)*bounce;'}
        outgoingLight *= mix(.62,1.,occlusion);
        #include <opaque_fragment>`);
    };
  }
  scene.traverse(o=>{if(o.isMesh) [o.material].flat().forEach(apply)});
  const gl=renderer.getContext();
  if(gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<480)return;
  if(film)fetch('materials/campus-bounce.gz').then(async response=>{
    if(!response.ok)throw Error('Missing bounce bake');
    let bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes[0]===31&&bytes[1]===139){
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    }
    if(bytes.length!==168*32*192*3)throw Error('Invalid bounce field');
    const data=new Uint8Array(168*32*192*4);
    for(let i=0,j=0;i<bytes.length;i+=3,j+=4){
      data[j]=bytes[i];data[j+1]=bytes[i+1];data[j+2]=bytes[i+2];data[j+3]=255;
    }
    bounced.dispose();bounced.image={data,width:168,height:32,depth:192};
    bounced.needsUpdate=true;redraw();
  }).catch(e=>console.warn('Bounced lighting unavailable',e));
  fetch('materials/campus-visibility.gz').then(async response=>{
    if(!response.ok)throw Error('Missing visibility field');
    let bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes[0]===31&&bytes[1]===139){
      const decoded=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes=new Uint8Array(await new Response(decoded).arrayBuffer());
    }
    if(bytes.length!==420*80*480)throw Error('Invalid light field size');
    volume.dispose();
    volume.image={data:bytes,width:420,height:80,depth:480};
    volume.needsUpdate=true;redraw();
  }).catch(e=>console.warn('Using floor contact shadows only',e));
}
