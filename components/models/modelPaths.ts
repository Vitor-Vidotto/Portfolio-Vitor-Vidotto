import { useGLTF } from "@react-three/drei"

export const MODEL_PATHS = {
    "/": "/models/macbook.glb",
    "/projects": "/models/document.glb",
    "/about": "/models/my_computer.glb",
    "/contact": "/models/mysterious_letter.glb",
} as const

export type ModelRoute = keyof typeof MODEL_PATHS

const preloadedRoutes = new Set<string>()

/** Preloads the GLB model associated with a route once. */
export function preloadModelForRoute(route: string) {
    const path = MODEL_PATHS[route as ModelRoute]
    if (!path || preloadedRoutes.has(route)) return
    preloadedRoutes.add(route)
    useGLTF.preload(path)
}
