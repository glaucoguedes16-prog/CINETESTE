import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SEATS } from './layout'
import { useScene } from './sceneStore'

const COLORS = {
  available: new THREE.Color('#1d4ed8'),
  hover: new THREE.Color('#38bdf8'),
  occupied: new THREE.Color('#0f1526'),
  selected: new THREE.Color('#00e5ff'),
}

type Vec3 = [number, number, number]

function part(source: THREE.BufferGeometry, tint: number, pos: Vec3, rotX = 0) {
  const geo = source.index ? source.toNonIndexed() : source
  if (rotX) geo.rotateX(rotX)
  geo.translate(...pos)
  const colors = new Float32Array(geo.attributes.position.count * 3).fill(tint)
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geo
}

function buildRecliner() {
  const lean = 0.2
  const parts = [
    part(new RoundedBoxGeometry(0.8, 0.24, 0.82, 2, 0.04), 0.3, [0, 0.12, 0]),
    part(new RoundedBoxGeometry(0.62, 0.2, 0.66, 2, 0.08), 1, [0, 0.34, -0.03]),
    part(new RoundedBoxGeometry(0.64, 0.86, 0.22, 2, 0.09), 1, [0, 0.8, 0.31], lean),
    part(new RoundedBoxGeometry(0.52, 0.22, 0.17, 2, 0.08), 1.08, [0, 1.3, 0.41], lean),
    part(new RoundedBoxGeometry(0.6, 0.2, 0.07, 2, 0.03), 0.85, [0, 0.27, -0.37]),
    part(new RoundedBoxGeometry(0.13, 0.22, 0.8, 2, 0.05), 0.42, [-0.39, 0.55, 0]),
    part(new RoundedBoxGeometry(0.13, 0.22, 0.8, 2, 0.05), 0.42, [0.39, 0.55, 0]),
    part(new THREE.CylinderGeometry(0.045, 0.04, 0.02, 14), 0.08, [-0.39, 0.665, -0.27]),
    part(new THREE.CylinderGeometry(0.045, 0.04, 0.02, 14), 0.08, [0.39, 0.665, -0.27]),
  ]
  const merged = mergeGeometries(parts)!
  parts.forEach((p) => p.dispose())
  return merged
}

interface Props {
  occupied: Set<string>
  selected: string[]
  interactive: boolean
  onSeatClick?: (id: string) => void
}

export function Seats({ occupied, selected, interactive, onSeatClick }: Props) {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const hitMesh = useRef<THREE.InstancedMesh>(null!)
  const geometry = useMemo(buildRecliner, [])
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.42,
        clearcoat: 0.4,
        clearcoatRoughness: 0.4,
        sheen: 0.4,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#7dd3fc'),
      }),
    [],
  )
  const colors = useMemo(() => SEATS.map(() => COLORS.available.clone()), [])
  const lift = useMemo(() => new Float32Array(SEATS.length), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const setHovered = useScene((s) => s.setHovered)
  const hoveredRef = useRef<string | null>(null)
  useLayoutEffect(() => useScene.subscribe((s) => (hoveredRef.current = s.hovered)), [])

  useLayoutEffect(() => {
    SEATS.forEach((s, i) => {
      dummy.position.set(...s.position)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
      hitMesh.current.setMatrixAt(i, dummy.matrix)
      mesh.current.setColorAt(i, colors[i])
    })
    mesh.current.instanceMatrix.needsUpdate = true
    hitMesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [colors, dummy])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 9)
    let dirtyColor = false
    let dirtyMatrix = false
    const hovered = hoveredRef.current
    for (let i = 0; i < SEATS.length; i++) {
      const s = SEATS[i]
      const isSel = selectedSet.has(s.id)
      const isOcc = !isSel && occupied.has(s.id)
      const isHov = interactive && hovered === s.id && !isOcc
      const target = isSel ? COLORS.selected : isOcc ? COLORS.occupied : isHov ? COLORS.hover : COLORS.available
      const c = colors[i]
      if (Math.abs(c.r - target.r) + Math.abs(c.g - target.g) + Math.abs(c.b - target.b) > 0.002) {
        c.lerp(target, k)
        mesh.current.setColorAt(i, c)
        dirtyColor = true
      }
      const tl = isSel ? 0.055 : isHov ? 0.032 : 0
      if (Math.abs(lift[i] - tl) > 0.0005) {
        lift[i] += (tl - lift[i]) * k
        dummy.position.set(s.position[0], s.position[1] + lift[i], s.position[2])
        dummy.scale.setScalar(1 + lift[i] * 0.6)
        dummy.updateMatrix()
        mesh.current.setMatrixAt(i, dummy.matrix)
        dirtyMatrix = true
      }
    }
    if (dirtyColor && mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    if (dirtyMatrix) mesh.current.instanceMatrix.needsUpdate = true
  })

  const seatAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId === undefined ? null : SEATS[e.instanceId])

  return (
    <group>
      <instancedMesh ref={mesh} args={[geometry, material, SEATS.length]} frustumCulled={false} />
      <instancedMesh
        ref={hitMesh}
        args={[undefined, undefined, SEATS.length]}
        visible={interactive}
        onPointerMove={(e) => {
          if (!interactive) return
          e.stopPropagation()
          const s = seatAt(e)
          if (s && hoveredRef.current !== s.id) setHovered(s.id)
          document.body.style.cursor = s && !occupied.has(s.id) ? 'pointer' : 'not-allowed'
        }}
        onPointerOut={() => {
          setHovered(null)
          document.body.style.cursor = ''
        }}
        onClick={(e) => {
          if (!interactive) return
          e.stopPropagation()
          if (e.delta > 6) return
          const s = seatAt(e)
          if (s) onSeatClick?.(s.id)
        }}
      >
        <boxGeometry args={[0.86, 1.4, 0.9]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
    </group>
  )
}
