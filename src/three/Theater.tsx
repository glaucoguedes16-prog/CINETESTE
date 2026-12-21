import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, Html, PerformanceMonitor } from '@react-three/drei'
import { CameraRig } from './CameraRig'
import { Lights } from './Lights'
import { Room } from './Room'
import { Screen } from './Screen'
import { SeatLabels } from './SeatLabels'
import { Seats } from './Seats'
import { SEAT_BY_ID } from './layout'
import { useScene } from './sceneStore'

interface Props {
  occupied: Set<string>
  selected: string[]
  palette: [string, string, string]
  caption: string
  image?: string
  interactive?: boolean
  onSeatClick?: (id: string) => void
}

export default function Theater({ occupied, selected, palette, caption, image, interactive = true, onSeatClick }: Props) {
  const [dpr, setDpr] = useState(1.75)
  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 48, near: 0.1, far: 120, position: [0, 34, 13] }}
      onPointerMissed={() => useScene.getState().setHovered(null)}
      onCreated={({ camera }) => camera.layers.enable(1)}
      className="touch-none"
    >
      <color attach="background" args={['#02040a']} />
      <fog attach="fog" args={['#02040a', 34, 72]} />
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.75)} />
      <AdaptiveDpr pixelated={false} />

      <Suspense fallback={null}>
        <Lights palette={palette} />
      </Suspense>
      <Room />
      <Screen palette={palette} caption={caption} image={image} />
      <Seats occupied={occupied} selected={selected} interactive={interactive} onSeatClick={onSeatClick} />
      {interactive && <SeatLabels occupied={occupied} selected={selected} />}
      <CameraRig />
      {interactive && <HoverLabel occupied={occupied} selected={selected} />}
    </Canvas>
  )
}

function HoverLabel({ occupied, selected }: { occupied: Set<string>; selected: string[] }) {
  const hovered = useScene((s) => s.hovered)
  const mode = useScene((s) => s.mode)
  const preview = useScene((s) => s.preview)
  const isElevated = mode === 'overview' || mode === 'front' || mode === 'side'
  if (!hovered || !isElevated) return null
  const seat = SEAT_BY_ID.get(hovered)!
  const status = selected.includes(hovered) ? 'Selecionada' : occupied.has(hovered) ? 'Ocupada' : 'Disponível'
  return (
    <Html
      position={[seat.position[0], seat.position[1] + 1.75, seat.position[2]]}
      center
      style={{ pointerEvents: 'none' }}
      zIndexRange={[20, 0]}
    >
      <div className="glass whitespace-nowrap rounded-2xl border border-line px-3 py-1.5 text-xs font-medium text-fg shadow-xl">
        Fila {seat.row} · Poltrona {seat.number}
        <span className={status === 'Ocupada' ? 'text-muted' : 'text-accent'}> — {status}</span>
        {preview && <span className="block text-center text-[0.68rem] text-white/60">Clique para ver a tela daqui</span>}
      </div>
    </Html>
  )
}
