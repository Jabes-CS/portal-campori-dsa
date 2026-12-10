// Gera as 5 bandeiras planas (texturas do 3D) em public/bandeiras.
// Uso: node tools/bandeiras.mjs <pasta com duque.png e at_logo.png> <caminho do playwright-core>
import fs from 'node:fs'; import { pathToFileURL } from 'node:url'
const [, , dir, pw] = process.argv
const { chromium } = (await import(pathToFileURL(pw).href)).default
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(`${dir}/${f}`).toString('base64')
const star = (x, y, r, rot = 0) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, q = i % 2 ? r * .382 : r; p += `${(x + q * Math.cos(a)).toFixed(2)},${(y + q * Math.sin(a)).toFixed(2)} ` } return `<polygon points="${p}"/>` }

// ---------- Brasil (Lei 5.700/1971: 20 x 14 módulos)
const R = { 1: 31.5, 2: 26.25, 3: 21, 4: 15, 5: 10.5 }
const ceu = [[1,-600,-132],[1,-535,177],[2,-625,243],[4,-463,132],[2,-382,250],[3,-404,323],[1,228,-228],[1,515,258],[3,617,265],[2,545,323],[2,368,477],[3,367,551],[3,441,419],[2,500,382],[3,365,405],[2,-280,30],[3,200,-37],[1,0,330],[2,85,184],[2,0,118],[3,-74,184],[4,-37,235],[2,220,495],[3,283,430],[3,162,412],[1,-295,390],[5,0,575]]
const brasil = `<svg viewBox="-2100 -1470 4200 2940" width="2000" height="1400"><rect x="-2100" y="-1470" width="4200" height="2940" fill="#009739"/><path d="M-1743 0 0 1113 1743 0 0-1113z" fill="#FEDD00"/><circle r="735" fill="#012169"/><clipPath id="c"><circle r="735"/></clipPath><path clip-path="url(#c)" d="M-2205,1470a1785,1785 0 0 1 3570,0h-105a1680,1680 0 1 0-3360,0z" fill="#fff"/><path id="t" d="M-2123,1470a1703,1703 0 0 1 3406,0" fill="none"/><text font-family="Arial" font-weight="700" font-size="82" fill="#009739" text-anchor="middle" textLength="1180" lengthAdjust="spacing"><textPath href="#t" startOffset="58.2%">ORDEM E PROGRESSO</textPath></text><g fill="#fff">${ceu.map(([s, x, y]) => star(x, y, R[s])).join('')}</g></svg>`

// ---------- São Paulo (13 listras, cantão vermelho com mapa)
const br = [[-60.2,5.2],[-60,4],[-58.5,2],[-56,2],[-54.5,2.4],[-52.6,2.4],[-51.5,4.3],[-50,1.7],[-50.5,0],[-48.5,-.7],[-46,-1.1],[-44.3,-2.6],[-41.5,-2.9],[-39,-3.2],[-37,-4.8],[-35.2,-5.4],[-34.8,-7.5],[-36.3,-10.4],[-38.5,-13],[-39,-15.5],[-39.2,-18],[-40.9,-21.8],[-42,-23],[-44.6,-23.2],[-48,-25],[-48.6,-28],[-50.2,-30],[-52.2,-32.2],[-53.4,-33.7],[-55.5,-31],[-57.6,-30.2],[-55.5,-28],[-53.7,-26.6],[-54.5,-25.5],[-54.3,-24],[-55.5,-23.9],[-57.9,-22.1],[-57.8,-18],[-60,-16.3],[-60.2,-13.7],[-65,-12],[-65.3,-9.8],[-68,-11],[-70.6,-11],[-70.6,-9.5],[-72.5,-9.5],[-73.8,-7.2],[-72.9,-5.2],[-70,-4.3],[-69.5,-1],[-69.9,.6],[-69.8,1.7],[-67.4,2.2],[-66.8,1.2],[-65.5,.8],[-64,1.8],[-63.4,2.3],[-64.6,4.1],[-62.8,3.7]]
const mapa = br.map(([x, y]) => `${(x + 54.3) * 7.4 + 400},${-(y + 14.2) * 7.4 + 269}`).join(' ')
const sp = `<svg viewBox="0 0 2000 1400" width="2000" height="1400"><rect width="2000" height="1400" fill="#fff"/>${[0,2,4,6,8,10,12].map(i => `<rect y="${i * 1400 / 13}" width="2000" height="${1400 / 13}" fill="#0a0a0a"/>`).join('')}<rect width="800" height="${1400 / 13 * 5}" fill="#E4002B"/><circle cx="400" cy="269" r="192" fill="#fff"/><polygon points="${mapa}" fill="#0b2a8f" stroke="#0b2a8f" stroke-width="5" stroke-linejoin="round"/><g fill="#FFD200">${star(92,88,62)}${star(708,88,62)}${star(92,452,62)}${star(708,452,62)}</g></svg>`

// ---------- Desbravadores
const desb = `<svg viewBox="0 0 2000 1400" width="2000" height="1400"><rect width="2000" height="1400" fill="#fff"/><path d="M0 0h1000v700H0zM1000 700h1000v700H1000z" fill="#0B3A99"/>
<g transform="translate(1000 700)"><path d="M-520-500H520V-330L0 540-520-330z" fill="#E30613"/><path d="M-478-458H478V-342L0 458-478-342z" fill="none" stroke="#FFE500" stroke-width="20"/><path d="M-470-300H470" stroke="#FFE500" stroke-width="16"/>
<text y="-334" font-family="Arial" font-weight="700" font-size="112" fill="#FFE500" text-anchor="middle" textLength="850" lengthAdjust="spacingAndGlyphs">DESBRAVADORES</text>
<path id="e" d="M-272-236Q-130-180 0-254 130-180 272-236 282 30 0 196-282 30-272-236z" fill="#fff" stroke="#FFE500" stroke-width="22"/>
<g transform="translate(-40 -50) rotate(-21)" fill="#1D2F86"><path d="M-70-26 310 0-70 26z"/><path d="M-200-46Q-178-24-150-20H-70V20H-150Q-178 24-200 46-212 0-200-46z"/><path d="M-118-128Q-84-112-50-128-72-70-64 0-72 70-50 128-84 112-118 128-96 70-104 0-96-70-118-128z"/></g>
<text y="262" font-family="Arial" font-weight="700" font-size="58" fill="#FFE500" text-anchor="middle">CLUBE</text></g></svg>`

// ---------- Duque de Caxias (arte original do PDF, ajustada a 10:7)
const duque = `<div style="width:2000px;height:1400px;background:url(${b64('duque.png')}) center/auto 100%"></div>`

// ---------- Atalaias do Reino (logo da foto + laterais redesenhadas)
const lado = `<path d="M0 0 235 150 375 900 465 1060 440 1060 345 900 220 190 0 30z" fill="#050505"/><path d="M0 30 220 190 350 900 430 1030 0 600z" fill="#474747"/><path d="M0 95 192 245 292 800 222 742 400 960 0 600z" fill="#0d0d0d"/><path d="M0 95 192 245 292 800 222 740 270 755 178 468 0 280z" fill="#F5A81C"/><path d="M0 527 465 1057 205 800 0 598z" fill="#F5A81C"/><path d="M0 598 205 800 465 1057 440 1120H0z" fill="#0d0d0d"/><path d="M0 697 388 1056 410 1120H392L360 1060 0 742z" fill="#F5A81C"/><path d="M0 880 365 1090 400 1120H362L0 918z" fill="#F5A81C"/>`
const ata = `<svg viewBox="0 0 1600 1120" width="2000" height="1400"><defs><pattern id="h" width="1600" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(9)"><rect width="1600" height="15" fill="#fff" opacity=".035"/></pattern></defs><rect width="1600" height="1120" fill="#1b1b1b"/><rect width="1600" height="1120" fill="url(#h)"/>${lado}<g transform="translate(1600) scale(-1 1)">${lado}</g><g transform="translate(445 165) scale(.408)"><image href="${b64('at_logo.png')}" width="1740" height="1820"/><rect x="540" y="893" width="666" height="78" fill="#f5f5f5"/><text x="873" y="963" font-family="Impact" font-size="76" fill="#F5A81C" text-anchor="middle" textLength="640" lengthAdjust="spacingAndGlyphs">CLUBE DE DESBRAVADORES</text></g></svg>`

const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 2000, height: 1400 } })
for (const [n, h] of Object.entries({ brasil, 'sao-paulo': sp, desbravadores: desb, 'duque-de-caxias': duque, 'atalaias-do-reino': ata })) {
  await p.setContent(`<style>body{margin:0}svg{display:block}</style>${h}`); await p.waitForTimeout(300)
  await p.screenshot({ path: `public/bandeiras/${n}.jpg`, type: 'jpeg', quality: 88 })
}
await b.close()
