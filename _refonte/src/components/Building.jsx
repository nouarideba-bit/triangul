import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, RoundedBox } from '@react-three/drei'
import { EffectComposer, N8AO, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { getSun } from '../lib/sun'
import { LOTS, FLOORS, LOTS_PER_FLOOR } from '../lib/lots'

// Maquette « photoréaliste » en temps réel, dessinée d'après l'image de synthèse du Clos des Tanneurs :
// travertin clair, dalles en porte-à-faux, garde-corps vitrés, claustras en bois, intérieurs éclairés,
// noyau en pierre à droite, attique en retrait sous pergola, colonnes, parvis, haies et arbres.
// Tout est généré en code (textures comprises) : aucun fichier 3D à télécharger.
// En production : remplacer par le modèle de l'architecte (GLB) en gardant un volume par lot (A101…).

const W = 4.2 // largeur d'une travée (un lot)
const D = 10 // profondeur du corps de bâtiment
const H = 3.1 // hauteur d'étage
const SLAB = 0.34 // épaisseur de dalle
const CANT = 2.1 // porte-à-faux des balcons
const SET = 2.4 // retrait de l'attique
const TOTAL_W = W * LOTS_PER_FLOOR
const TOTAL_H = H * FLOORS
const ZF = D / 2 // plan de façade

// Façade principale orientée sud-ouest (comme l'image) : elle prend la lumière dorée du soir de face
const ROT = -0.55
const rotY = ([x, y, z]) => [x * Math.cos(ROT) + z * Math.sin(ROT), y, -x * Math.sin(ROT) + z * Math.cos(ROT)]

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

/* ---------- Textures procédurales ---------- */

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function makeTextures() {
  const r = rng(7)
  const travertine = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e4d9c6'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) {
      const y = r() * h
      g.fillStyle = `rgba(${150 + r() * 50},${128 + r() * 40},${98 + r() * 30},${0.04 + r() * 0.09})`
      g.fillRect(0, y, w, 1 + r() * 5)
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(110,92,70,${r() * 0.22})`
      g.fillRect(r() * w, r() * h, 1 + r() * 4, 1)
    }
    g.fillStyle = 'rgba(150,130,105,.45)' // joints de calepinage
    for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 1.5)
    for (let y = 0; y < h; y += 128) for (let x = (y / 128) % 2 ? 0 : 128; x < w; x += 256) g.fillRect(x, y, 1.5, 128)
  })
  const wood = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#a5743f'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${90 + r() * 60},${55 + r() * 35},${25 + r() * 20},${0.08 + r() * 0.18})`
      g.fillRect(r() * w, 0, 1 + r() * 3, h)
    }
    for (let i = 0; i < 12; i++) {
      g.fillStyle = 'rgba(70,40,18,.18)'
      g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 5, 8 + r() * 20, 0, 0, Math.PI * 2); g.fill()
    }
  })
  // Intérieurs chaleureux : mur, sol, mobilier en silhouette, lampe
  const interiors = [0, 1, 2].map((v) =>
    canvasTex(512, 320, (g, w, h) => {
      const wall = g.createLinearGradient(0, 0, 0, h)
      wall.addColorStop(0, v === 1 ? '#f1dcbc' : '#f4e2c6'); wall.addColorStop(0.72, '#d9b78e'); wall.addColorStop(0.72, '#8a6542'); wall.addColorStop(1, '#6b4c31')
      g.fillStyle = wall; g.fillRect(0, 0, w, h)
      const lx = w * (0.25 + v * 0.22)
      const lamp = g.createRadialGradient(lx, h * 0.32, 4, lx, h * 0.32, w * 0.42)
      lamp.addColorStop(0, 'rgba(255,226,170,.95)'); lamp.addColorStop(1, 'rgba(255,226,170,0)')
      g.fillStyle = lamp; g.fillRect(0, 0, w, h)
      g.fillStyle = 'rgba(60,45,32,.55)' // œuvre / étagère
      g.fillRect(w * (0.55 - v * 0.15), h * 0.2, w * 0.18, h * 0.22)
      g.fillStyle = v === 2 ? 'rgba(120,110,95,.9)' : 'rgba(205,190,168,.95)' // canapé / lit
      g.fillRect(w * 0.18, h * 0.58, w * 0.42, h * 0.14)
      g.fillRect(w * 0.18, h * 0.5, w * 0.42, h * 0.1)
      g.fillStyle = 'rgba(70,95,60,.85)' // plante
      g.beginPath(); g.ellipse(w * 0.82, h * 0.5, w * 0.05, h * 0.16, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(40,30,22,.6)' // suspension
      g.fillRect(lx - 1, 0, 2, h * 0.26)
    }),
  )
  // Feuillage : grappes de petites feuilles sur fond transparent (cartes « alpha »)
  const leaves = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    for (let i = 0; i < 170; i++) {
      const x = w / 2 + (r() - 0.5) * w * 0.86 * Math.sqrt(r())
      const y = h / 2 + (r() - 0.5) * h * 0.86 * Math.sqrt(r())
      const l = 95 + r() * 80
      g.fillStyle = `rgb(${Math.round(l + 8)},${Math.round(l + 20 + r() * 26)},${Math.round(l * 0.5)})`
      g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2)
      g.beginPath(); g.ellipse(0, 0, 3 + r() * 4, 7 + r() * 7, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(255,255,220,.18)'; g.beginPath(); g.ellipse(-1, -2, 1.5, 4, 0, 0, Math.PI * 2); g.fill()
      g.restore()
    }
  })
  // Pelouse : brins et taches de couleur
  const grass = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6f7a45'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const cx = r() * w, cy = r() * h
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 40 + r() * 90)
      gr.addColorStop(0, `rgba(${r() > 0.5 ? '140,140,80' : '70,85,40'},.25)`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 9000; i++) {
      const l = 60 + r() * 90
      g.fillStyle = `rgba(${l},${l + 25},${l * 0.4},${0.25 + r() * 0.4})`
      g.fillRect(r() * w, r() * h, 1, 2 + r() * 3)
    }
  })
  // Dallage : grandes dalles de pierre claire à joints fins
  const paving = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ddd3c2'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 64)
      for (let x = -64; x < w; x += 128) {
        const l = 205 + r() * 30
        g.fillStyle = `rgb(${l},${l - 8},${l - 22})`
        g.fillRect(x + ((y / 64) % 2) * 64, y, 128, 64)
      }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(90,75,60,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1) }
    g.fillStyle = 'rgba(110,95,78,.55)'
    for (let y = 0; y < h; y += 64) {
      g.fillRect(0, y, w, 2)
      for (let x = ((y / 64) % 2) * 64; x < w + 128; x += 128) g.fillRect(x, y, 2, 64)
    }
  })
  // Lisière d'arbres lointains (silhouettes sur l'horizon)
  const treeline = canvasTex(2048, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    for (let layer = 0; layer < 2; layer++)
      for (let x = -20; x < w + 20; x += 6 + r() * 14) {
        const top = h * (layer ? 0.35 : 0.15) + r() * h * 0.35
        const l = layer ? 92 : 112
        g.fillStyle = `rgb(${l},${l + 12},${Math.round(l * 0.7)})`
        g.beginPath(); g.ellipse(x, top + (h - top) / 2, 10 + r() * 22, (h - top) / 2 + 4, 0, 0, Math.PI * 2); g.fill()
      }
    g.fillRect(0, h * 0.8, w, h * 0.2)
  })
  treeline.wrapT = THREE.ClampToEdgeWrapping
  return { travertine, wood, interiors, leaves, grass, paving, treeline }
}

function rep(tex, x, y) {
  const t = tex.clone()
  t.repeat.set(x, y)
  t.needsUpdate = true
  return t
}

/* ---------- Matériaux ---------- */

function useMaterials(tx) {
  return useMemo(() => {
    const stone = (x, y, color = '#ffffff') => {
      const map = rep(tx.travertine, x, y)
      return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, color, roughness: 0.82 })
    }
    const leafMap = tx.leaves
    // Léger « émissif » = lumière qui traverse les feuilles : évite des couronnes noires à contre-jour
    const leaf = new THREE.MeshStandardMaterial({ map: leafMap, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, color: '#ffffff', emissive: '#ffffff', emissiveMap: leafMap, emissiveIntensity: 0.22 })
    const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafMap, alphaTest: 0.45 })
    return {
      stoneWall: stone(3, 6),
      stoneCore: stone(1.5, 7),
      slab: stone(8, 1, '#f6f1e8'),
      column: stone(0.4, 1.6),
      wood: new THREE.MeshStandardMaterial({ map: rep(tx.wood, 1, 1), roughness: 0.55 }),
      bronze: new THREE.MeshStandardMaterial({ color: '#5a4632', metalness: 0.75, roughness: 0.38 }),
      railing: new THREE.MeshPhysicalMaterial({ color: '#dfeeee', transparent: true, opacity: 0.18, roughness: 0.03, metalness: 0, envMapIntensity: 1.6 }),
      darkGlass: new THREE.MeshPhysicalMaterial({ color: '#27303a', roughness: 0.05, metalness: 0.3, envMapIntensity: 1.4 }),
      grass: new THREE.MeshStandardMaterial({ map: rep(tx.grass, 36, 36), bumpMap: rep(tx.grass, 36, 36), bumpScale: 1.2, roughness: 1 }),
      paving: new THREE.MeshStandardMaterial({ map: rep(tx.paving, 6, 2), bumpMap: rep(tx.paving, 6, 2), bumpScale: 0.8, roughness: 0.9 }),
      road: new THREE.MeshStandardMaterial({ color: '#57534d', roughness: 0.95 }),
      hedge: new THREE.MeshStandardMaterial({ color: '#2f3b20', roughness: 1 }),
      planter: new THREE.MeshStandardMaterial({ color: '#8b8172', roughness: 0.9 }),
      leaf,
      leafDepth,
      treeline: new THREE.MeshBasicMaterial({ map: rep(tx.treeline, 3, 1), transparent: true, alphaTest: 0.3, side: THREE.BackSide, fog: true, color: '#c9c3ad' }),
    }
  }, [tx])
}

/* ---------- Ciel en dégradé ---------- */

function SkyDome({ sun }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color() },
          horizon: { value: new THREE.Color() },
          ground: { value: new THREE.Color('#b9ab92') },
          sunCol: { value: new THREE.Color() },
          sunDir: { value: new THREE.Vector3(0, 1, 0) },
          day: { value: 1 },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        // Dégradé + halo autour du soleil + nuages doux (bruit fractal)
        fragmentShader: `
uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunCol; uniform vec3 sunDir; uniform float day; varying vec3 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }
void main(){
  float h = vP.y;
  vec3 c = h > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.55, h), 0.8)) : mix(horizon, ground, smoothstep(0.0, 0.08, -h));
  float sd = max(dot(normalize(vP), normalize(sunDir)), 0.0);
  c += sunCol * (pow(sd, 6.0) * 0.35 + pow(sd, 64.0) * 0.6) * day;
  if (h > 0.0) {
    vec2 uv = vP.xz / (h + 0.12) * 1.4;
    float cl = smoothstep(0.44, 0.8, fbm(uv + vec2(3.1, 1.7)));
    vec3 cloudCol = mix(horizon * 1.08, sunCol, 0.35 + 0.4 * pow(sd, 3.0));
    c = mix(c, cloudCol, cl * 0.82 * smoothstep(0.02, 0.18, h) * (0.3 + 0.7 * day));
  }
  gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`,
      }),
    [],
  )
  useEffect(() => {
    mat.uniforms.top.value.set(sun.skyTop)
    mat.uniforms.horizon.value.set(sun.sky)
    mat.uniforms.sunCol.value.set(sun.sunColor)
    // le dôme est hors du groupe tourné : on donne la direction du soleil dans le repère monde
    mat.uniforms.sunDir.value.set(...sun.position).normalize()
    mat.uniforms.day.value = 1 - sun.night
  }, [mat, sun])
  return (
    <mesh material={mat} raycast={() => null} renderOrder={-1}>
      <sphereGeometry args={[160, 32, 16]} />
    </mesh>
  )
}

/* ---------- Bâtiment ---------- */

const bayX = (slot) => (slot - (LOTS_PER_FLOOR - 1) / 2) * W

function Structure({ m }) {
  return (
    <group>
      {/* Dalles en porte-à-faux (niveaux 1 à 5) + socle */}
      {Array.from({ length: FLOORS }, (_, f) => (
        <mesh key={f} material={m.slab} position={[f === 0 ? 0 : -0.1, f * H, (CANT - 0.2) / 2]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[TOTAL_W + (f === 0 ? 1.2 : 0.6), f === 0 ? 0.5 : SLAB, D + CANT + (f === 0 ? 0.6 : 0)]} />
        </mesh>
      ))}
      {/* Toit de l'attique */}
      <mesh material={m.slab} position={[0, FLOORS * H, -SET / 2 + 0.2]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[TOTAL_W + 0.2, 0.3, D - SET + 0.9]} />
      </mesh>
      {/* Pilastres en travertin entre les travées (rez à 4e) */}
      {Array.from({ length: LOTS_PER_FLOOR + 1 }, (_, k) => (
        <mesh key={k} material={m.stoneWall} position={[-TOTAL_W / 2 + k * W, (H * (FLOORS - 1)) / 2, ZF - 0.1]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[0.55, H * (FLOORS - 1), 0.7]} />
        </mesh>
      ))}
      {/* Mur arrière et pignon gauche */}
      <mesh material={m.stoneWall} position={[0, TOTAL_H / 2, -D / 2 + 0.15]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[TOTAL_W, TOTAL_H, 0.3]} />
      </mesh>
      <mesh material={m.stoneWall} position={[-TOTAL_W / 2 - 0.15, (H * (FLOORS - 1)) / 2, 0]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[0.3, H * (FLOORS - 1), D]} />
      </mesh>
      {/* Noyau en pierre à droite, avec fentes vitrées */}
      <mesh material={m.stoneCore} position={[TOTAL_W / 2 + 1.9, (TOTAL_H + 1.1) / 2, -0.2]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[3.8, TOTAL_H + 1.1, D + 0.8]} />
      </mesh>
      {[0.9, 2.9].map((dx) => (
        <mesh key={dx} material={m.darkGlass} position={[TOTAL_W / 2 + dx, TOTAL_H / 2 + 0.4, ZF + 0.21]} raycast={() => null}>
          <boxGeometry args={[0.42, TOTAL_H - 1.6, 0.04]} />
        </mesh>
      ))}
      {[-2.6, 0.4, 3.2].map((dz) => (
        <mesh key={dz} material={m.darkGlass} position={[TOTAL_W / 2 + 3.81, TOTAL_H / 2 + 0.4, dz]} raycast={() => null}>
          <boxGeometry args={[0.04, TOTAL_H - 1.6, 0.42]} />
        </mesh>
      ))}
      {/* Colonnes du rez-de-chaussée sous les balcons */}
      {Array.from({ length: LOTS_PER_FLOOR + 1 }, (_, k) => (
        <mesh key={k} material={m.column} position={[-TOTAL_W / 2 + k * W, H / 2 + 0.2, ZF + CANT - 0.45]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[0.5, H - 0.1, 0.5]} />
        </mesh>
      ))}
      {/* Pignon de l'attique */}
      <mesh material={m.stoneWall} position={[-TOTAL_W / 2 + 0.15, (FLOORS - 0.5) * H, -SET / 2]} castShadow raycast={() => null}>
        <boxGeometry args={[0.3, H, D - SET]} />
      </mesh>
    </group>
  )
}

function Railings({ m }) {
  const panes = []
  for (let f = 1; f < FLOORS; f++) {
    const y = f * H + SLAB / 2 + 0.55
    panes.push(
      <mesh key={`f${f}`} material={m.railing} position={[-0.1, y, ZF + CANT - 0.12]} raycast={() => null}>
        <boxGeometry args={[TOTAL_W + 0.4, 1.05, 0.03]} />
      </mesh>,
      <mesh key={`s${f}`} material={m.railing} position={[-TOTAL_W / 2 - 0.36, y, ZF + CANT / 2 - 0.1]} raycast={() => null}>
        <boxGeometry args={[0.03, 1.05, CANT]} />
      </mesh>,
    )
  }
  return <group>{panes}</group>
}

// Claustras en bois (lames verticales) sur une partie de chaque travée, rez à 4e
function Screens({ m }) {
  const ref = useRef()
  const per = 8
  const count = (FLOORS - 1) * LOTS_PER_FLOOR * per
  useEffect(() => {
    const mtx = new THREE.Matrix4()
    let i = 0
    for (let f = 0; f < FLOORS - 1; f++)
      for (let s = 0; s < LOTS_PER_FLOOR; s++)
        for (let k = 0; k < per; k++) {
          const left = bayX(s) - W / 2 + 0.45
          const x = left + k * 0.17 + (s % 2 ? W - 1.8 : 0)
          mtx.makeTranslation(x, f * H + SLAB / 2 + (H - SLAB) / 2, ZF + 0.32)
          ref.current.setMatrixAt(i++, mtx)
        }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count])
  return (
    <instancedMesh ref={ref} args={[null, m.wood, count]} castShadow raycast={() => null}>
      <boxGeometry args={[0.07, H - SLAB - 0.04, 0.16]} />
    </instancedMesh>
  )
}

// Montants des baies vitrées
function Mullions({ m }) {
  const ref = useRef()
  const xs = [-0.55, 0.55, 1.6]
  const count = FLOORS * LOTS_PER_FLOOR * xs.length
  useEffect(() => {
    const mtx = new THREE.Matrix4()
    let i = 0
    for (let f = 0; f < FLOORS; f++)
      for (let s = 0; s < LOTS_PER_FLOOR; s++)
        for (const dx of xs) {
          const z = f === FLOORS - 1 ? ZF - SET + 0.03 : ZF + 0.03
          mtx.makeTranslation(bayX(s) + dx, f * H + SLAB / 2 + (H - SLAB) / 2, z)
          ref.current.setMatrixAt(i++, mtx)
        }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count])
  return (
    <instancedMesh ref={ref} args={[null, m.bronze, count]} raycast={() => null}>
      <boxGeometry args={[0.06, H - SLAB, 0.08]} />
    </instancedMesh>
  )
}

/* ---------- Feuillage : cartes de feuilles en instances ---------- */

// Remplit une forme (ellipsoïde ou boîte) de petites cartes de feuilles orientées au hasard,
// teintées une à une : donne un volume feuillu crédible pour un coût très faible.
function Foliage({ m, count, seed, shape = 'ellipsoid', size = [2, 2, 2], position = [0, 0, 0], card = 0.9, palette = ['#7d8a48', '#66763c', '#8f9a52', '#55642f'], castShadow = true }) {
  const ref = useRef()
  useEffect(() => {
    const r = rng(seed)
    const mtx = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3()
    const c = new THREE.Color()
    const [sx, sy, sz] = size
    for (let i = 0; i < count; i++) {
      if (shape === 'box') {
        // surtout près des faces pour une haie bien pleine
        const u = r() - 0.5, v = r() - 0.5, w = r() - 0.5
        const push = 0.35 + r() * 0.15
        p.set(u * sx, (v + 0.5) * sy * 0.98, Math.sign(w || 1) * push * sz)
        if (r() < 0.35) p.set(u * sx, sy * (0.9 + r() * 0.15), w * sz)
        if (r() < 0.15) p.set(Math.sign(u || 1) * sx * 0.5, (v + 0.5) * sy, w * sz)
      } else {
        // points répartis dans l'ellipsoïde, plus denses vers l'extérieur
        let x, y, z, d
        do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; d = x * x + y * y + z * z } while (d > 1 || d < 0.25)
        p.set(x * sx, y * sy, z * sz)
      }
      e.set(r() * Math.PI, r() * Math.PI * 2, r() * Math.PI)
      q.setFromEuler(e)
      const k = card * (0.7 + r() * 0.6)
      s.set(k, k, k)
      mtx.compose(p, q, s)
      ref.current.setMatrixAt(i, mtx)
      // feuilles du haut et côté soleil plus claires, intérieur plus sombre
      const shade = 0.75 + 0.35 * ((p.y / (sy || 1)) * 0.5 + 0.5) * (0.8 + r() * 0.4)
      c.set(palette[Math.floor(r() * palette.length)]).multiplyScalar(shade)
      ref.current.setColorAt(i, c)
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed, shape, card, size.join(','), palette.join(',')])
  return (
    <instancedMesh ref={ref} args={[null, m.leaf, count]} position={position} castShadow={castShadow} receiveShadow customDepthMaterial={m.leafDepth} raycast={() => null}>
      <planeGeometry args={[1, 1]} />
    </instancedMesh>
  )
}

// Jardinières : massif végétal dense et irrégulier
function Bushes({ f, m, x, len }) {
  return (
    <Foliage
      m={m}
      count={Math.round(len * 55)}
      seed={31 + f * 5 + Math.round(x * 3)}
      shape="box"
      size={[len, 0.7, 0.55]}
      position={[x, f * H + SLAB / 2 + 0.45, ZF + CANT - 0.45]}
      card={0.55}
      palette={['#6f7f3f', '#5a6b33', '#879449', '#4d5c2c', '#9aa35a']}
    />
  )
}

// Pergola en bois au-dessus de la terrasse de l'attique, jardinières plantées
function Attic({ m }) {
  const ref = useRef()
  const n = 46
  const yTop = FLOORS * H + 0.35
  const zStart = ZF - SET
  const zEnd = ZF + CANT - 0.3
  useEffect(() => {
    const mtx = new THREE.Matrix4()
    for (let i = 0; i < n; i++) {
      mtx.makeTranslation(-TOTAL_W / 2 + 0.3 + i * ((TOTAL_W - 0.6) / (n - 1)), yTop, (zStart + zEnd) / 2)
      ref.current.setMatrixAt(i, mtx)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <group>
      <instancedMesh ref={ref} args={[null, m.wood, n]} castShadow raycast={() => null}>
        <boxGeometry args={[0.09, 0.22, zEnd - zStart]} />
      </instancedMesh>
      <mesh material={m.wood} position={[0, yTop - 0.18, zEnd]} castShadow raycast={() => null}>
        <boxGeometry args={[TOTAL_W, 0.24, 0.2]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} material={m.bronze} position={[sx * (TOTAL_W / 2 - 0.35), (FLOORS - 0.5) * H + 0.3, zEnd]} castShadow raycast={() => null}>
          <boxGeometry args={[0.12, H - 0.1, 0.12]} />
        </mesh>
      ))}
      {/* Jardinières plantées sur tous les balcons (1er étage à attique), une par travée, comme sur la photo */}
      {Array.from({ length: FLOORS - 1 }, (_, i) => i + 1).map((f) =>
        Array.from({ length: LOTS_PER_FLOOR }, (_, s) => {
          const len = W - 1.6
          const x = bayX(s) + ((s + f) % 2 ? 0.5 : -0.5)
          return (
            <group key={`${f}-${s}`}>
              <mesh material={m.planter} position={[x, f * H + SLAB / 2 + 0.25, ZF + CANT - 0.45]} castShadow raycast={() => null}>
                <boxGeometry args={[len + 0.1, 0.5, 0.45]} />
              </mesh>
              <Bushes f={f} m={m} x={x} len={len - 0.1} />
            </group>
          )
        }),
      )}
    </group>
  )
}

/* ---------- Lots (volumes interactifs) ---------- */

const STATE = {
  idle: { tint: '#c9d6da', op: 0.22, em: 0 },
  hover: { tint: '#C49A68', op: 0.55, em: 0.55 },
  selected: { tint: '#A27B4E', op: 0.7, em: 0.85 },
  sold: { tint: '#5a5650', op: 0.78, em: 0 },
  dim: { tint: '#3d3b37', op: 0.86, em: 0 },
}

function Lot({ lot, glow, interactive, state, onOver, onOut, onPick, tx }) {
  const glass = useRef()
  const inside = useRef()
  const attic = lot.floor === FLOORS - 1
  const x = bayX(lot.slot)
  const h = H - SLAB
  const y = lot.floor * H + SLAB / 2 + h / 2
  const zFront = attic ? ZF - SET : ZF
  const depth = attic ? D - SET : D
  const interiorTex = tx.interiors[(lot.floor + lot.slot) % 3]
  const tint = useMemo(() => new THREE.Color(), [])
  const lit = (lot.floor * 7 + lot.slot * 3) % 5 !== 0

  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.0001, dt)
    const s = STATE[state]
    if (glass.current) {
      tint.set(s.tint)
      glass.current.color.lerp(tint, k)
      glass.current.emissive.lerp(tint, k)
      glass.current.emissiveIntensity += (s.em - glass.current.emissiveIntensity) * k
      glass.current.opacity += (s.op - glass.current.opacity) * k
    }
    if (inside.current) {
      const target = state === 'dim' || state === 'sold' ? 0.15 : glow * (lit ? 1.15 : 0.45)
      inside.current.emissiveIntensity += (target - inside.current.emissiveIntensity) * k
    }
  })

  const handlers = interactive
    ? {
        onPointerOver: (e) => { e.stopPropagation(); onOver(lot, e) },
        onPointerOut: (e) => { e.stopPropagation(); onOut(lot) },
        onClick: (e) => { e.stopPropagation(); onPick(lot) },
      }
    : {}

  return (
    <group>
      {/* Volume de sélection (invisible) */}
      <mesh position={[x, y, zFront - depth / 2]} {...handlers}>
        <boxGeometry args={[W - 0.5, h, depth]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {/* Profondeur de la pièce */}
      <mesh position={[x, y, zFront - 1.3]} raycast={() => null}>
        <boxGeometry args={[W - 0.6, h - 0.02, 2.6]} />
        <meshStandardMaterial color="#5b4734" roughness={1} side={THREE.BackSide} />
      </mesh>
      {/* Intérieur éclairé */}
      <mesh position={[x, y, zFront - 2.55]} raycast={() => null}>
        <planeGeometry args={[W - 0.62, h - 0.04]} />
        <meshStandardMaterial ref={inside} color="#000000" emissive="#ffffff" emissiveMap={interiorTex} emissiveIntensity={glow} />
      </mesh>
      {/* Vitrage */}
      <mesh position={[x, y, zFront]} raycast={() => null}>
        <planeGeometry args={[W - 0.55, h]} />
        <meshPhysicalMaterial ref={glass} color="#c9d6da" transparent opacity={0.22} roughness={0.03} metalness={0.05} envMapIntensity={1.8} emissive="#000000" />
      </mesh>
    </group>
  )
}

/* ---------- Abords ---------- */

// Arbre : tronc et branches, couronne faite de plusieurs grappes de feuilles
const BARK = new THREE.MeshStandardMaterial({ color: '#5a4a3a', roughness: 1 })
function Tree({ position, scale = 1, seed = 1, m }) {
  const { branches, clusters } = useMemo(() => {
    const r = rng(seed)
    const branches = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2 + r()
      const tilt = 0.5 + r() * 0.35
      return { y: 3.2 + r() * 1.2, a, tilt, len: 1.8 + r() * 0.8 }
    })
    const clusters = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + r() * 0.6
      const rad = i === 0 ? 0 : 1.1 + r() * 0.8
      return { p: [Math.cos(a) * rad, 5.4 + r() * 1.6 + (i === 0 ? 1 : 0), Math.sin(a) * rad], s: [1.5 + r() * 0.5, 1.2 + r() * 0.4, 1.5 + r() * 0.5], seed: seed * 13 + i }
    })
    return { branches, clusters }
  }, [seed])
  return (
    <group position={position} scale={scale}>
      <mesh position-y={2.1} material={BARK} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.13, 0.24, 4.2, 9]} />
      </mesh>
      {branches.map((b, i) => (
        <mesh key={i} material={BARK} position={[Math.cos(b.a) * Math.sin(b.tilt) * b.len * 0.5, b.y + Math.cos(b.tilt) * b.len * 0.5, Math.sin(b.a) * Math.sin(b.tilt) * b.len * 0.5]} rotation={[Math.sin(b.a) * b.tilt, 0, -Math.cos(b.a) * b.tilt]} castShadow raycast={() => null}>
          <cylinderGeometry args={[0.04, 0.09, b.len, 6]} />
        </mesh>
      ))}
      {clusters.map((c, i) => (
        <Foliage key={i} m={m} count={190} seed={c.seed} size={c.s} position={c.p} card={0.95} />
      ))}
    </group>
  )
}

// Haie taillée : cœur sombre recouvert de feuilles
function Hedge({ m, position, len, height = 0.9, depth = 0.9, seed }) {
  return (
    <group position={position}>
      <mesh position-y={height / 2} material={m.hedge} castShadow raycast={() => null}>
        <boxGeometry args={[len - 0.15, height - 0.1, depth - 0.2]} />
      </mesh>
      <Foliage m={m} count={Math.round(len * 110)} seed={seed} shape="box" size={[len, height, depth]} card={0.45} palette={['#5e7036', '#6d7f3e', '#52632e', '#7f8c48']} />
    </group>
  )
}

// Lisière d'arbres lointains : remplit l'horizon
function Treeline({ m }) {
  return (
    <mesh material={m.treeline} position-y={5.5} raycast={() => null}>
      <cylinderGeometry args={[78, 78, 12, 96, 1, true]} />
    </mesh>
  )
}

function Grounds({ m }) {
  const z0 = ZF + CANT
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={m.grass} receiveShadow raycast={() => null}>
        <circleGeometry args={[90, 64]} />
      </mesh>
      {/* Parvis dallé, trottoir et rue */}
      <mesh rotation-x={-Math.PI / 2} position={[1.5, 0.02, z0 + 4.4]} material={m.paving} receiveShadow raycast={() => null}>
        <planeGeometry args={[TOTAL_W + 12, 8.8]} />
      </mesh>
      <mesh position={[1.5, 0.08, z0 + 11.5]} material={m.paving} receiveShadow raycast={() => null}>
        <boxGeometry args={[120, 0.16, 3]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[1.5, 0.015, z0 + 17]} material={m.road} receiveShadow raycast={() => null}>
        <planeGeometry args={[120, 8]} />
      </mesh>
      <Hedge m={m} position={[-TOTAL_W / 2 + 2.5, 0, z0 + 1.2]} len={6.5} seed={41} />
      <Hedge m={m} position={[TOTAL_W / 2 - 1, 0, z0 + 1.2]} len={6} seed={43} />
      <Hedge m={m} position={[1.5, 0, z0 + 9.4]} len={TOTAL_W + 4} height={0.8} depth={0.8} seed={47} />
      <Tree m={m} position={[-15, 0, 8]} scale={1.25} seed={3} />
      <Tree m={m} position={[-13, 0, -4]} scale={1.05} seed={5} />
      <Tree m={m} position={[16.5, 0, 9]} scale={1.15} seed={9} />
      <Tree m={m} position={[18, 0, -3]} scale={1.0} seed={11} />
      <Tree m={m} position={[-6, 0, -16]} scale={1.3} seed={13} />
      <Tree m={m} position={[9, 0, -17]} scale={1.2} seed={17} />
      <Treeline m={m} />
    </group>
  )
}

/* ---------- Lumière, environnement, rendu ---------- */

function Lighting({ sun }) {
  const { scene } = useThree()
  useEffect(() => {
    scene.fog = new THREE.Fog(sun.sky, 70, 160)
  }, [scene, sun])
  return (
    <>
      <hemisphereLight args={[sun.skyTop, '#8f8468', sun.ambient * 0.45]} />
      <directionalLight
        position={sun.position}
        color={sun.sunColor}
        intensity={sun.intensity * 1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={6}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-near={1}
        shadow-camera-far={160}
      />
      {/* Reflets du ciel dans le verre et la pierre, sans fichier HDR à télécharger */}
      <Environment resolution={128} frames={1} key={Math.round(sun.position[0])}>
        <mesh scale={100}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshBasicMaterial color={new THREE.Color(sun.skyTop).multiplyScalar(0.35)} side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={0.9} color={sun.sky} position={[0, 4, -30]} scale={[80, 10, 1]} />
        <Lightformer form="circle" intensity={6 * Math.max(sun.intensity / 3, 0.1)} color={sun.sunColor} position={sun.position.map((v) => v * 0.5)} scale={10} />
        <Lightformer form="rect" intensity={0.35} color="#bfae92" position={[0, -6, 0]} rotation-x={Math.PI / 2} scale={[80, 80, 1]} />
      </Environment>
    </>
  )
}

function ViewShift({ shift }) {
  const { camera, size } = useThree()
  useEffect(() => {
    camera.zoom = Math.min(1, size.width / size.height / 1.05)
    camera.updateProjectionMatrix()
    if (!shift) return
    const mobile = size.width < 768
    const [sx, sy] = mobile ? shift.mobile : shift.desktop
    camera.setViewOffset(size.width, size.height, -sx * size.width, -sy * size.height, size.width, size.height)
    camera.updateProjectionMatrix()
    return () => camera.clearViewOffset()
  }, [camera, size, shift])
  return null
}

function TouchFriendlyControls({ autoRotate, target }) {
  const controls = useRef()
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  useEffect(() => {
    const el = controls.current?.domElement
    if (el) el.style.touchAction = 'pan-y'
  })
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={target}
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.5}
      autoRotate={autoRotate}
      autoRotateSpeed={0.3}
      minPolarAngle={isTouch ? 1.42 : 1.0}
      maxPolarAngle={isTouch ? 1.42 : 1.56}
      minAzimuthAngle={-Math.PI * 0.6}
      maxAzimuthAngle={Math.PI * 0.75}
    />
  )
}

function Scene({ sun, interactive, filter, hoveredKey, selectedKey, onHover, onLeave, onPick }) {
  const tx = useMemo(() => makeTextures(), [])
  const m = useMaterials(tx)
  return (
    <>
      <SkyDome sun={sun} />
      <Lighting sun={sun} />
      <group rotation-y={ROT}>
      <Structure m={m} />
      <Railings m={m} />
      <Screens m={m} />
      <Mullions m={m} />
      <Attic m={m} />
      {LOTS.map((lot) => {
        let state = 'idle'
        if (interactive) {
          if (lot.key === selectedKey) state = 'selected'
          else if (lot.key === hoveredKey) state = 'hover'
          else if (!filter(lot)) state = 'dim'
          else if (lot.status === 'vendu') state = 'sold'
        }
        return (
          <Lot key={lot.key} lot={lot} glow={sun.glow} interactive={interactive} state={state} onOver={onHover} onOut={onLeave} onPick={onPick} tx={tx} />
        )
      })}
      <Grounds m={m} />
      </group>
    </>
  )
}

export default function BuildingScene({
  hour = 19.4,
  interactive = false,
  autoRotate = false,
  active = true,
  filter = () => true,
  hoveredKey,
  selectedKey,
  onHover = () => {},
  onLeave = () => {},
  onPick = () => {},
  cameraPosition = [21, 4.5, 30], // trois-quarts avant droit, à hauteur d'œil, comme l'image
  target = [0, 7.5, 0],
  shift = null,
}) {
  const sun = useMemo(() => getSun(hour), [hour])
  const [ready, setReady] = useState(false)
  // Occlusion ambiante, halo et vignettage sur ordinateur ; rendu plus léger sur mobile
  const fx = typeof window !== 'undefined' && !window.matchMedia('(pointer: coarse)').matches

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: rotY(cameraPosition), fov: 34, near: 0.5, far: 400 }}
      gl={{ antialias: !fx, powerPreference: 'high-performance', toneMapping: fx ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping }}
      onCreated={() => setReady(true)}
      onPointerMissed={() => interactive && onLeave(null)}
      style={{ opacity: ready ? 1 : 0, transition: 'opacity 1.2s cubic-bezier(.16,1,.3,1)' }}
    >
      <Scene sun={sun} interactive={interactive} filter={filter} hoveredKey={hoveredKey} selectedKey={selectedKey} onHover={onHover} onLeave={onLeave} onPick={onPick} />
      <ViewShift shift={shift} />
      <TouchFriendlyControls autoRotate={autoRotate} target={target} />
      {fx && (
        <EffectComposer multisampling={4} disableNormalPass>
          <N8AO aoRadius={1.6} intensity={2.2} distanceFalloff={0.8} quality="medium" halfRes />
          <Bloom intensity={0.35} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.32} darkness={0.42} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
