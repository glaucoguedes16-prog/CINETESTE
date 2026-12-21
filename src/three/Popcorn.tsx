import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Lightformer } from '@react-three/drei'
import { seededRandom } from '../lib/format'
import { stripeTexture } from './textures'

const SCALE = { P: 0.82, M: 1, G: 1.16 } as const
export type BucketSize = keyof typeof SCALE

export interface SnackDisplay {
  size: BucketSize
  cups: 0 | 1 | 2
}

const RIM_Y = 1.6
const RIM_R = 0.86

function kernelGeometry() {
  const g = new THREE.IcosahedronGeometry(0.11, 1)
  const p = g.attributes.position
  const rand = seededRandom('kernel')
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    v.multiplyScalar(0.75 + rand() * 0.55)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

function Bucket({ size, count }: { size: BucketSize; count: number }) {
  const group = useRef<THREE.Group>(null!)
  const kernels = useRef<THREE.InstancedMesh>(null!)
  const stripes = useMemo(() => stripeTexture('#1d4ed8', '#f1f5f9', 16), [])
  const shell = useMemo(() => {
    const pts = [
      [0, 0],
      [0.55, 0],
      [0.57, 0.03],
      [RIM_R, RIM_Y],
      [RIM_R + 0.03, RIM_Y + 0.03],
      [RIM_R, RIM_Y + 0.05],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(pts, 64)
  }, [])
  const kernelGeo = useMemo(kernelGeometry, [])
  const MAX = 260

  useLayoutEffect(() => {
    const rand = seededRandom('heap')
    const o = new THREE.Object3D()
    const color = new THREE.Color()
    for (let i = 0; i < MAX; i++) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * RIM_R * 0.98
      const dome = Math.cos((r / RIM_R) * Math.PI * 0.5) * 0.55
      o.position.set(Math.cos(a) * r, RIM_Y - 0.05 + rand() * dome, Math.sin(a) * r)
      o.rotation.set(rand() * 6, rand() * 6, rand() * 6)
      const s = 0.8 + rand() * 0.5
      o.scale.set(s, s * (0.8 + rand() * 0.3), s)
      o.updateMatrix()
      kernels.current.setMatrixAt(i, o.matrix)
      kernels.current.setColorAt(i, color.setHSL(0.11 + rand() * 0.02, 0.52 + rand() * 0.2, 0.8 + rand() * 0.12))
    }
    kernels.current.instanceMatrix.needsUpdate = true
  }, [])

  useEffect(() => {
    const s = SCALE[size]
    gsap.to(group.current.scale, { x: s, y: s, z: s, duration: 0.9, ease: 'elastic.out(1, 0.6)' })
  }, [size])

  useEffect(() => {
    kernels.current.count = Math.min(MAX, 110 + count * 50)
  }, [count])

  return (
    <group ref={group}>
      <mesh geometry={shell}>
        <meshStandardMaterial map={stripes} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={kernels} args={[kernelGeo, undefined, MAX]}>
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
    </group>
  )
}

function cupTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, 64, 256)
  ctx.fillStyle = '#1d4ed8'
  ctx.fillRect(0, 96, 64, 70)
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(0, 90, 64, 6)
  ctx.fillRect(0, 166, 64, 6)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function Cup({ visible, x, z, delay = 0 }: { visible: boolean; x: number; z: number; delay?: number }) {
  const group = useRef<THREE.Group>(null!)
  const label = useMemo(cupTexture, [])
  const body = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          [0, 0],
          [0.25, 0],
          [0.26, 0.02],
          [0.34, 1.05],
          [0.35, 1.07],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        48,
      ),
    [],
  )

  useEffect(() => {
    const g = group.current
    gsap.killTweensOf([g.scale, g.position])
    if (visible) {
      g.visible = true
      gsap.fromTo(g.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.9, delay, ease: 'back.out(1.6)' })
      gsap.fromTo(g.position, { y: -0.6 }, { y: 0, duration: 0.9, delay, ease: 'power3.out' })
    } else {
      gsap.to(g.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.35, ease: 'power2.in', onComplete: () => void (g.visible = false) })
    }
  }, [visible, delay])

  useEffect(() => {
    gsap.to(group.current.position, { x, z, duration: 0.8, ease: 'power3.inOut' })
  }, [x, z])

  return (
    <group ref={group} scale={0.001} visible={false}>
      <mesh geometry={body}>
        <meshStandardMaterial map={label} roughness={0.42} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={1.09}>
        <cylinderGeometry args={[0.37, 0.36, 0.06, 48]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.28} />
      </mesh>
      <mesh position-y={1.13}>
        <cylinderGeometry args={[0.2, 0.3, 0.05, 48]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.28} />
      </mesh>
      <mesh position={[0.05, 1.42, 0]} rotation-z={-0.18}>
        <cylinderGeometry args={[0.022, 0.022, 0.7, 12]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.35} />
      </mesh>
    </group>
  )
}

function Showcase({ display, count }: { display: SnackDisplay; count: number }) {
  const rig = useRef<THREE.Group>(null!)
  const bucketSlot = useRef<THREE.Group>(null!)

  useEffect(() => {
    const x = display.cups === 0 ? 0 : display.cups === 1 ? -0.45 : -0.6
    gsap.to(bucketSlot.current.position, { x, duration: 0.9, ease: 'power3.inOut' })
  }, [display.cups])

  useFrame(({ clock }) => {
    rig.current.rotation.y = Math.sin(clock.elapsedTime * 0.45) * 0.35
  })

  return (
    <group ref={rig} position-y={-0.95}>
      <group ref={bucketSlot}>
        <Bucket size={display.size} count={count} />
      </group>
      <Cup visible={display.cups >= 1} x={display.cups === 1 ? 0.85 : 0.95} z={0.35} />
      <Cup visible={display.cups >= 2} x={0.7} z={-0.55} delay={0.12} />
    </group>
  )
}

export default function PopcornScene({ display, count }: { display: SnackDisplay; count: number }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.1, 4.9], fov: 34 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 5, 3]} intensity={2.2} color="#e0f2fe" />
      <spotLight position={[-4, 3, -3]} intensity={32} angle={0.5} penumbra={1} color="#38bdf8" />
      <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.35}>
        <Showcase display={display} count={count} />
      </Float>
      <ContactShadows position={[0, -1.05, 0]} opacity={0.65} scale={6} blur={2.6} far={2} />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 3, 4]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#38bdf8" position={[-4, 1, -2]} scale={[3, 6, 1]} />
      </Environment>
    </Canvas>
  )
}
