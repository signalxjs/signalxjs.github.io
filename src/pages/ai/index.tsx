/**
 * AI Package Landing Page
 *
 * Thin data-driven page - all content comes from src/lib/family.ts
 * via <PackageLanding>. (One file per package because @sigx/ssg uses
 * file-based routing with no dynamic params.)
 *
 * @layout package
 */

import { component } from 'sigx';
import { PackageLanding } from '@/components/PackageLanding';

const Landing = component(() => {
    return () => <PackageLanding id="ai" />;
});

export default Landing;

export const meta = {
    title: 'SignalX AI - Chat, tools and structured output',
    description: 'Stream answers from Claude, OpenAI or a scripted model into a SignalX app: chat, tools, typed results and interfaces the model builds.',
    layout: 'package',
};
