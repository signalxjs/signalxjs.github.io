/**
 * Live demo for /ai/: `useChat` with a scripted model.
 *
 * The turn runs in the browser on `mockModel`, so the page needs no server
 * and no key. A real app runs the same `streamText` in a `serverStream`.
 */
import { component } from 'sigx';
import { defineTool, streamText, type LanguageModel, type StandardSchemaV1, type UIPart } from '@sigx/ai';
import { useChat } from '@sigx/ai/app';
import { mockModel } from '@sigx/ai/testing';
import { UIView, type UISpec } from '@sigx/json-ui/app';
import { webRegistry } from '@sigx/json-ui/web';

const SPLIT_BILL: UISpec = {
    version: 1,
    state: { total: '120', people: 3 },
    root: {
        type: 'card',
        props: { title: 'Split the bill', class: 'rounded-box border border-base-300 p-4 flex flex-col gap-3 max-w-xs' },
        children: [
            { type: 'input', bind: 'total', props: { label: 'Total', kind: 'number', class: 'input input-sm w-full' } },
            {
                type: 'stack',
                props: { direction: 'row', gap: 8, align: 'center' },
                children: [
                    { type: 'button', props: { label: '−', class: 'btn btn-sm', disabled: { $: 'people <= 1' } }, on: { press: [{ do: 'state.set', path: 'people', value: { $: 'people - 1' } }] } },
                    { type: 'text', props: { text: '{{people}} people' } },
                    { type: 'button', props: { label: '+', class: 'btn btn-sm' }, on: { press: [{ do: 'state.set', path: 'people', value: { $: 'people + 1' } }] } },
                ],
            },
            { type: 'text', props: { text: '{{toFixed(num(total) / people, 2)}} each', class: 'text-lg font-semibold' } },
        ],
    },
};

const anyObject: StandardSchemaV1<Record<string, unknown>> = {
    '~standard': {
        version: 1,
        vendor: 'docs',
        validate: (value) => typeof value === 'object' && value !== null
            ? { value: value as Record<string, unknown> }
            : { issues: [{ message: 'must be an object' }] },
    },
};

const tools = [
    defineTool({
        name: 'get_weather',
        description: 'The current temperature in a city.',
        input: anyObject,
        jsonSchema: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
        execute: async ({ city }) => {
            await new Promise((resolve) => setTimeout(resolve, 600));
            return { city, celsius: 18 };
        },
    }),
    defineTool({
        name: 'render_ui',
        description: 'Show an interface.',
        input: anyObject,
        jsonSchema: { type: 'object' },
        execute: () => ({ rendered: true }),
    }),
];

const pieces = (text: string, size: number) => {
    const out: string[] = [];
    for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
    return out;
};

/** A new one per turn: the mock keeps every request it sees. */
const demoModel = (): LanguageModel => mockModel({
    respond: (request) => {
        const last = request.messages[request.messages.length - 1];
        if (last?.role === 'tool') {
            return last.content[0]?.toolName === 'render_ui'
                ? { text: 'Change the numbers: it works.', delayMs: 50 }
                : { text: 'It is 18 degrees in Oslo. A light jacket will do.', delayMs: 50 };
        }
        const asked = last?.role === 'user' && typeof last.content === 'string' ? last.content : '';
        if (/weather|warm|oslo/i.test(asked)) {
            return { toolCalls: [{ name: 'get_weather', input: { city: 'Oslo' }, inputDeltas: ['{"city":', ' "Os', 'lo"}'] }], delayMs: 120 };
        }
        if (/bill|split|form/i.test(asked)) {
            return { toolCalls: [{ name: 'render_ui', input: { spec: SPLIT_BILL }, inputDeltas: pieces(JSON.stringify({ spec: SPLIT_BILL }), 16) }], delayMs: 25 };
        }
        return { text: 'I am a scripted model, so I only know a few answers. Try one of the buttons above.', delayMs: 50 };
    },
});

const SUGGESTIONS = ['How warm is it in Oslo?', 'Help me split a bill'];
const registry = webRegistry();

export const AiChatDemo = component(({ signal }) => {
    const draft = signal({ text: '' });
    const chat = useChat({
        stream: ({ messages }) => streamText({ model: demoModel(), messages, tools }),
    });

    const send = (text: string) => {
        draft.text = '';
        void chat.send(text);
    };

    const showPart = (part: UIPart, key: number) => {
        if (part.type === 'text') return <p key={key} class="m-0">{part.text}</p>;
        if (part.type !== 'tool') return null;
        if (part.name === 'render_ui') {
            return (
                <UIView
                    key={key}
                    spec={(part.input as { spec?: UISpec } | undefined)?.spec}
                    done={part.state !== 'streaming'}
                    registry={registry}
                />
            );
        }
        return (
            <code key={key} class="text-xs opacity-70">
                {part.state === 'streaming' ? `${part.name}(${part.inputText ?? ''}` : `${part.name}(${JSON.stringify(part.input)})${part.state === 'done' ? ' ✓' : ' …'}`}
            </code>
        );
    };

    return () => (
        <div class="not-prose my-6 rounded-box border border-base-300 p-4">
            <div class="flex flex-wrap gap-2 mb-4">
                {SUGGESTIONS.map((text) => (
                    <button key={text} type="button" class="btn btn-sm" disabled={chat.status === 'streaming'} onClick={() => send(text)}>
                        {text}
                    </button>
                ))}
            </div>
            <div class="flex flex-col gap-3 mb-4" aria-live="polite">
                {chat.messages.map((message) => (
                    <div key={message.id}>
                        <strong class="text-xs opacity-70">{message.role === 'user' ? 'You' : 'Assistant'}</strong>
                        <div class="flex flex-col gap-2">{message.parts.map(showPart)}</div>
                    </div>
                ))}
            </div>
            <form
                class="flex gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    send(draft.text);
                }}
            >
                <input class="input flex-1 min-w-0" model={() => draft.text} aria-label="Message" placeholder="Message" />
                {chat.status === 'streaming'
                    ? <button type="button" class="btn" onClick={() => chat.stop()}>Stop</button>
                    : <button class="btn btn-primary">Send</button>}
            </form>
        </div>
    );
});
