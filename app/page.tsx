'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useRef, useState } from 'react'
import { Mesh, Vector3 } from 'three'
import { refresh } from 'next/cache'

/* ------------------------- Types ------------------------- */
type SunProps = {
  i: SunData
  suns: SunData[]
  isRunning: boolean
}

type SunData = {
  id: number
  position: [number, number, number]
  velocity: [number, number, number]
  mass: number
  tail: [number, number, number][]
  color: string
}

/* ------------------------- Sun Component ------------------------- */
function Sun ({ i, suns, isRunning }: SunProps) {
  const ref = useRef<Mesh>(null)
  const lastUpdateRef = useRef(0)
  const delta = 1 / 100
  const frameInterval = 1 / 60
  const [, setTick] = useState(0)

  useFrame(() => {
    if (!isRunning || !ref.current) return

    lastUpdateRef.current += delta

    if (lastUpdateRef.current < frameInterval) return

    lastUpdateRef.current = 0

    const self = suns.find(s => s.id === i.id)
    if (!self) return

    const G = 0.17
    const acc = new Vector3(0, 0, 0)
    const dt = delta * 120

    for (const other of suns) {
      if (other.id === self.id) continue

      const posA = new Vector3(...self.position)
      const posB = new Vector3(...other.position)
      const dir = new Vector3().subVectors(posB, posA)
      const softening = 20.0 // or 1–5 depending on scale
      const distSq = dir.lengthSq() + softening * softening
      dir.normalize()
      const force = (G * self.mass * other.mass) / distSq
      const accel = dir.multiplyScalar(force / self.mass)
      acc.add(accel)
    }

    // Symplectic Euler integration
    self.velocity[0] += acc.x * dt
    self.velocity[1] += acc.y * dt
    self.velocity[2] += acc.z * dt

    self.position[0] += self.velocity[0] * dt
    self.position[1] += self.velocity[1] * dt
    self.position[2] += self.velocity[2] * dt

    // Track tail
    self.tail.push([...self.position])
    if (self.tail.length > 50) self.tail.shift()
    setTick(prev => prev + 1)

    // Apply position
    ref.current.position.set(...self.position)
  })

  return (
    <>
      <mesh
        ref={ref}
        key={i.position + '-' + i.id + i.mass}
        position={i.position}
      >
        <sphereGeometry args={[i.mass / 30, 32, 32]} />
        <meshStandardMaterial
          emissive={i.color}
          emissiveIntensity={3}
          color={i.color}
        />
      </mesh>

      {/* Tail */}
      {i.tail.map((p, idx) => (
        <mesh key={idx} position={p}>
          <sphereGeometry args={[0.5, 20, 20]} />
          <meshStandardMaterial
            emissive={i.color}
            emissiveIntensity={3}
            transparent
            opacity={(idx / i.tail.length - 0.02) / 2}
            color={i.color}
          />
        </mesh>
      ))}
    </>
  )
}

/* ------------------------- Main Component ------------------------- */
export default function HomePage () {
  const initialSuns: SunData[] = [
    {
      id: 1,
      position: [50, 10, 0],
      velocity: [0, 0, 0],
      mass: 30,
      tail: [],
      color: 'blue'
    },
    {
      id: 2,
      position: [-3, -30, -40],
      velocity: [0, 0, 0],
      mass: 60,
      tail: [],
      color: 'red'
    },
    {
      id: 3,
      position: [20, -2, 30],
      velocity: [0, 0, 0],
      mass: 30,
      tail: [],
      color: 'green'
    }
  ]
  const [userInitialSuns, setUserInitialSuns] = useState(
    JSON.parse(JSON.stringify(initialSuns))
  )
  const [isModalOpen, setModalOpen] = useState<boolean>(false)
  const [suns, setSuns] = useState<SunData[]>(
    JSON.parse(JSON.stringify(initialSuns))
  )
  const [isRunning, setRunning] = useState<boolean>(true)

  const resetSuns = () => {
    const copy = JSON.parse(JSON.stringify(userInitialSuns))
    copy.forEach((s: any) => {
      s.tail = []
      s.velocity = [0, 0, 0]
    })
    setSuns(copy)
    setRunning(false)

    if (controlsRef.current) {
      controlsRef.current.reset()
      controlsRef.current.object.position.set(50, 50, 50)
      controlsRef.current.update()
    }
  }
  const controlsRef = useRef<any>(null)
  return (
    <main className='w-screen h-screen inset-0'>
      <Canvas
        className='w-screen h-screen inset-0 absolute'
        camera={{ position: [50, 50, 50] }}
        style={{ background: '#091535' }}
      >
        <OrbitControls ref={controlsRef} dampingFactor={0.01} />
        <ambientLight />
        <axesHelper args={[500]} />
        <axesHelper args={[-500]} />
        {suns.map(s => (
          <Sun key={s.id} i={s} suns={suns} isRunning={isRunning} />
        ))}
      </Canvas>
      {isModalOpen && (
        <section className='absolute top-0 w-screen h-[80vh] flex flex-row max-md:flex-col max-md:overflow-y-scroll max-md:py-10 items-center justify-evenly text-white'>
          {suns.map((s, idx) => (
            <div
              style={{ borderColor: s.color }}
              key={s.id}
              className='border p-4 rounded-lg'
            >
              <h3
                style={{ color: s.color }}
                className='font-[Montserrat] text-lg text-start'
              >
                {s.id}
              </h3>
              <label className='py-2 flex flex-row justify-between'>
                Mass: {s.mass}
                <input
                  type='range'
                  min={10}
                  max={100}
                  value={s.mass}
                  onChange={e => {
                    const val = parseFloat(e.target.value)
                    setSuns(prev => {
                      const copy = [...prev]
                      copy[idx].mass = val
                      const userCopy = [...userInitialSuns]
                      userCopy[idx].mass = val
                      setUserInitialSuns(userCopy)
                      return copy
                    })
                  }}
                />
              </label>
              <label className='py-2 flex flex-row justify-between'>
                X: {s.position[0]}
                <input
                  type='range'
                  min={-100}
                  max={100}
                  value={s.position[0]}
                  onChange={e => {
                    const val = parseFloat(e.target.value)
                    setSuns(prev => {
                      const copy = [...prev]
                      copy[idx].position[0] = val
                      const userCopy = [...userInitialSuns]
                      userCopy[idx].position[0] = val
                      setUserInitialSuns(userCopy)
                      return copy
                    })
                  }}
                />
              </label>
              <label className='py-2 flex flex-row justify-between'>
                Y: {s.position[1]}
                <input
                  type='range'
                  min={-100}
                  max={100}
                  value={s.position[1]}
                  onChange={e => {
                    const val = parseFloat(e.target.value)
                    setSuns(prev => {
                      const copy = [...prev]
                      copy[idx].position[1] = val
                      const userCopy = [...userInitialSuns]
                      userCopy[idx].position[1] = val
                      setUserInitialSuns(userCopy)
                      return copy
                    })
                  }}
                />
              </label>
              <label className='py-2 flex flex-row justify-between'>
                Z: {s.position[2]}
                <input
                  type='range'
                  min={-100}
                  max={100}
                  value={s.position[2]}
                  onChange={e => {
                    const val = parseFloat(e.target.value)
                    setSuns(prev => {
                      const copy = [...prev]
                      copy[idx].position[2] = val
                      const userCopy = [...userInitialSuns]
                      userCopy[idx].position[2] = val
                      setUserInitialSuns(userCopy)
                      return copy
                    })
                  }}
                />
              </label>
              <label className='py-2 flex flex-row justify-between'>
                Color:
                <input
                  type='color'
                  value={s.color}
                  onChange={e => {
                    const val = e.target.value
                    setSuns(prev => {
                      const copy = [...prev]
                      copy[idx].color = val
                      return copy
                    })
                  }}
                />
              </label>
            </div>
          ))}
        </section>
      )}

      <nav className='w-full h-[10vh] absolute bottom-10 inset-x-0 flex flex-row justify-evenly items-center'>
        {!isModalOpen && (
          <>
            <button
              onClick={() => setRunning(true)}
              className='border-2 text-white rounded-lg p-4 px-8 font-[Montserrat] text-xl'
            >
              Start
            </button>
            <button
              onClick={resetSuns}
              className='border-2 text-white rounded-lg p-4 px-8 font-[Montserrat] text-xl'
            >
              Reset
            </button>
            <button
              onClick={() => {
                resetSuns()
                setModalOpen(true)
              }}
              className='border-2 text-white rounded-lg p-4 px-8 font-[Montserrat] text-xl'
            >
              Options
            </button>
          </>
        )}
        {isModalOpen && (
          <button
            onClick={() => setModalOpen(false)}
            className='border-2 text-white rounded-lg p-4 px-8 font-[Montserrat] text-xl'
          >
            Close
          </button>
        )}
      </nav>
    </main>
  )
}
