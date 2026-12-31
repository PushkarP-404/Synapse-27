// Sky, sea, fog and lights. All texture-free shaders: cheap on phones and nothing extra to download.
import * as THREE from 'three';
import type { SceneLayout } from '@/types/scene';
import { COLORS } from './config';

export function createEnvironment(scene: THREE.Scene, layout: SceneLayout) {
  const sunDir = new THREE.Vector3(...layout.sun_direction_threejs).normalize();

  // ---- sky: one gradient sphere that follows the camera ----
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uSun: { value: sunDir },
      cH: { value: new THREE.Color(COLORS.skyHorizon) }, cM: { value: new THREE.Color(COLORS.skyMid) },
      cU: { value: new THREE.Color(COLORS.skyUpper) }, cT: { value: new THREE.Color(COLORS.skyTop) },
      cG: { value: new THREE.Color(COLORS.sunGlow) },
    },
    vertexShader: /* glsl */`
      varying vec3 vD;
      void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun,cH,cM,cU,cT,cG; varying vec3 vD;
      void main(){
        float h = max(vD.y,0.);
        vec3 c = mix(cH, cM, smoothstep(0.0,0.12,h));
        c = mix(c, cU, smoothstep(0.12,0.45,h));
        c = mix(c, cT, smoothstep(0.45,1.0,h));
        float s = max(dot(normalize(vD), uSun), 0.);
        c += cG*pow(s,12.)*0.55 + vec3(1.,.85,.6)*pow(s,900.)*6.;   // glow + sun disc
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 12), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  // ---- fog: hides the horizon seam and lets islands rise out of the haze ----
  scene.fog = new THREE.Fog(COLORS.fog, 220, 1100);

  // ---- lights: low warm sun + sky/sea hemisphere + warm fill from behind the camera ----
  const sun = new THREE.DirectionalLight(new THREE.Color(...layout.sun_color_linear), 2.9);
  sun.position.copy(sunDir).multiplyScalar(100);
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xffd9b8, 0x6f8f8a, 1.6));
  const fill = new THREE.DirectionalLight(0xffc9a0, 0.9);
  fill.position.set(-sunDir.x, 0.6, -sunDir.z).multiplyScalar(100);
  scene.add(fill);

  // ---- sea: sum-of-sines normals, fresnel to sky colour, sun glint. Plane follows the camera. ----
  const seaMat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uSun: { value: sunDir }, uCam: { value: new THREE.Vector3() },
      uDeep: { value: new THREE.Color(COLORS.seaDeep) }, uMid: { value: new THREE.Color(COLORS.seaMid) },
      uSky: { value: new THREE.Color(COLORS.skyMid) }, uSunCol: { value: new THREE.Color(COLORS.sunSpec) },
    }]),
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      varying vec3 vW;
      void main(){
        vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz;
        vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <fog_pars_fragment>
      uniform float uTime; uniform vec3 uSun,uCam,uDeep,uMid,uSky,uSunCol; varying vec3 vW;
      vec2 g(vec2 p,float k,vec2 d,float s){ float ph=dot(p,d)*k+uTime*s; return d*cos(ph)*k; }
      void main(){
        vec2 p=vW.xz; vec2 s=vec2(0.);
        s+=g(p,.09,normalize(vec2(1.,.3)),1.1)*.35;  s+=g(p,.21,normalize(vec2(-.4,1.)),1.7)*.18;
        s+=g(p,.53,normalize(vec2(.7,-.6)),2.6)*.07; s+=g(p,1.3,normalize(vec2(-.9,-.2)),3.9)*.025;
        vec3 n=normalize(vec3(-s.x,1.,-s.y));
        vec3 v=normalize(uCam-vW);
        float fr=pow(1.-max(dot(n,v),0.),4.);
        vec3 col=mix(mix(uDeep,uMid,.55),uSky,fr*.75);
        vec3 h=normalize(uSun+v);
        col+=uSunCol*pow(max(dot(n,h),0.),260.)*6.;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), seaMat);
  scene.add(sea);

  /** call every frame after the camera has moved */
  function update(camera: THREE.Camera, time: number) {
    seaMat.uniforms.uTime.value = time;
    seaMat.uniforms.uCam.value.copy(camera.position);
    sea.position.set(camera.position.x, 0, camera.position.z);
    sky.position.copy(camera.position);
  }

  return { sunDir, update };
}
