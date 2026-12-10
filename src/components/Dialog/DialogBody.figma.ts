// url=https://www.figma.com/design/JUw11jdWsS2ucmGDwhemqo/2026-12-8-ljx设计系统?node-id=53-116
// source=src/components/Dialog/Dialog.vue
// component=Dialog
import figma from 'figma'
import { renderDialog } from './dialog-example'

export default {
  id: 'demo-vue-dialog-body',
  imports: ['import { Dialog } from "./components"'],
  example: figma.code`${renderDialog(figma.selectedInstance)}`,
  metadata: { nestable: true },
}
