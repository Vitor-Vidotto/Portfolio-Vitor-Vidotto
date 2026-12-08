"use client"
import React, { useRef } from "react"
import { useGLTF } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

import { MODEL_PATHS } from "./modelPaths"

export function MysteriousLetter(props: Record<string, unknown>) {
    const { scene } = useGLTF(MODEL_PATHS["/contact"])
    const ref = useRef<THREE.Object3D>(null)

    useFrame((state) => {
        if (!ref.current) return

        const time = state.clock.getElapsedTime()
        const amplitude = Math.PI / 20
        const speed = 0.4

        // Floating sway similar to others
        // Maybe a bit more "mysterious"? Slower?
        ref.current.rotation.y += (Math.sin(time * speed) * amplitude - ref.current.rotation.y) * 0.1
    })

    return (
        <primitive
            ref={ref}
            object={scene}
            {...props}
        />
    )
}
