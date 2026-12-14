(function(p){const m=window.THREE;let K=null;const P=new WeakMap;p.weatherOpts=e=>P.get(e)||null;function x(e,t,y){const g=p.mulberry(y),i=new Float32Array(t*t);for(let r=0;r<i.length;r++)i[r]=g();const a=new Float32Array(e*e);for(let r=0;r<e;r++)for(let n=0;n<e;n++){const s=n/e*t,b=r/e*t,d=Math.floor(s),v=Math.floor(b),k=s-d,u=b-v,l=k*k*(3-2*k),o=u*u*(3-2*u),f=i[v%t*t+d%t],w=i[v%t*t+(d+1)%t],h=i[(v+1)%t*t+d%t],c=i[(v+1)%t*t+(d+1)%t];a[r*e+n]=(f+(w-f)*l)*(1-o)+(h+(c-h)*l)*o}return a}p.detailTexture=function(){if(K)return K;const e=512,t=document.createElement("canvas");t.width=t.height=e;const y=t.getContext("2d"),g=y.createImageData(e,e),i=x(e,5,101),a=x(e,11,102),r=x(e,23,103),n=x(e,6,201),s=x(e,19,202),b=x(e,61,203),d=x(e,9,301),v=x(e,21,302),k=x(e,43,303),u=(o,f,w)=>{const h=Math.min(1,Math.max(0,(w-o)/(f-o)));return h*h*(3-2*h)};for(let o=0;o<e*e;o++){const f=i[o]*.72+a[o]*.22+r[o]*.06,w=a[(o+e*97+211)%(e*e)]*.6+i[(o+e*300+50)%(e*e)]*.4;let h=.5*u(.455,.47,f)+.5*u(.555,.57,w*.6+f*.4);const c=n[o]*.55+s[o]*.3+b[o]*.15,_=Math.max(0,d[o]*.5+v[o]*.35+k[o]*.15);g.data[o*4]=h*255,g.data[o*4+1]=c*255,g.data[o*4+2]=_*255,g.data[o*4+3]=255}y.putImageData(g,0,0);const l=new m.CanvasTexture(t);return l.wrapS=l.wrapT=m.RepeatWrapping,l.colorSpace=m.NoColorSpace,l.generateMipmaps=!0,l.minFilter=m.LinearMipmapLinearFilter,l.anisotropy=4,l.needsUpdate=!0,K=l,l};const D=`
    uniform sampler2D uKcTex; uniform float uKcDirt; uniform float uKcWear; uniform float uKcGrime; uniform vec3 uKcDust;
    varying vec3 vKcP; varying vec3 vKcN; varying float vKcPart;
    vec3 kcTri(vec3 p, vec3 n, float s) {
      vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4);
      return texture2D(uKcTex, p.zy * s).rgb * w.x + texture2D(uKcTex, p.xz * s).rgb * w.y + texture2D(uKcTex, p.xy * s).rgb * w.z;
    }
    vec3 kcPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir) {
      vec3 vSigmaX = dFdx(surf_pos.xyz); vec3 vSigmaY = dFdy(surf_pos.xyz); vec3 vN = surf_norm;
      vec3 R1 = cross(vSigmaY, vN); vec3 R2 = cross(vN, vSigmaX);
      float fDet = dot(vSigmaX, R1) * faceDir; vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
      return normalize(abs(fDet) * surf_norm - vGrad);
    }
    float kcRough; float kcMetal; float kcHeight;
  `;p.weatherPatch=function(e,t){if(!e||P.has(e))return e;P.set(e,t);const y=e.onBeforeCompile,g=e.customProgramCacheKey?e.customProgramCacheKey.bind(e):null,i=t.mode==="camo",a=t.mode==="bld";return e.onBeforeCompile=function(r,n){y&&y.call(this,r,n),r.uniforms.uKcTex={value:p.detailTexture()},r.uniforms.uKcDirt={value:t.dirt!=null?t.dirt:.8},r.uniforms.uKcWear={value:t.wear!=null?t.wear:.5},r.uniforms.uKcGrime={value:t.grime!=null?t.grime:.5},r.uniforms.uKcDust={value:new m.Color(.52,.43,.32)},r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 kcP; attribute vec3 kcN; attribute float kcPart; varying vec3 vKcP; varying vec3 vKcN; varying float vKcPart;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vKcP = kcP; vKcN = kcN; vKcPart = kcPart;`);let s=`
        {
          vec3 kp = vKcP; vec3 kn = dot(vKcN, vKcN) > 0.01 ? normalize(vKcN) : vec3(0.0, 1.0, 0.0);
          float hgt = kp.y;                                   // metres above the model's ground plane
          vec3 tG = kcTri(kp, kn, 1.0 / 3.6);                 // grime scale
          vec3 tF = kcTri(kp, kn, 1.0 / 2.6);                 // chips/scratches
          float grime = tG.g; float chips = tF.b;
          kcRough = roughness; kcMetal = metalness;
          vec3 col = diffuseColor.rgb;
      `;i?s+=`
          float part = vKcPart;
          vec3 tC = kcTri(kp + vec3(13.0, 0.0, 7.0), kn, 1.0 / 9.0); float cm = tC.r;
          if (part < 0.5) {               // painted hull: 3-tone faction camo derived from the faction base colour
            vec3 dark = col * vec3(0.50, 0.55, 0.52); vec3 light = col * vec3(1.18, 1.12, 0.92);
            col = mix(dark, col, smoothstep(0.15, 0.35, cm)); col = mix(col, light, smoothstep(0.65, 0.85, cm));
            col *= 0.96 + 0.08 * tF.g;
            kcRough = 0.58 + 0.18 * (grime - 0.5); kcMetal = 0.32;
            float chip = smoothstep(0.80 - 0.08 * uKcWear, 0.83 - 0.08 * uKcWear, chips) * smoothstep(0.45, 0.8, grime);
            col = mix(col, col * 0.45 + vec3(0.05), chip * 0.8); kcMetal = mix(kcMetal, 0.85, chip); kcRough = mix(kcRough, 0.32, chip);
          } else if (part < 1.5) {        // tracks: dark worn steel
            col = vec3(0.085, 0.082, 0.078) * (0.8 + 0.5 * tF.b); kcMetal = 0.75; kcRough = 0.48 + 0.2 * grime;
          } else if (part < 2.5) {        // road wheels: rubber rims + steel hubs
            col = vec3(0.07, 0.07, 0.068) + col * 0.25; kcMetal = 0.35; kcRough = 0.7;
          } else {                        // team marking
            kcRough = 0.45; kcMetal = 0.2;
          }
      `:t.mode==="rock"?s+=`
          // weathered desert stone: warm tint, strata bands, dark cracks, lichen-free sandy grime
          col *= vec3(1.10, 1.0, 0.86) * (0.7 + 0.5 * grime);
          col *= 0.88 + 0.12 * sin(kp.y * 4.0 + grime * 5.0);
          float crack = smoothstep(0.74, 0.8, chips);
          col *= 1.0 - crack * 0.55; kcRough = 0.92; kcMetal = 0.0;
      `:s+=`
          col *= mix(1.0, 0.72 + 0.4 * grime, uKcGrime);                        // grime variation over the texture
          kcRough = clamp(kcRough + (grime - 0.5) * 0.25, 0.3, 1.0);
      `,a&&(s+=`
          // rain streaks on walls
          float side = 1.0 - smoothstep(0.35, 0.6, abs(kn.y));
          float streak = texture2D(uKcTex, vec2((kp.x + kp.z) * 0.9, kp.y * 0.06)).g;
          col *= 1.0 - side * smoothstep(0.45, 0.85, streak) * 0.35 * uKcGrime;
      `),s+=`
          // dirt and mud creeping up from the ground, roof dust
          float band = 1.0 - smoothstep(0.0, ${i?"1.25":a?"1.6":t.mode==="rock"?"0.8":"1.1"}, hgt + (grime - 0.5) * 0.9);
          float dirt = clamp(band * (0.55 + 0.7 * grime), 0.0, 1.0) * uKcDirt;
          float top = smoothstep(0.65, 0.95, kn.y) * smoothstep(0.45, 0.8, grime) * 0.55 * uKcDirt;
          dirt = max(dirt, top);
          col = mix(col, uKcDust * (0.75 + 0.35 * tF.g), dirt);
          kcRough = mix(kcRough, 0.96, dirt); kcMetal = mix(kcMetal, 0.0, dirt);
          diffuseColor.rgb = col;
          kcHeight = tF.b * 0.5 + tG.g * 0.25 + chips * 0.25;
        }
      `,r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
`+D).replace("#include <color_fragment>",`#include <color_fragment>
`+s).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = kcRough;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
metalnessFactor = kcMetal;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          { vec2 dH = vec2(dFdx(kcHeight), dFdy(kcHeight)) * ${i?"0.12":t.mode==="rock"?"0.55":"0.2"}; normal = kcPerturb(-vViewPosition, normal, dH, faceDirection); }`)},e.customProgramCacheKey=function(){return(g?g():"")+"|kcw-"+t.mode},e.needsUpdate=!0,e},p.weatherModel=function(e,t){const y={mode:t.wx,dirt:t.dirt,wear:t.wear,grime:t.grime};e.updateMatrixWorld(!0);const g=new m.Matrix4().copy(e.matrixWorld).invert(),i=new m.Matrix3,a=new m.Vector3;e.traverse(r=>{if(!r.isMesh)return;let n=r.geometry;if(n.attributes.kcP){const c=n;n=n.clone(),r.geometry=n,p._mergedInfo.has(c.uuid)&&p._mergedInfo.set(n.uuid,p._mergedInfo.get(c.uuid))}const s=new m.Matrix4().multiplyMatrices(g,r.matrixWorld);i.getNormalMatrix(s);const b=n.attributes.position,d=n.attributes.normal,v=b.count,k=new Float32Array(v*3),u=new Float32Array(v*3),l=new Float32Array(v),o=r.isSkinnedMesh&&r.skeleton,f=new m.Vector3;o&&r.skeleton.bones.forEach(c=>c.updateMatrixWorld(!0));for(let c=0;c<v;c++)a.fromBufferAttribute(b,c),o&&(d&&f.copy(a).addScaledVector(new m.Vector3().fromBufferAttribute(d,c),.05/Math.max(1e-6,r.matrixWorld.getMaxScaleOnAxis())),r.applyBoneTransform(c,a)),a.applyMatrix4(s),k[c*3]=a.x,k[c*3+1]=a.y,k[c*3+2]=a.z,o&&d?(r.applyBoneTransform(c,f),f.applyMatrix4(s).sub(a).normalize(),u[c*3]=f.x,u[c*3+1]=f.y,u[c*3+2]=f.z):d?(a.fromBufferAttribute(d,c).applyMatrix3(i).normalize(),u[c*3]=a.x,u[c*3+1]=a.y,u[c*3+2]=a.z):u[c*3+1]=1;const w=p._mergedInfo.get(n.uuid);if(t.wx==="camo"&&w){const c=/track/i.test(r.name),_=/turret/i.test(r.name);for(const M of w.segs){const F=c?1:M.name==="Wheels"?2:_&&/light/i.test(M.name)?3:0;for(let R=M.start;R<M.start+M.count;R++)l[R]=F}}n.setAttribute("kcP",new m.BufferAttribute(k,3)),n.setAttribute("kcN",new m.BufferAttribute(u,3)),n.setAttribute("kcPart",new m.BufferAttribute(l,1));const h=Array.isArray(r.material)?r.material:[r.material];for(const c of h)p.weatherPatch(c,y)})}})(window.KC);
