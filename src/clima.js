// Dia, noite e chuva: céu, luz, reflexos, refletores e gotas.
// Um pequeno vetor compartilhado com todos os materiais guarda o estado do tempo.
import * as THREE from 'three'
import { REFLETORES, SOMBRITE, TENDA } from './moveis.js'

// [sombrite ligado, molhado, força dos refletores, força da lâmpada da tenda]
export const TEMPO = new Float32Array(4)
const f = v => v.toFixed(3)

// Ajusta os trechos de shader do Three.js antes de qualquer material compilar.
function trocar(nome, de, para) {
  if (!THREE.ShaderChunk[nome].includes(de)) console.error(`Trecho de shader mudou: ${nome}`)
  THREE.ShaderChunk[nome] = THREE.ShaderChunk[nome].replace(de, para)
}
for (const m of ['standard', 'physical', 'lambert']) THREE.ShaderLib[m].uniforms.uTempo = { value: TEMPO }
const S = SOMBRITE, ZC = (S.z0 + S.z1) / 2, SZ = (S.z1 - S.z0) / 2
const v3 = a => `vec3(${a.map(f).join(', ')})`
const MIRAS = REFLETORES.map(r => new THREE.Vector3(...r.mira).sub(new THREE.Vector3(...r.pos)).normalize().toArray())
// Contas em coordenadas do mundo. A grama usa as mesmas, mas por fio em vez de por pixel.
// O sombrite tira metade do sol: a sombra entra na conta da luz, por isso sai lisa, sem pontilhado.
export const LUZES_GLSL = `
  uniform float uTempo[4];
  float sombraDoPano(vec3 p, vec3 d) {
    if (uTempo[0] < .01 || d.y < .05) return 1.;
    float y = ${f(S.altura - 1)}; vec2 uv = vec2(0.);
    for (int i = 0; i < 2; i++) {
      vec3 q = p + d * ((y - p.y) / d.y);
      uv = vec2(q.x / ${f(S.x)}, (q.z - ${f(ZC)}) / ${f(SZ)});
      vec2 c = min(uv * uv, vec2(1.));
      y = ${f(S.altura - 0.08)} - ${f(S.flechaX)} * (1. - c.x) - ${f(S.flechaZ)} * (1. - c.y);
    }
    vec2 b = clamp((1. - abs(uv)) * vec2(${f(S.x)}, ${f(SZ)}) / .06, 0., 1.);
    return 1. - .52 * uTempo[0] * b.x * b.y * step(p.y, y);
  }
  // direção (xyz) e força (w) de um refletor no ponto p
  vec4 umRefletor(vec3 p, vec3 pos, vec3 mira) {
    vec3 l = pos - p; float d2 = dot(l, l); l *= inversesqrt(d2);
    return vec4(l, uTempo[2] * smoothstep(.18, .62, dot(-l, mira)) * 430. / (d2 + 70.));
  }
  const vec3 COR_REFLETOR = vec3(1., .90, .74);
  // soma dos quatro em uma superfície virada para cima
  vec3 refletoresNoChao(vec3 p) {
    if (uTempo[2] < .001) return vec3(0.);
    vec4 r; float s = 0.;
    ${REFLETORES.map((r, i) => `r = umRefletor(p, ${v3(r.pos)}, ${v3(MIRAS[i])}); s += max(r.y, 0.) * r.w;`).join('\n    ')}
    return COR_REFLETOR * s;
  }`
// Lambert (grama, chão, árvores) não precisa do reflexo do céu: é caro e não aparece.
for (const k of ['vertexShader', 'fragmentShader']) THREE.ShaderLib.lambert[k] = '#undef USE_ENVMAP\n' + THREE.ShaderLib.lambert[k]
THREE.ShaderChunk.lights_pars_begin += LUZES_GLSL
trocar('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
    #ifdef GRAMA
      directLight.color *= vPano;
    #else
      directLight.color *= sombraDoPano( transpose(mat3(viewMatrix)) * geometryPosition + cameraPosition, transpose(mat3(viewMatrix)) * directLight.direction );
    #endif`)
// Refletores e lâmpada da tenda entram na conta de cada material, sem luzes do Three.js:
// acender não obriga a recompilar nada e não há engasgo na troca de dia para noite.
trocar('lights_fragment_begin', '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', `#if defined( RE_Direct )
  #ifdef GRAMA
    reflectedLight.directDiffuse += vRefletor * BRDF_Lambert( diffuseColor.rgb );
  #else
  if (uTempo[2] + uTempo[3] > .001) {
    mat3 Rv = mat3(viewMatrix);
    vec3 pw = transpose(Rv) * geometryPosition + cameraPosition;
    vec3 rel = abs(pw - ${v3([TENDA.x, 1.3, TENDA.z])});
    float naTenda = step(max(rel.x, rel.z), 1.47) * step(rel.y, 1.4);
    vec4 ref;
    directLight.visible = true;
    ${REFLETORES.map((r, i) => `ref = umRefletor(pw, ${v3(r.pos)}, ${v3(MIRAS[i])});
    if (ref.w > .01) { directLight.direction = Rv * ref.xyz; directLight.color = COR_REFLETOR * ref.w * (1. - .85 * naTenda);
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }`).join('\n    ')}
    if (naTenda > .5) {
      vec3 Lw = ${v3([TENDA.x, 2.05, TENDA.z + 0.3])} - pw; float d2 = dot(Lw, Lw);
      directLight.direction = Rv * Lw * inversesqrt(d2);
      directLight.color = vec3(1., .80, .52) * uTempo[3] * 5.5 / (d2 + .8);
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
  }
  #endif
#endif

#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )`)
// molhado: mais escuro e mais brilhante
THREE.ShaderChunk.roughnessmap_fragment += '\ndiffuseColor.rgb *= 1. - .25 * uTempo[1]; roughnessFactor = mix(roughnessFactor, max(.16, roughnessFactor * .45), uTempo[1]);\n'
THREE.ShaderChunk.lights_lambert_fragment = 'diffuseColor.rgb *= 1. - .25 * uTempo[1];\n' + THREE.ShaderChunk.lights_lambert_fragment

const c = h => new THREE.Color(h)
const TEMPOS = {
  dia: { ceu: c(0xd6e8ff), terra: c(0x7d8a4c), hemi: 1.35, luz: c(0xfff0d4), sol: 3.3, nevoa: c(0xc9dcea), perto: 55, longe: 230, exp: 0.92, env: 0.42, noite: 0, chuva: 0 },
  diaChuva: { ceu: c(0xc6d0d8), terra: c(0x667052), hemi: 1.75, luz: c(0xdfe7ec), sol: 0.7, nevoa: c(0xadb5be), perto: 14, longe: 130, exp: 0.95, env: 0.8, noite: 0, chuva: 1 },
  noite: { ceu: c(0x6f8fd0), terra: c(0x18221a), hemi: 0.75, luz: c(0x9fbaff), sol: 1.0, nevoa: c(0x24324b), perto: 40, longe: 220, exp: 1.1, env: 1.2, noite: 1, chuva: 0 },
  noiteChuva: { ceu: c(0x6a7c9c), terra: c(0x151c17), hemi: 0.7, luz: c(0x9fb0d0), sol: 0.55, nevoa: c(0x1c232c), perto: 14, longe: 120, exp: 1.1, env: 1.4, noite: 1, chuva: 1 },
}

function criarChuva(cena) {
  const N = 7000, r = new Float32Array(N * 4).map(() => Math.random())
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4))
  g.instanceCount = N
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { t: { value: 0 }, forca: { value: 0 }, cor: { value: c(0xffffff) } },
    vertexShader: `attribute vec4 aR; uniform float t, forca; varying vec2 vQ; varying float vA;
      void main() {
        vec3 B = vec3(26., 11., 26.);
        vec3 v = normalize(vec3(.07, -1., .02));
        vec3 p = aR.xyz * B; p.y -= t * (8.5 + aR.w * 2.5); p.x += v.x * t * 9.;
        vec3 foco = cameraPosition; foco.y = max(cameraPosition.y, 5.);
        p = p + floor((foco - p) / B + .5) * B;
        float len = .28 + aR.w * .22;
        vec3 P = p - v * len * position.y;
        float d = distance(cameraPosition, P);
        vec3 lado = normalize(cross(v, cameraPosition - P));
        P += lado * position.x * (.0011 + d * .00055);
        // não chove dentro da tenda nem embaixo do chão
        float dentro = step(abs(p.x - ${f(TENDA.x)}), 1.55) * step(abs(p.z - ${f(TENDA.z)}), 1.55) * step(p.y, 2.7);
        vA = forca * (1. - dentro) * step(0., p.y) * smoothstep(.4, 1.4, d) * (1. - smoothstep(9., 13., d)) * step(aR.w * .999, forca);
        vQ = vec2(position.x, position.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
      }`,
    fragmentShader: `uniform vec3 cor; varying vec2 vQ; varying float vA;
      void main() { float a = vA * (1. - vQ.x * vQ.x) * smoothstep(0., .25, vQ.y) * (1. - vQ.y * .8) * .72; if (a < .004) discard; gl_FragColor = vec4(cor, a); }`,
  }))
  m.frustumCulled = false; m.raycast = () => {}; m.visible = false; m.renderOrder = 5
  cena.add(m)
  return m
}

export function criarClima({ gl, cena, ambiente, moveis, sombras }) {
  const pmrem = new THREE.PMREMGenerator(gl), reflexos = {}, chuva = criarChuva(cena), U = ambiente.uCeu
  const atual = { ...TEMPOS.dia }
  for (const k of ['ceu', 'terra', 'luz', 'nevoa']) atual[k] = TEMPOS.dia[k].clone()
  let de = null, para = null, k = 1, nome = 'dia', falta = false

  // reflexo do céu nos materiais, guardado por tempo
  function reflexo(n) {
    if (!reflexos[n]) {
      const guarda = [U.uNoite.value, U.uChuva.value]
      U.uNoite.value = TEMPOS[n].noite; U.uChuva.value = TEMPOS[n].chuva; U.uChao.value = 1
      reflexos[n] = pmrem.fromScene(ambiente.cenaCeu, 0.02, 0.1, 1000).texture
      ;[U.uNoite.value, U.uChuva.value] = guarda; U.uChao.value = 0
    }
    cena.environment = reflexos[n]
  }
  function por() {
    const { hemi, sol } = ambiente, a = atual
    hemi.color.copy(a.ceu); hemi.groundColor.copy(a.terra); hemi.intensity = a.hemi
    sol.color.copy(a.luz); sol.intensity = a.sol
    cena.fog.color.copy(a.nevoa); cena.fog.near = a.perto; cena.fog.far = a.longe
    gl.toneMappingExposure = a.exp; cena.environmentIntensity = a.env
    U.uNoite.value = a.noite; U.uChuva.value = a.chuva
    TEMPO[1] = a.chuva; TEMPO[2] = TEMPO[0] * a.noite; TEMPO[3] = a.noite
    chuva.visible = a.chuva > 0.02; chuva.material.uniforms.forca.value = a.chuva * (1 - a.noite * 0.35)
    chuva.material.uniforms.cor.value.setRGB(0.86 - a.noite * 0.3, 0.91 - a.noite * 0.28, 0.96 - a.noite * 0.2)
    moveis.luzes(a.noite)
  }
  reflexo('dia'); por()
  return {
    mudar(noite, molhado, direto) {
      nome = noite ? (molhado ? 'noiteChuva' : 'noite') : molhado ? 'diaChuva' : 'dia'
      de = { ...atual }
      for (const q of ['ceu', 'terra', 'luz', 'nevoa']) de[q] = atual[q].clone()
      para = TEMPOS[nome]; k = direto ? 0.999 : 0; falta = true
      sombras()
    },
    refletores() { TEMPO[2] = TEMPO[0] * atual.noite },
    atualizar(dt, t) {
      chuva.material.uniforms.t.value = t % 600
      if (!para) return
      k = Math.min(1, k + dt / 1.2)
      const s = k * k * (3 - 2 * k)
      for (const q in para) para[q].isColor ? atual[q].lerpColors(de[q], para[q], s) : atual[q] = de[q] + (para[q] - de[q]) * s
      if (falta && k > 0.5) { reflexo(nome); falta = false }
      por()
      if (k === 1) para = null
    },
  }
}
