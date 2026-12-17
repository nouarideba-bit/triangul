import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { getSun } from '../lib/sun'
import { LOTS, FLOORS, LOTS_PER_FLOOR } from '../lib/lots'

// Maquette procédurale (aucun fichier 3D à charger : ~0 Ko d'assets).
// En production : remplacer par le GLB de l'architecte (Draco + KTX2),
// en gardant un « mesh lot » nommé par identifiant (A101, A102...) pour le sélecteur.

const W = 4.2 // largeur d'un lot
const D = 9 // profondeur
const H = 3.1 // hauteur d'étage
const TOTAL_W = W * LOTS_PER_FLOOR
const TOTAL_H = H * FLOORS

const COLORS = {
  slab: '#d9d2c4',
  gable: '#cbc3b4',
  glass: '#22231f',
  fin: '#8c6a44',
  ground: '#e4ddd0',
  sage: '#8A9A82',
  hover: '#C49A68',
  selected: '#A27B4E',
  sold: '#5a5650',
}

// Quelques fenêtres allumées la nuit, toujours les mêmes (pseudo-aléatoire stable)
const litAtNight = (key) => {
  let h = 0
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 997
  return h % 3 !== 0
}

function Slabs() {
  return (
    <group>
      {Array.from({ length: FLOORS + 1 }, (_, f) => (
        <mesh key={f} position={[0, f * H, 0.55]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[TOTAL_W + 0.5, 0.26, D + 1.5]} />
          <meshStandardMaterial color={COLORS.slab} roughness={0.92} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (TOTAL_W / 2 + 0.18), TOTAL_H / 2, 0]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[0.36, TOTAL_H + 0.26, D + 0.2]} />
          <meshStandardMaterial color={COLORS.gable} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function Fins() {
  // Brise-soleil verticaux en bronze brossé sur la façade sud
  const count = 22
  const ref = useRef()
  useEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < count; i++) {
      const x = -TOTAL_W / 2 + 0.25 + (i * (TOTAL_W - 0.5)) / (count - 1)
      m.makeTranslation(x, TOTAL_H / 2 + 0.12, D / 2 + 1.12)
      ref.current.setMatrixAt(i, m)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={ref} args={[null, null, count]} castShadow raycast={() => null}>
      <boxGeometry args={[0.06, TOTAL_H - 0.1, 0.3]} />
      <meshStandardMaterial color={COLORS.fin} metalness={0.65} roughness={0.38} />
    </instancedMesh>
  )
}


// Garde-corps vitrés en nez de dalle (étages 1 à 5)
function Railings() {
  return (
    <group>
      {Array.from({ length: FLOORS - 1 }, (_, i) => (
        <mesh key={i} position={[0, (i + 1) * H + 0.6, D / 2 + 1.27]} raycast={() => null}>
          <boxGeometry args={[TOTAL_W + 0.3, 0.95, 0.03]} />
          <meshStandardMaterial color="#cfe0e0" transparent opacity={0.22} roughness={0.05} metalness={0.2} />
        </mesh>
      ))}
    </group>
  )
}

// Toiture végétalisée, acrotère et pergola de l'attique
function Roof() {
  const y = FLOORS * H + 0.13
  return (
    <group raycast={() => null}>
      <mesh position={[0, y + 0.08, -0.4]} receiveShadow raycast={() => null}>
        <boxGeometry args={[TOTAL_W - 1.2, 0.12, D - 1.6]} />
        <meshStandardMaterial color="#7d8c6c" roughness={1} />
      </mesh>
      {[[-1, 0], [1, 0]].map(([s], k) => (
        <mesh key={k} position={[s * (TOTAL_W / 2 + 0.1), y + 0.45, 0.55]} castShadow raycast={() => null}>
          <boxGeometry args={[0.2, 0.9, D + 1.5]} />
          <meshStandardMaterial color={COLORS.gable} roughness={0.95} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-TOTAL_W / 2 + 1.2 + i * ((TOTAL_W - 2.4) / 8), y + 2.4, D / 2 + 0.2]} castShadow raycast={() => null}>
          <boxGeometry args={[0.12, 0.14, 3.4]} />
          <meshStandardMaterial color={COLORS.fin} metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* Poutres porteuses avant / arrière et quatre poteaux */}
      {[D / 2 + 1.7, D / 2 - 1.3].map((z) => (
        <mesh key={z} position={[0, y + 2.25, z]} castShadow raycast={() => null}>
          <boxGeometry args={[TOTAL_W - 2.2, 0.16, 0.16]} />
          <meshStandardMaterial color={COLORS.fin} metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].flatMap((sx) => [D / 2 + 1.7, D / 2 - 1.3].map((z) => (
        <mesh key={`${sx}${z}`} position={[sx * (TOTAL_W / 2 - 1.2), y + 1.15, z]} castShadow raycast={() => null}>
          <boxGeometry args={[0.14, 2.3, 0.14]} />
          <meshStandardMaterial color={COLORS.fin} metalness={0.6} roughness={0.4} />
        </mesh>
      )))}
    </group>
  )
}

// Hall d'entrée : auvent, parvis et haies basses
function Entrance() {
  return (
    <group>
      <mesh position={[0, 3.0, D / 2 + 3.1]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[4.6, 0.18, 2.6]} />
        <meshStandardMaterial color={COLORS.slab} roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.015, D / 2 + 9]} receiveShadow raycast={() => null}>
        <planeGeometry args={[4.6, 14]} />
        <meshStandardMaterial color="#cfc6b6" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (TOTAL_W / 2 - 3.2), 0.35, D / 2 + 3.6]} castShadow raycast={() => null}>
          <boxGeometry args={[TOTAL_W / 2 - 3.6, 0.7, 0.7]} />
          <meshStandardMaterial color={COLORS.sage} roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function Lot({ lot, night, interactive, state, onOver, onOut, onPick }) {
  const mat = useRef()
  const x = (lot.slot - (LOTS_PER_FLOOR - 1) / 2) * W
  const y = lot.floor * H + H / 2 + 0.13

  // Couleur cible selon l'état, interpolée à chaque frame (transition douce)
  const target = useMemo(() => new THREE.Color(), [])
  const emissiveTarget = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    if (!mat.current) return
    const k = 1 - Math.pow(0.0001, dt)
    let emissiveIntensity = 0
    if (state === 'hover') {
      target.set(COLORS.hover); emissiveTarget.set(COLORS.hover); emissiveIntensity = 0.55
    } else if (state === 'selected') {
      target.set(COLORS.selected); emissiveTarget.set(COLORS.selected); emissiveIntensity = 0.8
    } else if (state === 'sold' || state === 'dim') {
      target.set(COLORS.sold); emissiveTarget.set('#000'); emissiveIntensity = 0
    } else {
      target.set(COLORS.glass); emissiveTarget.set('#ffc27a')
      emissiveIntensity = litAtNight(lot.key) ? night * 1.4 : night * 0.08
    }
    mat.current.color.lerp(target, k)
    mat.current.emissive.lerp(emissiveTarget, k)
    mat.current.emissiveIntensity += (emissiveIntensity - mat.current.emissiveIntensity) * k
    const op = state === 'dim' ? 0.35 : 1
    mat.current.opacity += (op - mat.current.opacity) * k
  })

  const handlers = interactive
    ? {
        onPointerOver: (e) => { e.stopPropagation(); onOver(lot, e) },
        onPointerOut: (e) => { e.stopPropagation(); onOut(lot) },
        onClick: (e) => { e.stopPropagation(); onPick(lot) },
      }
    : {}

  return (
    <mesh position={[x, y, 0]} receiveShadow {...handlers}>
      <boxGeometry args={[W - 0.14, H - 0.3, D]} />
      <meshStandardMaterial ref={mat} color={COLORS.glass} roughness={0.18} metalness={0.35} transparent />
    </mesh>
  )
}

function Landscape() {
  const trees = [[-14, -4], [-12.5, 6], [13.5, 5], [15, -6], [-6, 10.5], [7, 11]]
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color={COLORS.ground} roughness={1} />
      </mesh>
      {trees.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={1.2} castShadow raycast={() => null}>
            <cylinderGeometry args={[0.08, 0.12, 2.4, 6]} />
            <meshStandardMaterial color="#5c4b3a" />
          </mesh>
          <mesh position-y={3.4} castShadow raycast={() => null}>
            <icosahedronGeometry args={[1.5 + (i % 3) * 0.3, 1]} />
            <meshStandardMaterial color={COLORS.sage} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Lighting({ hour }) {
  const sun = useMemo(() => getSun(hour), [hour])
  const { scene } = useThree()
  useEffect(() => {
    scene.background = new THREE.Color(sun.sky)
    scene.fog = new THREE.Fog(sun.sky, 55, 120)
  }, [scene, sun])
  return (
    <>
      <hemisphereLight args={['#fff6ea', '#b9ae9c', sun.ambient]} />
      <directionalLight
        position={sun.position}
        color={sun.sunColor}
        intensity={sun.intensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={140}
      />
    </>
  )
}

// Décale l'image du bâtiment dans le cadre (à droite sur ordinateur, en bas sur mobile)
// sans changer le centre de rotation : le texte du hero garde sa place.
function ViewShift({ shift }) {
  const { camera, size } = useThree()
  useEffect(() => {
    // Écran en portrait : on recule (zoom < 1) pour que le bâtiment tienne en largeur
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

function TouchFriendlyControls({ autoRotate }) {
  const controls = useRef()
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  useEffect(() => {
    // OrbitControls bloque le scroll tactile ; on rend le défilement vertical à la page.
    const el = controls.current?.domElement
    if (el) el.style.touchAction = 'pan-y'
  })
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, TOTAL_H / 2 - 1, 0]}
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.55}
      autoRotate={autoRotate}
      autoRotateSpeed={0.35}
      minPolarAngle={isTouch ? 1.2 : 0.9}
      maxPolarAngle={isTouch ? 1.2 : 1.42}
      minAzimuthAngle={-Math.PI * 0.75}
      maxAzimuthAngle={Math.PI * 0.75}
    />
  )
}

export default function BuildingScene({
  hour = 17.5,
  interactive = false,
  autoRotate = false,
  active = true,
  filter = () => true,
  hoveredKey,
  selectedKey,
  onHover = () => {},
  onLeave = () => {},
  onPick = () => {},
  cameraPosition = [24, 11, 30],
  shift = null,
}) {
  const sun = useMemo(() => getSun(hour), [hour])
  const [ready, setReady] = useState(false)

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: cameraPosition, fov: 32, near: 0.5, far: 200 }}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        setReady(true)
      }}
      onPointerMissed={() => interactive && onLeave(null)}
      style={{ opacity: ready ? 1 : 0, transition: 'opacity 1.2s cubic-bezier(.16,1,.3,1)' }}
    >
      <Lighting hour={hour} />
      <Slabs />
      <Fins />
      <Railings />
      <Roof />
      <Entrance />
      {LOTS.map((lot) => {
        let state = 'idle'
        if (interactive) {
          if (lot.key === selectedKey) state = 'selected'
          else if (lot.key === hoveredKey) state = 'hover'
          else if (!filter(lot)) state = 'dim'
          else if (lot.status === 'vendu') state = 'sold'
        }
        return (
          <Lot
            key={lot.key}
            lot={lot}
            night={sun.night}
            interactive={interactive}
            state={state}
            onOver={onHover}
            onOut={onLeave}
            onPick={onPick}
          />
        )
      })}
      <Landscape />
      <ContactShadows position={[0, 0.02, 0]} opacity={0.35} scale={50} blur={2.4} far={12} />
      <ViewShift shift={shift} />
      <TouchFriendlyControls autoRotate={autoRotate} />
    </Canvas>
  )
}
