// url=https://www.figma.com/design/JUw11jdWsS2ucmGDwhemqo/2026-12-8-ljx设计系统?node-id=9-588
// source=src/components/Dialog/Dialog.vue
// component=Dialog
import figma from 'figma'
import { renderDialog } from './dialog-example'

// 用户提供的 53:131 是此主组件 9:588 的实例，关联 URL 必须指向主组件。
// 内部仍是 SDS 库实例，和本地 53:116 不是同一个 Body，直接读取其属性。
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
