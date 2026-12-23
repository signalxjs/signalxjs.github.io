/**
 * Live demo of `<MonacoDiffEditor>` for /monaco/docs/diff-editor.
 *
 * The package is imported on mount: Monaco must not reach the server render,
 * nor the chunk of a page that only links here.
 */
import { component, onMounted, onUnmounted, type Define } from 'sigx';
import type { Disposer } from '@sigx/monaco-editor';

type MonacoModule = typeof import('@sigx/monaco-editor');

const BEFORE = `export function total(items) {
    let sum = 0;
    for (const item of items) {
        sum += item.price;
    }
    return sum;
}
`;

const AFTER = `interface Item { price: number; quantity: number }

export function total(items: Item[]): number {
    let sum = 0;
    for (const item of items) {
        sum += item.price * item.quantity;
    }
    return sum;
}
`;

type NoteProps =
    & Define.Prop<'line', number, true>
    & Define.Event<'close', void>;

const Note = component<NoteProps>(({ props, emit }) => () => (
    <div class="flex items-center gap-2 p-2 text-sm bg-base-200 text-base-content">
        <input class="input input-sm flex-1" aria-label={`Comment on line ${props.line}`}
            placeholder={`Comment on line ${props.line}`} />
        <button type="button" class="btn btn-sm" onClick={() => emit('close')}>Close</button>
    </div>
));

export const MonacoDiffDemo = component(({ signal }) => {
    const state = signal({ split: true, dark: true, failed: false });
    const lib = signal<{ value: MonacoModule | null }>({ value: null });
    let note: Disposer | null = null;
    let clicks: Disposer | null = null;
    let themeWatch: MutationObserver | null = null;
    let unmounted = false;

    const closeNote = () => {
        note?.dispose();
        note = null;
    };

    onMounted(() => {
        const readTheme = () => {
            state.dark = getComputedStyle(document.documentElement).colorScheme !== 'light';
        };
        readTheme();
        themeWatch = new MutationObserver(readTheme);
        themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
        import('@sigx/monaco-editor').then(
            (loaded) => { if (!unmounted) lib.value = loaded; },
            () => { state.failed = true; },
        );
    });
    onUnmounted(() => {
        unmounted = true;
        closeNote();
        clicks?.dispose();
        themeWatch?.disconnect();
    });

    return () => {
        const monaco = lib.value;
        const Diff = monaco?.MonacoDiffEditor;
        return (
            <div class="not-prose my-6">
                <button
                    type="button"
                    class="btn btn-sm mb-2"
                    onClick={() => {
                        closeNote();
                        state.split = !state.split;
                    }}
                >
                    {state.split ? 'Show unified' : 'Show side by side'}
                </button>
                <div class="rounded-box border border-base-300 overflow-hidden" style="height: 320px;">
                    {Diff && monaco
                        ? (
                            <Diff
                                original={BEFORE}
                                modified={AFTER}
                                language="typescript"
                                theme={state.dark ? 'vs-dark' : 'vs'}
                                renderSideBySide={state.split}
                                monacoOptions={{ renderSideBySideInlineBreakpoint: 600 }}
                                onReady={(diff) => {
                                    clicks = monaco.onLineNumberClick(diff, ({ line, side }) => {
                                        closeNote();
                                        note = monaco.mountViewZone(diff, { afterLineNumber: line, side },
                                            () => <Note line={line} onClose={closeNote} />);
                                    });
                                }}
                            />
                        )
                        : <p class="p-4 text-sm">{state.failed ? 'The editor could not be loaded.' : 'Loading the editor…'}</p>}
                </div>
            </div>
        );
    };
});
