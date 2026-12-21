import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { ROOM, SCREEN, SEAT_BY_ID } from './layout'
import { sceneLevel, useScene } from './sceneStore'

RectAreaLightUniformsLib.init()

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt))

export function Lights({ palette }: { palette: [string, string, string] }) {
  const scene = useThree((s) => s.scene)
  const ambient = useRef<THREE.AmbientLight>(null!)
  const wash = useRef<THREE.Group>(null!)
  const screenLight = useRef<THREE.RectAreaLight>(null!)
  const seatLight = useRef<THREE.PointLight>(null!)

  const idle = useMemo(() => new THREE.Color('#dbeafe'), [])
  const film = useMemo(() => new THREE.Color(palette[1]).lerp(new THREE.Color(palette[2]), 0.35), [palette])

  useFrame((_, dt) => {
    const { lights, focusSeat, mode } = useScene.getState()
    sceneLevel.lights = damp(sceneLevel.lights, lights, 1.4, dt)
    const L = sceneLevel.lights

    ambient.current.intensity = 0.06 + 0.28 * L
    scene.environmentIntensity = 0.08 + 0.32 * L
    wash.current.children.forEach((l) => ((l as THREE.PointLight).intensity = 28 * L))

    screenLight.current.color.copy(idle).lerp(film, sceneLevel.screen)
    screenLight.current.intensity = 2.4 + 1.2 * (1 - sceneLevel.screen) * L

    const seat = focusSeat ? SEAT_BY_ID.get(focusSeat) : null
    const want = seat && (mode === 'focus' || mode === 'pov') ? 6.5 : 0
    if (seat) seatLight.current.position.set(seat.position[0], seat.position[1] + 2.4, seat.position[2] - 0.6)
    seatLight.current.intensity = damp(seatLight.current.intensity, want, 3, dt)
  })

  const W = ROOM.halfWidth - 0.6
  return (
    <>
      <ambientLight ref={ambient} color="#bfdbfe" />
      <group ref={wash}>
        {[4, 12, 18].flatMap((z) =>
          [-1, 1].map((s) => (
            <pointLight key={`${z}${s}`} position={[s * W, 5.5 + z * 0.15, z]} color="#38bdf8" distance={14} decay={2} />
          )),
        )}
      </group>
      <rectAreaLight
        ref={screenLight}
        position={[0, SCREEN.y, SCREEN.z + 0.2]}
        width={SCREEN.width}
        height={SCREEN.height}
        rotation-y={0}
        onUpdate={(l) => l.lookAt(0, SCREEN.y, 20)}
      />
      <pointLight ref={seatLight} color="#00e5ff" distance={5} decay={2} intensity={0} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.6} color="#e0f2fe" position={[0, 4, -10]} scale={[14, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#38bdf8" position={[-9, 4, 6]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#38bdf8" position={[9, 4, 6]} rotation-y={-Math.PI / 2} scale={[20, 1, 1]} />
      </Environment>
    </>
  )
}
