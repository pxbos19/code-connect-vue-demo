// url=https://www.figma.com/design/JUw11jdWsS2ucmGDwhemqo/2026-12-8-ljx设计系统?node-id=53-219
// source=src/components/Button/Button.vue
// component=Button
import figma from 'figma'
import { escapeAttribute } from '../../figma/escape-attribute'

const instance = figma.selectedInstance
// 设计稿中的 Focus / 32px / primary 使用了另一个文字层名称。
let text = instance.findText('按钮名称')
if (text.type !== 'TEXT') text = instance.findText('按钮')
const label = text.type === 'TEXT' ? text.textContent : ''
const variant = instance.getEnum('variant', { primary: 'primary', danger: 'danger' })
const size = instance.getEnum('Size', { '28px': 'sm', '32px': 'md', '40px': 'lg' })
const disabled = instance.getEnum('State', {
  Normal: false, Hover: false, Press: false, Focus: false, Disable: true,
})

export default {
  id: 'demo-vue-button',
  imports: ['import { Button } from "./components"'],
  example: figma.code`<Button label="${escapeAttribute(label)}" variant="${variant}" size="${size}" :disabled="${disabled}" />`,
  metadata: { nestable: true, props: { label } },
}
