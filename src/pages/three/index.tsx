/**
 * Three Package Landing Page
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
    return () => <PackageLanding id="three" />;
});

export default Landing;

export const meta = {
    title: 'SignalX Three - three.js scenes in TSX',
    description: 'Write three.js scenes as TSX inside a SignalX app: signals drive the objects, clicks work on them, and models, input and physics are included.',
    layout: 'package',
};
