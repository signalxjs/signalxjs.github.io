import { component } from 'sigx';
import { PackageLanding } from '@/components/PackageLanding';

const Landing = component(() => {
    return () => <PackageLanding id="devtools" />;
});

export default Landing;

export const meta = {
    title: 'SignalX DevTools - Inspect signals at runtime',
    description: 'A panel for your running SignalX app: the component tree with props and signals, store actions and route changes.',
    layout: 'package',
};
