import * as THREE from 'three'
import { TERRENO } from './modelo.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { aleatorio, ruido } from './texturas.js'

export const SOL = new THREE.Vector3(-0.55, 0.74, 0.62).normalize()
// Recorte do solo em volta do portal (relativo à origem do portal).
export const COVA = { x: 4.1, z0: -1.55, z1: 6.2 }

const f2 = v => v.toFixed(2)

export function criarAmbiente(cena, origem) {
  cena.fog = new THREE.Fog(0xc9dcea, 55, 230)
  const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x7d8a4c, 1.75)
  const sol = new THREE.DirectionalLight(0xfff0d4, 3.3)
  sol.position.copy(SOL).multiplyScalar(45)
  sol.castShadow = true
  Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 17, bottom: -17, near: 5, far: 90 })
  sol.shadow.mapSize.set(4096, 4096)
  sol.shadow.bias = -0.0003
  sol.shadow.normalBias = 0.018
  cena.add(hemi, sol, sol.target)

  // --- céu com nuvens leves
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { t: { value: 0 }, sol: { value: SOL } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 d; uniform float t; uniform vec3 sol;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
        return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*n(p); p = p*2.03 + 7.; a *= .5; } return s; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(vec3(.60, .74, .85), vec3(.10, .30, .66), pow(y, .55));
        float s = max(dot(v, sol), 0.);
        c += vec3(1., .85, .6) * (pow(s, 600.) * 2. + pow(s, 12.) * .12);
        vec2 q = v.xz / (y + .16) * 1.3 + vec2(t * .006, 0.);
        float k = smoothstep(.50, .78, fbm(q)) * smoothstep(.02, .22, y);
        c = mix(c, vec3(.96, .97, .98) - .16 * fbm(q * 2.1 + 3.), k * .85);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  ceu.raycast = () => {}
  cena.add(ceu)

  // --- chão
  const uRecorte = { value: 0 }, uOrigem = { value: origem }
  const tChao = ruido('#587a2b', ['rgba(106,139,52,.35)', 'rgba(46,78,24,.4)', 'rgba(124,128,62,.22)', 'rgba(68,100,32,.4)'], 5200, [3, 22])
  tChao.repeat.set(90, 90)
  const matChao = new THREE.MeshLambertMaterial({ map: tChao })
  matChao.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRecorte, uOrigem })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo; uniform float uRecorte; uniform vec3 uOrigem;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 rel = vMundo - uOrigem;
        if (uRecorte > .5 && abs(rel.x) < ${f2(COVA.x)} && rel.z > ${f2(COVA.z0)} && rel.z < ${f2(COVA.z1)}) discard;
        vec4 grande = texture2D(map, vMapUv * .07);
        diffuseColor.rgb *= .72 + grande.g * 1.5;
        float dentro = step(abs(vMundo.x), ${f2(TERRENO.frente / 2)}) * step(abs(vMundo.z), ${f2(TERRENO.lateral / 2)});
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.16, 1.02, .86), diffuseColor.rgb, dentro);`)
  }
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), matChao)
  chao.rotation.x = -Math.PI / 2
  chao.receiveShadow = true
  cena.add(chao)

  // --- cova: caixa de terra vista por dentro
  const terra = ruido('#7a4327', ['rgba(150,84,48,.35)', 'rgba(84,42,24,.4)', 'rgba(176,112,70,.25)'], 2600, [2, 18], 11, 512)
  terra.repeat.set(3, 1)
  const cova = new THREE.Mesh(
    new THREE.BoxGeometry(COVA.x * 2, 1, COVA.z1 - COVA.z0),
    new THREE.MeshLambertMaterial({ map: terra, side: THREE.BackSide }),
  )
  cova.position.set(origem.x, 0, origem.z + (COVA.z0 + COVA.z1) / 2)
  cova.receiveShadow = true
  cova.visible = false
  // a tampa da caixa não pode esconder o que está dentro
  const tampa = cova.geometry.groups[2]
  const idx = Array.from(cova.geometry.index.array)
  idx.splice(tampa.start, tampa.count)
  cova.geometry.setIndex(idx)
  cova.geometry.clearGroups()
  cena.add(cova)

  // --- árvores ao redor
  const r = aleatorio(21), N = 90, C = 9
  const base = new THREE.IcosahedronGeometry(1, 4)
  base.deleteAttribute('uv'); base.deleteAttribute('normal')
  const folhas = mergeVertices(base), pos = folhas.attributes.position
  const v = new THREE.Vector3(), e = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const k = 1 + 0.15 * Math.sin(v.x * 6 + v.y * 5) * Math.cos(v.z * 7 - v.y * 4) + 0.1 * Math.sin(v.x * 15 + v.z * 13) * Math.sin(v.y * 14 - v.z * 6)
    pos.setXYZ(i, v.x * k, v.y * k * 0.85, v.z * k)
  }
  folhas.computeVertexNormals()
  const copas = new THREE.InstancedMesh(folhas, new THREE.MeshLambertMaterial(), N * C)
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.28, 1, 7), new THREE.MeshLambertMaterial({ color: 0x6b5037 }), N)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), cor = new THREE.Color()
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + r() * 0.1, d = 46 + r() * 50
    const x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d, h = 5 + r() * 5, tom = r()
    troncos.setMatrixAt(i, m.compose(v.set(x, h * 0.3, z), q.identity(), e.set(1, h * 0.65, 1)))
    for (let k = 0; k < C; k++) {
      const s = h * (0.13 + r() * 0.12), an = k * 2.4, afasta = h * 0.1 * Math.sqrt(k)
      q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0))
      v.set(x + Math.cos(an) * afasta, h * (0.58 + r() * 0.3), z + Math.sin(an) * afasta)
      copas.setMatrixAt(i * C + k, m.compose(v, q, e.set(s, s, s)))
      copas.setColorAt(i * C + k, cor.setHSL(0.235 + tom * 0.06, 0.38 + r() * 0.12, 0.2 + r() * 0.09))
    }
  }
  copas.raycast = troncos.raycast = () => {}
  cena.add(copas, troncos)

  return {
    sol, chao,
    atualizar(t) { ceu.material.uniforms.t.value = t },
    // o fundo da cova fica na ponta dos pontaletes
    recortar(v, prof) { uRecorte.value = v ? 1 : 0; cova.visible = v; cova.scale.y = prof; cova.position.y = -prof / 2 - 0.002 },
  }
}
