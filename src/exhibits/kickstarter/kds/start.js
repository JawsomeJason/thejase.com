import { start } from '../shared/flow/start.js'
import { storyOf } from './story.js'

const flow = start(document.querySelector('.kickstarter-real').shadowRoot)
flow.tell(storyOf(flow.state))
flow.offer('kds')
