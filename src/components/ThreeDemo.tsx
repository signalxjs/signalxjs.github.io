/**
 * Live demo for /three/docs/overview: a scene and HTML that share signals.
 *
 * three.js is large, so it loads when the demo comes near the screen, and
 * never on the server.
 */
import { component, onMounted, onUnmounted } from 'sigx';

type Scene = typeof import('./ThreeScene').default;

export const ThreeDemo = component(({ signal }) => {
    const lib = signal<{ Scene: Scene | null; failed: boolean }>({ Scene: null, failed: false });
    let box: HTMLElement | null = null;
    let observer: IntersectionObserver | null = null;

    onMounted(() => {
        if (!box) return;
        observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer?.disconnect();
            import('./ThreeScene').then(
                (loaded) => { lib.Scene = loaded.default; },
                () => { lib.failed = true; },
            );
        }, { rootMargin: '200px' });
        observer.observe(box);
    });
    onUnmounted(() => observer?.disconnect());

    return () => {
        const Scene = lib.Scene;
        return (
            <div
                ref={(el: HTMLElement | null) => { box = el; }}
                class="not-prose my-6 overflow-hidden rounded-box border border-base-300 bg-base-200"
                style="height: 340px;"
            >
                {Scene
                    ? <Scene />
                    : <p class="p-4 text-sm">{lib.failed ? 'The scene could not be loaded.' : 'Loading the scene…'}</p>}
            </div>
        );
    };
});
