/**
 * The scene of <ThreeDemo>, with its HTML controls. In a file of its own
 * because it imports three.js, which loads only when the demo is on screen.
 */
import { component, onMounted, onUnmounted, signal } from 'sigx';
import { Canvas, objectRef, useFrame, useThree, type CanvasApi } from '@sigx/three';
import type { Mesh } from 'three';

// three 0.1.1: remove this, three#42 is fixed there. Until then clicks miss
// after the page has scrolled.
const ScrollFix = component(() => {
    const { canvas, size } = useThree();
    const measure = () => {
        const rect = canvas!.getBoundingClientRect();
        size.top = rect.top;
        size.left = rect.left;
    };
    onMounted(() => {
        window.addEventListener('pointermove', measure, true);
        window.addEventListener('pointerdown', measure, true);
    });
    onUnmounted(() => {
        window.removeEventListener('pointermove', measure, true);
        window.removeEventListener('pointerdown', measure, true);
    });
    return () => null;
});

const ThreeScene = component(() => {
    const hits = signal(0);
    const wireframe = signal(false);
    const spinning = signal(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    let api: CanvasApi | null = null;
    let box: HTMLElement | null = null;
    let observer: IntersectionObserver | null = null;

    const Cube = component(() => {
        const mesh = objectRef<Mesh>();
        const hover = signal(false);
        useFrame((_, delta) => {
            if (spinning.value) mesh.current!.rotation.y += delta * 0.6;
        });
        return () => (
            <mesh
                ref={mesh}
                rotation={[0.5, 0.6, 0]}
                scale={hover.value ? 1.1 : 1}
                onClick={() => { hits.value++; }}
                onPointerEnter={() => { hover.value = true; }}
                onPointerLeave={() => { hover.value = false; }}
            >
                <boxGeometry args={[1.8, 1.8, 1.8]} />
                <meshStandardMaterial color="hotpink" wireframe={wireframe} />
            </mesh>
        );
    });

    // No frames while the demo is scrolled away.
    onMounted(() => {
        observer = new IntersectionObserver(([entry]) => {
            api?.store?.setFrameloop(entry.isIntersecting ? 'always' : 'never');
        });
        if (box) observer.observe(box);
    });
    onUnmounted(() => observer?.disconnect());

    return () => (
        <div ref={(el: HTMLElement | null) => { box = el; }} class="flex h-full flex-col">
            <div class="min-h-0 flex-1">
                <Canvas ref={(value) => { api = value; }} camera={{ position: [0, 0, 4] }}>
                    <ScrollFix />
                    <ambientLight intensity={0.6} />
                    <directionalLight position={[3, 4, 5]} intensity={2} />
                    <Cube />
                </Canvas>
            </div>
            <div class="flex flex-wrap items-center gap-2 border-t border-base-300 p-2 text-sm">
                <button type="button" class="btn btn-sm" aria-pressed={wireframe.value} onClick={() => { wireframe.value = !wireframe.value; }}>Wireframe</button>
                <button type="button" class="btn btn-sm" aria-pressed={spinning.value} onClick={() => { spinning.value = !spinning.value; }}>Spin</button>
                <span class="ml-auto" role="status">Clicks on the cube: {hits.value}</span>
            </div>
        </div>
    );
});

export default ThreeScene;
