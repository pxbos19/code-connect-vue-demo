import figma from 'figma'
import type { InstanceHandle } from 'figma'
import { escapeAttribute } from '../../figma/escape-attribute'

/** 两个 Figma 节点共用相同的 Vue 组件和插槽输出，避免维护两份映射。 */
export function renderDialog(instance: InstanceHandle) {
  const type = instance.getEnum('Type', { Card: 'card', Sheet: 'sheet' })
  const heading = instance.getString('Heading')
  const body = instance.getString('Body')
  const dismissible = instance.getBoolean('Dismissible')
  const slot = instance.getSlot(type === 'sheet' ? 'Slot 2' : 'Slot')
  const connected = slot?.connectedInstances ?? []
  const children = connected.map((child) => child.executeTemplate().example)

  // SDS 默认按钮还没有 Vue 映射时，由运行时保留组件引用。
  const group = instance.findInstance('Button Group')
  const actions = group.type === 'INSTANCE' && !connected.some((child) => child.id === group.id)
    ? group.findLayers((node) => node.type === 'INSTANCE').map((node) =>
        node.type === 'INSTANCE' ? node.executeTemplate().example : undefined)
    : []

  let actionsSlot = figma.code``
  if (actions.length > 0) {
    actionsSlot = figma.code`
  <template #actions>
    ${actions}
  </template>`
  }

  return figma.code`<Dialog
  :open="true"
  type="${type}"
  heading="${escapeAttribute(heading)}"
  body="${escapeAttribute(body)}"
  :dismissible="${dismissible}"
  @close="() => {}"
>
  ${children}${actionsSlot}
</Dialog>`
}
