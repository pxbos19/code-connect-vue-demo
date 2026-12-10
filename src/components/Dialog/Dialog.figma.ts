// url=https://www.figma.com/design/JUw11jdWsS2ucmGDwhemqo/2026-12-8-ljx设计系统?node-id=9-588
// source=src/components/Dialog/Dialog.vue
// component=Dialog
import figma from 'figma'
import { renderDialog } from './dialog-example'

// 外层节点内引用的是 SDS 库实例，和本地 9:488 不是同一个 Body。
const body = figma.selectedInstance.findInstance('Dialog Body', {
  traverseInstances: true,
  path: ['Dialog'],
})

export default {
  id: 'demo-vue-dialog',
  imports: ['import { Dialog } from "./components"'],
  example: figma.code`${body.type === 'INSTANCE' ? renderDialog(body) : ''}`,
  metadata: { nestable: true },
}
