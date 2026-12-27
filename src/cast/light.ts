// Light on characters (shorts upgrade): scene colour, a coloured rim on the side facing a strong light, and one local
// light (fire, lightning, a glowing hit) that really brightens the part of the character next to it.
import * as THREE from "three";

export type V3 = [number, number, number];
export type CardLight = {
  /** scene light colour on the character, 1 = as painted */
  amb: V3;
  /** rim: colour, and screen direction the light comes from (x right, y up) */
  rim: V3; rimDir: [number, number]; rimW: number;
  /** local light: world position, colour, reach in metres */
  key?: { at: V3; col: V3; r: number };
  /** 0..1: the character turns white for a frame or two when hit */
  flash?: number;
};

const DECL = /* glsl */ `#include <common>
uniform vec3 uAmb; uniform vec3 uRimCol; uniform vec2 uRimDir; uniform vec3 uKeyCol; uniform vec3 uKeyAt; uniform float uFlash;`;
const BODY = /* glsl */ `#include <alphatest_fragment>
{
  vec3 base = diffuseColor.rgb;
  float notInk = smoothstep( 0.012, 0.05, dot( base, vec3( 0.2126, 0.7152, 0.0722 ) ) );
  float gap = 1.0 - 0.5 * ( texture2D( map, vMapUv + uRimDir ).a + texture2D( map, vMapUv + uRimDir * 0.7 ).a );
  vec3 c = base * uAmb;
  vec2 d = ( vMapUv - uKeyAt.xy ) / max( uKeyAt.z, 1e-4 );
  c += base * uKeyCol * exp( -2.0 * dot( d, d ) );
  c += uRimCol * gap * notInk * ( 0.25 + base );
  diffuseColor.rgb = mix( c, vec3( 1.5 ), uFlash );
}`;

export class LitCard {
  mat: THREE.MeshBasicMaterial;
  private u = { uAmb: { value: new THREE.Vector3(1, 1, 1) }, uRimCol: { value: new THREE.Vector3() }, uRimDir: { value: new THREE.Vector2() },
    uKeyCol: { value: new THREE.Vector3() }, uKeyAt: { value: new THREE.Vector3(0, 0, 1) }, uFlash: { value: 0 } };
  constructor(map: THREE.Texture) {
    this.mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", DECL).replace("#include <alphatest_fragment>", BODY);
    };
    this.mat.customProgramCacheKey = () => "castLit1";
  }
  /** units = the card's side in drawing units, size = its side in metres, flip = mirrored, mesh = already posed */
  set(L: CardLight, mesh: THREE.Object3D, units: number, flip: boolean) {
    const u = this.u, l = Math.hypot(...L.rimDir) || 1, w = L.rimW / units;
    u.uAmb.value.set(...L.amb); u.uRimCol.value.set(...L.rim); u.uFlash.value = L.flash ?? 0;
    u.uRimDir.value.set((L.rimDir[0] / l) * w * (flip ? -1 : 1), (L.rimDir[1] / l) * w);
    if (L.key) {
      mesh.updateMatrixWorld();
      const p = mesh.worldToLocal(new THREE.Vector3(...L.key.at)), s = Math.abs(mesh.scale.y) || 1;
      u.uKeyCol.value.set(...L.key.col); u.uKeyAt.value.set(p.x + 0.5, p.y + 0.5, L.key.r / s);
    } else u.uKeyCol.value.set(0, 0, 0);
  }
}
