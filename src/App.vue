<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Button, Dialog } from './components'
import { escapeAttribute } from './figma/escape-attribute'
import buttonSource from './components/Button/Button.vue?raw'
import dialogSource from './components/Dialog/Dialog.vue?raw'
import buttonMapping from './components/Button/Button.figma.ts?raw'
import dialogMapping from './components/Dialog/Dialog.figma.ts?raw'
import dialogExample from './components/Dialog/dialog-example.ts?raw'

const active = ref<'button' | 'dialog'>('button')
const codeTab = ref<'usage' | 'source' | 'mapping'>('usage')
const button = reactive({
  label: '确认操作',
  variant: 'primary' as 'primary' | 'secondary' | 'danger' | 'ghost',
  size: 'md' as 'sm' | 'md' | 'lg',
  disabled: false,
  loading: false,
})
const buttonClicks = ref(0)
const dialogOpen = ref(false)
const dialogType = ref<'card' | 'sheet'>('card')
const heading = ref('发布本次更新？')
const body = ref('标题和正文通过 props 传入；下面的内容和按钮使用 Vue 插槽。')
const dismissible = ref(true)
const slotClicks = ref(0)
const dialogStatus = ref('点击按钮体验 Dialog')

function confirm() {
  dialogOpen.value = false
  dialogStatus.value = '已确认本次更新'
}

const usage = computed(() => active.value === 'button'
  ? `<Button\n  label="${escapeAttribute(button.label)}"\n  variant="${button.variant}"\n  size="${button.size}"\n  :disabled="${button.disabled}"\n  :loading="${button.loading}"\n  @click="handleClick"\n/>`
  : `<Dialog\n  v-model:open="dialogOpen"\n  type="${dialogType.value}"\n  heading="${escapeAttribute(heading.value)}"\n  body="${escapeAttribute(body.value)}"\n  :dismissible="${dismissible.value}"\n>\n  <!-- 默认插槽：对应组件内部的 <slot /> -->\n  <Button label="插槽里的按钮" />\n\n  <!-- 具名插槽：对应 <slot name="actions" /> -->\n  <template #actions>\n    <Button label="取消" variant="secondary" @click="dialogOpen = false" />\n    <Button label="确认" @click="handleConfirm" />\n  </template>\n</Dialog>`)

const code = computed(() => {
  if (codeTab.value === 'usage') return usage.value
  if (codeTab.value === 'source') return active.value === 'button' ? buttonSource : dialogSource
  return active.value === 'button'
    ? buttonMapping
    : `${dialogMapping}\n\n// dialog-example.ts：两个 Dialog 节点共用的映射逻辑\n${dialogExample}`
})
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="#" @click.prevent="active = 'button'">
        <span class="brand-mark">V</span>
        <span>Code Connect<small>Vue 组件练习</small></span>
      </a>
      <p class="nav-caption">组件 / COMPONENTS</p>
      <nav aria-label="组件列表">
        <button :class="{ selected: active === 'button' }" :aria-current="active === 'button' ? 'page' : undefined" @click="active = 'button'">
          <span>Button <small>按钮</small></span><span aria-hidden="true">↗</span>
        </button>
        <button :class="{ selected: active === 'dialog' }" :aria-current="active === 'dialog' ? 'page' : undefined" @click="active = 'dialog'">
          <span>Dialog <small>对话框</small></span><span aria-hidden="true">↗</span>
        </button>
      </nav>
      <div class="sidebar-note">
        <span class="status-dot" /> Vue 3 + TypeScript
        <p>先运行组件，再学习属性映射与插槽。</p>
      </div>
    </aside>

    <main>
      <header class="page-header">
        <div><p class="eyebrow">COMPONENT LAB / VUE</p><h1>{{ active === 'button' ? 'Button 按钮' : 'Dialog 对话框' }}</h1></div>
        <span class="framework-badge">Vue 3</span>
      </header>
      <p class="page-description">{{ active === 'button' ? '一个简单按钮。修改属性，观察组件和用法代码如何变化。' : '一个原生对话框。体验默认插槽、actions 具名插槽和 Card / Sheet 两种形态。' }}</p>

      <div class="workbench">
        <section class="preview-card" aria-label="组件预览">
          <div class="card-heading"><h2>实时预览</h2><span>PREVIEW</span></div>
          <div class="preview-stage">
            <template v-if="active === 'button'">
              <Button v-bind="button" @click="buttonClicks++" />
              <p class="preview-feedback" aria-live="polite">已点击 {{ buttonClicks }} 次</p>
            </template>
            <template v-else>
              <div class="dialog-sketch" aria-hidden="true"><span /><i /><i /><div><b /><b /></div></div>
              <Button label="打开对话框" @click="dialogOpen = true" />
              <p class="preview-feedback" aria-live="polite">{{ dialogStatus }}</p>
            </template>
          </div>
          <div class="preview-tip">{{ active === 'button' ? '也可以用默认插槽替代 label，使用 #icon 插入图标。' : '默认插槽放内容，#actions 放底部按钮；v-model:open 控制显示。' }}</div>
        </section>

        <section class="props-card" aria-label="属性设置">
          <div class="card-heading"><h2>属性设置</h2><span>PROPS</span></div>
          <div v-if="active === 'button'" class="controls">
            <label>label · 按钮文字<input v-model="button.label" /></label>
            <div class="control-row">
              <label>variant · 类型<select v-model="button.variant"><option value="primary">primary 主按钮</option><option value="secondary">secondary 次按钮</option><option value="danger">danger 危险按钮</option><option value="ghost">ghost 文字按钮</option></select></label>
              <label>size · 尺寸<select v-model="button.size"><option value="sm">sm 小</option><option value="md">md 中</option><option value="lg">lg 大</option></select></label>
            </div>
            <label class="check-control"><input v-model="button.disabled" type="checkbox" />disabled · 禁用</label>
            <label class="check-control"><input v-model="button.loading" type="checkbox" />loading · 加载中</label>
          </div>
          <div v-else class="controls">
            <label>heading · 标题<input v-model="heading" /></label>
            <label>body · 正文<textarea v-model="body" rows="2" /></label>
            <label>type · 类型<select v-model="dialogType"><option value="card">card 居中弹窗</option><option value="sheet">sheet 底部面板</option></select></label>
            <label class="check-control"><input v-model="dismissible" type="checkbox" />dismissible · 允许关闭按钮和 Esc</label>
          </div>
        </section>
      </div>

      <section class="code-card" aria-label="代码示例">
        <div class="code-toolbar">
          <div class="code-tabs" role="tablist" aria-label="代码类型">
            <button role="tab" :aria-selected="codeTab === 'usage'" @click="codeTab = 'usage'">Vue 用法</button>
            <button role="tab" :aria-selected="codeTab === 'source'" @click="codeTab = 'source'">组件源码</button>
            <button role="tab" :aria-selected="codeTab === 'mapping'" @click="codeTab = 'mapping'">Code Connect 模板</button>
          </div>
          <span class="code-language">{{ codeTab === 'mapping' ? '.figma.ts' : '.vue' }}</span>
        </div>
        <pre role="tabpanel" tabindex="0"><code>{{ code }}</code></pre>
      </section>

      <footer class="page-footer"><span>仅保留 Button 与 Dialog，模板使用 Vue 标签。</span><span>本地模板已准备 · 发布由你执行</span></footer>
    </main>

    <Dialog v-model:open="dialogOpen" :type="dialogType" :heading="heading" :body="body" :dismissible="dismissible" @close="dialogStatus = '对话框已关闭'">
      <div class="slot-example">
        <span class="slot-label">默认插槽 · &lt;slot /&gt;</span>
        <p>这里可以放按钮、表单或其他组件。</p>
        <Button label="插槽里的按钮" size="sm" variant="secondary" @click="slotClicks++" />
        <span class="slot-count" aria-live="polite">已点击 {{ slotClicks }} 次</span>
      </div>
      <template #actions>
        <Button label="取消" variant="secondary" @click="dialogOpen = false; dialogStatus = '已取消'" />
        <Button label="确认" @click="confirm" />
      </template>
    </Dialog>
  </div>
</template>
