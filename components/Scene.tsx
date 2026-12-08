"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Stars, useProgress } from "@react-three/drei"
import { Suspense, lazy, memo, useCallback, useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import * as THREE from "three"
import { MODEL_PATHS, preloadModelForRoute } from "./models/modelPaths"

const Macbook = lazy(() =>
    import("./models/Macbook").then((mod) => ({ default: mod.Macbook }))
)
const DocumentModel = lazy(() =>
    import("./models/Document").then((mod) => ({ default: mod.Document }))
)
const MyComputer = lazy(() =>
    import("./models/MyComputer").then((mod) => ({ default: mod.MyComputer }))
)
const MysteriousLetter = lazy(() =>
    import("./models/MysteriousLetter").then((mod) => ({ default: mod.MysteriousLetter }))
)

const TARGET_POS = new THREE.Vector3()
const HIDE_SCALE_THRESHOLD = 0.0005

function updateGroupTransition(
    group: THREE.Group | null,
    active: boolean,
    x: number,
    y: number,
    z: number,
    targetScale: number,
    lerpSpeed: number,
    targetRotX?: number
) {
    if (!group) return

    TARGET_POS.set(x, y, z)
    group.position.lerp(TARGET_POS, lerpSpeed)
    const nextScale = THREE.MathUtils.lerp(group.scale.x, targetScale, lerpSpeed)
    group.scale.setScalar(nextScale)

    if (targetRotX !== undefined) {
        group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetRotX, lerpSpeed)
    }

    group.visible = active || nextScale > HIDE_SCALE_THRESHOLD
}

function SuspenseProbe({ onPending }: { onPending: (pending: boolean) => void }) {
    useEffect(() => {
        onPending(true)
        return () => onPending(false)
    }, [onPending])

    return null
}

interface SceneContentProps {
    pathname: string
    visitedRoutes: Set<string>
    onPendingChange: (route: string, pending: boolean) => void
}

const SceneContent = memo(({ pathname, visitedRoutes, onPendingChange }: SceneContentProps) => {
    const { width, height } = useThree((state) => state.viewport)

    const macbookRef = useRef<THREE.Group>(null)
    const documentRef = useRef<THREE.Group>(null)
    const computerRef = useRef<THREE.Group>(null)
    const letterRef = useRef<THREE.Group>(null)

    const onHomePending = useCallback((pending: boolean) => onPendingChange("/", pending), [onPendingChange])
    const onProjectsPending = useCallback((pending: boolean) => onPendingChange("/projects", pending), [onPendingChange])
    const onAboutPending = useCallback((pending: boolean) => onPendingChange("/about", pending), [onPendingChange])
    const onContactPending = useCallback((pending: boolean) => onPendingChange("/contact", pending), [onPendingChange])

    useFrame((_, delta) => {
        const isWide = width > 5
        const leftSide = isWide ? -width / 10 : 0
        const center = 0

        const isHome = pathname === "/"
        const isProjects = pathname === "/projects"
        const isAbout = pathname === "/about"
        const isContact = pathname === "/contact"

        // Clamp delta so tab switches don't cause large animation jumps
        const lerpSpeed = Math.min(delta, 0.05) * 5

        updateGroupTransition(
            macbookRef.current,
            isHome,
            leftSide,
            isHome ? -1.5 : height * 2,
            isHome ? 0 : -5,
            isHome ? (isWide ? 0.15 : 0.12) : 0,
            lerpSpeed,
            isHome ? 0 : 0.5
        )

        updateGroupTransition(
            documentRef.current,
            isProjects,
            leftSide,
            isProjects ? -1 : -height * 2,
            -1,
            isProjects ? (isWide ? 0.02 : 0.015) : 0,
            lerpSpeed
        )

        updateGroupTransition(
            computerRef.current,
            isAbout,
            isAbout ? center : width / 2 + 2,
            isAbout ? 0 : -height,
            -1,
            isAbout ? (isWide ? 0.8 : 0.5) : 0,
            lerpSpeed
        )

        updateGroupTransition(
            letterRef.current,
            isContact,
            0,
            isContact ? 0 : -height,
            isContact ? -2 : -1,
            isContact ? (isWide ? 0.055 : 0.04) : 0,
            lerpSpeed
        )
    })

    return (
        <group>
            {visitedRoutes.has("/") && (
                <Suspense fallback={<SuspenseProbe onPending={onHomePending} />}>
                    <group ref={macbookRef} scale={0}>
                        <Macbook />
                    </group>
                </Suspense>
            )}
            {visitedRoutes.has("/projects") && (
                <Suspense fallback={<SuspenseProbe onPending={onProjectsPending} />}>
                    <group ref={documentRef} scale={0}>
                        <DocumentModel />
                    </group>
                </Suspense>
            )}
            {visitedRoutes.has("/about") && (
                <Suspense fallback={<SuspenseProbe onPending={onAboutPending} />}>
                    <group ref={computerRef} scale={0}>
                        <MyComputer />
                    </group>
                </Suspense>
            )}
            {visitedRoutes.has("/contact") && (
                <Suspense fallback={<SuspenseProbe onPending={onContactPending} />}>
                    <group
                        ref={letterRef}
                        scale={0}
                        rotation={[-Math.PI / 2, Math.PI, Math.PI]}
                    >
                        <MysteriousLetter />
                    </group>
                </Suspense>
            )}
        </group>
    )
})

SceneContent.displayName = "SceneContent"

function LoadingIndicator({ visible }: { visible: boolean }) {
    const { progress } = useProgress()
    if (!visible) return null

    const percent = Math.min(100, Math.max(0, Math.round(progress)))

    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-5 z-40 pointer-events-none flex flex-col gap-1.5 px-3.5 py-2.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 shadow-lg text-xs text-gray-200 min-w-[175px]"
        >
            <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />
                    Loading 3D
                </span>
                <span className="font-mono text-[11px] text-purple-300">{percent}%</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-[width] duration-150"
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    )
}

export default function Scene() {
    const pathname = usePathname()
    const [visitedRoutes, setVisitedRoutes] = useState<Set<string>>(() => new Set([pathname]))
    const [pendingRoutes, setPendingRoutes] = useState<Record<string, boolean>>({})

    useEffect(() => {
        setVisitedRoutes((prev) => {
            if (prev.has(pathname)) return prev
            const next = new Set(prev)
            next.add(pathname)
            return next
        })
    }, [pathname])

    const handlePendingChange = useCallback((route: string, pending: boolean) => {
        setPendingRoutes((prev) => {
            if (Boolean(prev[route]) === pending) return prev
            return { ...prev, [route]: pending }
        })
    }, [])

    const isCurrentRouteLoading = Boolean(pendingRoutes[pathname])

    // After the current route finishes loading, quietly prefetch remaining models during idle time
    useEffect(() => {
        if (isCurrentRouteLoading) return

        const preloadOthers = () => {
            for (const route of Object.keys(MODEL_PATHS)) {
                if (route !== pathname) {
                    preloadModelForRoute(route)
                }
            }
        }

        if (typeof window !== "undefined" && "requestIdleCallback" in window) {
            const id = window.requestIdleCallback(preloadOthers, { timeout: 2500 })
            return () => window.cancelIdleCallback(id)
        }

        const timer = setTimeout(preloadOthers, 1200)
        return () => clearTimeout(timer)
    }, [pathname, isCurrentRouteLoading])

    return (
        <>
            <Canvas
                dpr={[1, 1.5]}
                camera={{ position: [0, 0, 6], fov: 35 }}
                gl={{ antialias: true, powerPreference: "high-performance" }}
                style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none' }}
            >
                <color attach="background" args={["#050505"]} />
                <ambientLight intensity={1.5} />
                <directionalLight position={[2, 5, 2]} intensity={2} />

                <SceneContent
                    pathname={pathname}
                    visitedRoutes={visitedRoutes}
                    onPendingChange={handlePendingChange}
                />

                <Stars
                    radius={50}
                    depth={50}
                    count={2000}
                    factor={4}
                    fade
                />
            </Canvas>
            <LoadingIndicator visible={isCurrentRouteLoading} />
        </>
    )
}
