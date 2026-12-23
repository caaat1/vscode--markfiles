import type { GifScene } from '../scene.mts'

import { markfileScene } from './markfile.mts'
import { scopeScene } from './scope.mts'

const gifSceneList: readonly GifScene[] = [markfileScene, scopeScene]

export { gifSceneList }
