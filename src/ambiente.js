import * as THREE from 'three'
import { TERRENO } from './modelo.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { aleatorio, folhagem, ruido } from './texturas.js'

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
  sol.shadow.radius = 1.6
  cena.add(hemi, sol, sol.target)

  // --- céu: dia, noite e chuva
  const uCeu = { t: { value: 0 }, sol: { value: SOL }, uNoite: { value: 0 }, uChuva: { value: 0 }, uChao: { value: 0 } }
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: uCeu,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 d; uniform float t, uNoite, uChuva, uChao; uniform vec3 sol;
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
        if (uNoite > .001) { // estrelas e lua
        vec3 no = mix(vec3(.018, .032, .07), vec3(.003, .007, .022), pow(y, .5));
        vec3 g3 = v * 190., ce = floor(g3), fr = fract(g3) - .5;
        float sorte = h(ce.xy + ce.z * 17.3);
        no += vec3(.85, .92, 1.) * step(.994, sorte) * smoothstep(.32, .0, length(fr)) * (.5 + .5 * sin(t * (1. + sorte * 3.) + sorte * 900.)) * smoothstep(.02, .25, y) * 1.3;
        vec3 L = normalize(vec3(.40, .34, -.85));
        float m = dot(v, L);
        float disco = smoothstep(.99925, .99945, m);
        no = mix(no, vec3(.95, .93, .84) * (.72 + .4 * n(v.xy * 130.)), disco);
        no += vec3(.35, .42, .6) * (pow(max(m, 0.), 900.) * .5 + pow(max(m, 0.), 60.) * .07);
        no = mix(no, vec3(.030, .040, .066), k * .6 * (1. - disco * .5));
        c = mix(c, no, uNoite); }
        if (uChuva > .001) { // céu fechado
        float nu = fbm(v.xz / (y + .25) * 1.6 + vec2(t * .02, 0.));
        vec3 ch = mix(mix(vec3(.42, .47, .51), vec3(.20, .23, .27) + nu * .16, smoothstep(0., .35, y)), mix(vec3(.012, .017, .026), vec3(.006, .009, .015) + nu * .012, smoothstep(0., .35, y)), uNoite);
        c = mix(c, ch, uChuva * .97); }
        if (uChao > .5 && v.y < 0.) c = mix(c, mix(vec3(.10, .15, .04), vec3(.004, .006, .004), uNoite) * (1. - .4 * uChuva), smoothstep(0., -.12, v.y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  ceu.raycast = () => {}
  ceu.renderOrder = 10 // por último: só pinta onde nada cobre
  cena.add(ceu)
  const cenaCeu = new THREE.Scene()
  cenaCeu.add(new THREE.Mesh(ceu.geometry, ceu.material))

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
  chao.renderOrder = 6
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

  // --- árvores ao redor: copa feita de ramos com folhas recortadas
  const r = aleatorio(21), N = 96, VAR = 3
  const v = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), cor = new THREE.Color()
  const matFolha = new THREE.MeshLambertMaterial({ ...folhagem(), alphaTest: 0.24, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true })
  const matTronco = new THREE.MeshLambertMaterial({ color: 0x6b5037 })
  const copa = () => {
    const l = [], blocos = Array.from({ length: 7 }, (_, i) => [Math.cos(i * 2.4) * 0.17 * Math.sqrt(i), 0.62 + r() * 0.22 - i * 0.012, Math.sin(i * 2.4) * 0.17 * Math.sqrt(i), 0.15 + r() * 0.07])
    for (const [bx, by, bz, br] of blocos) for (let k = 0; k < 26; k++) {
      v.set(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize()
      const p = new THREE.PlaneGeometry(0.2, 0.2), raio = br * (0.6 + r() * 0.45)
      p.applyQuaternion(q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6))).translate(bx + v.x * raio, by + v.y * raio * 0.85, bz + v.z * raio)
      // luz arredondada: a normal aponta para fora da copa
      const nx = v.x * 0.7 + bx, ny = v.y * 0.7 + 0.25, nz = v.z * 0.7 + bz, no = p.attributes.normal, t = 0.55 + 0.45 * Math.min(1, Math.max(0, v.y * 0.6 + 0.5)), cs = []
      for (let i = 0; i < 4; i++) { e.set(nx, ny, nz).normalize(); no.setXYZ(i, e.x, e.y, e.z); cs.push(t, t, t) }
      p.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); l.push(p)
    }
    return mergeGeometries(l)
  }
  const galho = (x, z, h) => { const g = new THREE.CylinderGeometry(0.008, 0.018, h, 6).translate(0, h / 2, 0); g.rotateZ(-x * 1.6).rotateX(z * 1.6); return g.translate(0, 0.38, 0) }
  const tronco = mergeGeometries([new THREE.CylinderGeometry(0.02, 0.038, 0.62, 9).translate(0, 0.31, 0), galho(0.4, 0.2, 0.32), galho(-0.4, 0.25, 0.3), galho(0.1, -0.45, 0.3)])
  const copas = Array.from({ length: VAR }, () => new THREE.InstancedMesh(copa(), matFolha, N / VAR)), troncos = new THREE.InstancedMesh(tronco, matTronco, N)
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + r() * 0.1, d = 46 + r() * 50, h = 6.5 + r() * 5
    m.compose(v.set(Math.cos(a) * d * 1.15, 0, Math.sin(a) * d), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.3), e.set(h * (0.9 + r() * 0.35), h, h * (0.9 + r() * 0.35)))
    troncos.setMatrixAt(i, m)
    const c = copas[i % VAR], j = Math.floor(i / VAR)
    c.setMatrixAt(j, m); c.setColorAt(j, cor.setHSL(0.22 + r() * 0.07, 0.25 + r() * 0.2, 0.62 + r() * 0.2))
  }
  for (const o of [...copas, troncos]) { o.raycast = () => {}; cena.add(o) }

  return {
    sol, chao, hemi, uCeu, cenaCeu,
    atualizar(t) { ceu.material.uniforms.t.value = t },
    // o fundo da cova fica na ponta dos pontaletes
    recortar(v, prof) { uRecorte.value = v ? 1 : 0; cova.visible = v; cova.scale.y = prof; cova.position.y = -prof / 2 - 0.002 },
  }
}
