// Grama feita com a técnica de pelagem do PlushTile (Originkit), adaptada para Three.js:
// fios instanciados, tufos que se juntam na ponta, raiz escura, brilho Kajiya-Kay,
// brisa e o efeito de "passar o dedo", que abre os fios em volta do cursor.
import * as THREE from 'three'
import { TERRENO, BARRACA } from './modelo.js'
import { TENDA } from './moveis.js'
import { aleatorio } from './texturas.js'
import { SOL, COVA } from './ambiente.js'
import { LUZES_GLSL } from './clima.js'

const MASCARA = 64 // metros cobertos pela máscara de altura
const f2 = v => v.toFixed(2)

export function criarGrama(cena, origem) {
  // Máscara: claro = grama alta, preto = sem grama (embaixo das barracas e nos pontaletes).
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d'), K = 1024 / MASCARA
  const mascara = new THREE.CanvasTexture(c)
  mascara.flipY = false
  const ret = (x, z, w, d) => g.fillRect((x - w / 2) * K + 512, (z - d / 2) * K + 512, w * K, d * K)
  function pintar(barracas, portal) {
    g.filter = 'none'; g.fillStyle = '#767676'; g.fillRect(0, 0, 1024, 1024)
    g.fillStyle = '#fff'; ret(0, 0, TERRENO.frente, TERRENO.lateral)
    g.filter = 'blur(9px)'; g.fillStyle = 'rgba(70,70,70,.8)'
    // trilha do portal até a tenda, corredores das portas e o chão pisado em volta das sapateiras
    ret(0, 0.5, 1.8, 13); ret(0, 1.95, 23, 0.8); ret(0, -5.2, 23, 0.8); ret(7.7, -6.2, 6.5, 1.6); ret(0, origem.z + 3, 3, 4)
    g.filter = 'blur(2px)'; g.fillStyle = '#000'
    for (const b of barracas) ret(b.x, b.z, BARRACA.largura - 0.15, BARRACA.fundo - 0.15)
    ret(TENDA.x, TENDA.z, TENDA.lado, TENDA.lado)
    g.filter = 'blur(1px)'; g.fillStyle = 'rgba(0,0,0,.75)'
    for (const q of portal.pecas) if (q.tipo === 'pontalete') {
      g.beginPath(); g.arc((q.a[0] + origem.x) * K + 512, (q.a[2] + origem.z) * K + 512, 3.4, 0, 7); g.fill()
    }
    g.filter = 'none'
    mascara.needsUpdate = true
  }

  const uni = {
    uT: { value: 0 }, uVento: { value: 0.5 }, uFoco: { value: new THREE.Vector3() },
    uDedo: { value: new THREE.Vector4(0, 0, 0.55, 0) }, uMascara: { value: mascara },
    uRecorte: { value: 0 }, uOrigem: { value: origem }, uSolDir: { value: SOL },
  }

  // Cada camada é um ladrilho periódico de fios que acompanha a câmera.
  function camada({ n, lado, larg, alt, seed, tufo, perto }) {
    const r = aleatorio(seed), geo = new THREE.InstancedBufferGeometry(), SEG = 3
    const vs = [], idx = []
    for (let i = 0; i <= SEG; i++) vs.push(-1, i / SEG, 0, 1, i / SEG, 0)
    for (let i = 0; i < SEG; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(vs.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
    geo.setIndex(idx)

    // tufos: cada fio é puxado para o centro de tufo mais próximo
    const G = Math.round(lado / tufo), cs = lado / G, cen = new Float32Array(G * G * 3).map(() => r())
    const aR = new Float32Array(n * 4), aP = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const x = r() * lado, z = r() * lado, ci = Math.floor(x / cs), cj = Math.floor(z / cs)
      let bd = 1e9, bx = 0, bz = 0, bt = 0
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const id = (((cj + dj + G) % G) * G + (ci + di + G) % G) * 3
        const px = (ci + di + cen[id]) * cs - x, pz = (cj + dj + cen[id + 1]) * cs - z, d = px * px + pz * pz
        if (d < bd) { bd = d; bx = px; bz = pz; bt = cen[id + 2] }
      }
      aR.set([x / lado, z / lado, r(), r()], i * 4)
      aP.set([bx, bz, bt], i * 3)
    }
    geo.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4))
    geo.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 3))
    geo.instanceCount = n

    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
    mat.defines = { GRAMA: '' }
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec4 aR; attribute vec3 aP;
          uniform float uT, uVento, uRecorte; uniform vec3 uFoco; uniform vec4 uDedo;
          uniform sampler2D uMascara; uniform vec3 uOrigem, uSolDir; varying vec3 vFio, vRefletor; varying float vPano;${LUZES_GLSL}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
        .replace('#include <begin_vertex>', `
          const float LADO = ${lado.toFixed(1)};
          float s = position.y;
          vec2 foco = cameraPosition.xz + uFoco.xy * min(uFoco.z, LADO * .36);
          vec2 raiz = (aR.xy + floor(foco / LADO - aR.xy + .5)) * LADO;
          float alt = texture2D(uMascara, raiz / ${MASCARA.toFixed(1)} + .5).r;
          if (max(abs(raiz.x), abs(raiz.y)) > ${f2(MASCARA / 2)}) alt = .46;
          float borda = 1. - smoothstep(LADO * .36, LADO * .5, length(raiz - foco));
          vec3 rel = vec3(raiz.x, 0., raiz.y) - uOrigem;
          float naCova = uRecorte * step(abs(rel.x), ${f2(COVA.x)}) * step(${f2(COVA.z0)}, rel.z) * step(rel.z, ${f2(COVA.z1)});
          float some = step(.06, alt) * step(.02, borda) * (1. - naCova);
          float H = ${alt.toFixed(3)} * (.55 + .9 * aR.z) * alt * mix(.35, 1., borda) * some;
          // direção em que o fio deita: campo suave, como pelo penteado
          float ang = sin(raiz.x * .55 + 1.3 * sin(raiz.y * .38)) * 2.2 + aR.w * 2.6;
          vec2 deita = vec2(cos(ang), sin(ang));
          // dedo passando na grama
          vec2 dv = raiz - uDedo.xy;
          float dd = dot(dv, dv), fb = uDedo.w * exp(-dd / (uDedo.z * uDedo.z));
          vec2 abre = dv * inversesqrt(dd + 1e-5) * fb;
          // rajadas percorrendo o campo no sentido do vento
          float raj = .5 + .5 * sin(raiz.x * .7 - uT * (1.2 + uVento * 2.4) + sin(raiz.y * .5) * 1.4);
          float trem = sin(uT * (4. + aR.w * 3.) + aR.z * 40.) * .16;
          vec2 vento = vec2(1., .22) * uVento * (.18 + .75 * raj + trem);
          vec2 incl = deita * .42 + vento + abre * 1.7;
          float q = s * s;
          vec3 fio = vec3(incl.x * q * H, s * H * (1. - .45 * fb) * (1. - .16 * min(dot(incl, incl), 2.) * s), incl.y * q * H);
          fio.xz += aP.xy * .42 * s * sqrt(s);
          vec3 base = vec3(raiz.x, 0., raiz.y) + fio;
          vec3 olho = normalize(cameraPosition - base);
          vec3 T = normalize(vec3(incl.x * 2. * s, 1. - .45 * fb, incl.y * 2. * s));
          vec3 ladoV = normalize(cross(T, olho) + vec3(1e-4, 0., 0.));
          float dist = distance(cameraPosition, base);
          float w = ${larg.toFixed(4)} * (1. - s * .88) * (.7 + .6 * aR.w) * (${perto.toFixed(2)} + dist * .04) * some;
          vec3 transformed = base + ladoV * position.x * w;
          // cor: raiz escura, ponta clara, cada tufo com seu tom
          vec3 verde = mix(vec3(.075, .150, .022), vec3(.185, .300, .052), aP.z * .6 + aR.z * .4);
          verde = mix(verde, vec3(.36, .34, .12), step(.93, aR.w) * .6);
          float dentro = step(abs(raiz.x), ${f2(TERRENO.frente / 2)}) * step(abs(raiz.y), ${f2(TERRENO.lateral / 2)});
          verde = mix(verde * vec3(1.2, 1.02, .8), verde, dentro);
          float th = dot(T, normalize(uSolDir + olho));
          float brilho = pow(max(1. - th * th, 0.), 18.) * smoothstep(.2, 1., s);
          // sombra do pano e refletores: uma conta por fio, não por pixel
          vec3 pe = vec3(raiz.x, .06, raiz.y);
          vPano = sombraDoPano(pe, uSolDir); vRefletor = refletoresNoChao(pe);
          vFio = verde * mix(.38, 1.35, smoothstep(0., 1., s)) + vec3(.16, .17, .07) * brilho;`)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFio, vRefletor; varying float vPano;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vFio;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);')
    }
    mat.customProgramCacheKey = () => 'grama' + seed
    const mesh = new THREE.Mesh(geo, mat)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.renderOrder = 5 // depois dos objetos: não gasta com grama escondida
    mesh.raycast = () => {}
    mesh.userData.n = n
    cena.add(mesh)
    return mesh
  }

  const camadas = [
    camada({ n: 150000, lado: 14, larg: 0.0045, alt: 0.115, seed: 31, tufo: 0.13, perto: 1 }),
    camada({ n: 150000, lado: 44, larg: 0.0125, alt: 0.12, seed: 57, tufo: 0.3, perto: 0.3 }),
  ]
  const frente = new THREE.Vector3()
  return {
    pintar,
    qualidade(q) { for (const m of camadas) m.geometry.instanceCount = Math.floor(m.userData.n * q) },
    recortar(v) { uni.uRecorte.value = v ? 1 : 0 },
    atualizar(t, vento, camera, dedo) {
      uni.uT.value = t
      uni.uVento.value = vento
      camera.getWorldDirection(frente)
      const plano = Math.hypot(frente.x, frente.z) || 1
      const d = frente.y < -0.05 ? camera.position.y / -frente.y * plano : 99
      uni.uFoco.value.set(frente.x / plano, frente.z / plano, d)
      const u = uni.uDedo.value
      u.w += ((dedo ? 1 : 0) - u.w) * 0.12
      if (dedo) { u.x += (dedo.x - u.x) * 0.3; u.y += (dedo.z - u.y) * 0.3 }
    },
  }
}
