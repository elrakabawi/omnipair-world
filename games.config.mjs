// Keep the three standalone arenas out of the campaign entry graph.
// Vite only fetches the chosen game and its shared rendering resources.
import config from './vite.config.mjs'
import {resolve} from 'node:path'
const input = Object.fromEntries(['index','duel','chase','magic'].map(name=>[name,resolve(config.root,name+'.html')]))
export default {...config,build:{...config.build,rollupOptions:{input}}}
