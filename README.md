# Code Connect Vue 入门练习

这是 `code-connect-demo` 的独立 Vue 版本，只保留 **Button 和 Dialog**。使用 Vue 3、TypeScript、Vite 和官方 npm 包 `@figma/code-connect`，组件用普通 Vue 编写，没有第三方 UI 组件库。

## 先运行组件

在 PowerShell 中执行：

```powershell
cd E:\project-ai-app\figma\code-connect-vue-demo
npm.cmd install
npm.cmd run dev
```

默认地址是 `http://localhost:5174`，以终端实际显示的地址为准。本地页面不需要 Figma Token。左侧切换 Button / Dialog，右侧修改属性，下方查看 Vue 用法、组件源码和 Code Connect 模板。

## 文件在哪里

```text
src/components/
  Button/
    Button.vue              真正运行的按钮
    Button.css
    Button.figma.ts         Figma 按钮 → Vue 用法
  Dialog/
    Dialog.vue              原生 dialog，支持 Card / Sheet
    Dialog.css
    Dialog.figma.ts         外层设计节点的入口
    DialogBody.figma.ts     Dialog Body 设计节点的入口
    dialog-example.ts       两个入口共用的 Vue 映射逻辑
  index.ts                  只导出 Button 与 Dialog
src/figma/escape-attribute.ts  保留引号、换行等文字内容的属性转义
figma.config.json             最小 CLI 配置，标签 Vue、语言 html
```

`.figma.ts` 是 Code Connect 的模板文件，与组件使用 Vue 还是 React 无关。这里的 `figma.code` 输出 Vue 语法，CLI 会打包模板引用的本地 helper；Vue 页面只把模板作为源码文本展示。

## Vue 插槽怎么使用

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button, Dialog } from './components'

const dialogOpen = ref(false)
</script>

<template>
  <Button label="打开对话框" @click="dialogOpen = true" />

  <Dialog v-model:open="dialogOpen" heading="提示" body="这是正文">
    <!-- 默认插槽：Dialog 内部的 <slot /> -->
    <Button label="内容中的按钮" />

    <!-- 具名插槽：Dialog 内部的 <slot name="actions" /> -->
    <template #actions>
      <Button label="取消" variant="secondary" @click="dialogOpen = false" />
      <Button label="确认" @click="dialogOpen = false" />
    </template>
  </Dialog>
</template>
```

- Button：`label`、`variant`、`size`、`disabled`、`loading`、原生按钮 `type`；支持默认插槽与 `#icon`。
- Dialog：`v-model:open`、`type`（card / sheet）、`heading`、`body`、`dismissible`；默认插槽放内容，`#actions` 放底部按钮。关闭按钮和 Esc 受 `dismissible` 控制，操作按钮通过业务代码修改 `dialogOpen`。

## 已准备的 Figma 映射

使用你提供的 Vue 设计节点，**只完成本地模板，没有执行发布**：

| 设计节点 | 模板 | Vue 对应 |
| --- | --- | --- |
| Button `53:219` | Button.figma.ts | 文字、类型、尺寸、禁用状态 |
| Dialog Body `53:116` | DialogBody.figma.ts | Type、Heading、Body、Dismissible、Slot / Slot 2 |
| Dialog 实例 `53:131` → 主组件 `9:588` | Dialog.figma.ts | 读取内部 SDS Dialog Body，生成同一个 Vue Dialog |

`53:131` 是实例，Code Connect 需要关联它的主组件，因此 `Dialog.figma.ts` 的 URL 使用 `9:588`。发布后，`53:131` 及该主组件的其他实例会使用这份 Vue 映射。这个实例内部仍引用 SDS 的 Dialog Body，并未使用新复制的 `53:116`；两个入口分别映射到同一个 Vue Dialog。配置标签保持 `Vue`，与 React 映射区分。

Slot 中直接放入、已关联到 **Vue** 的组件通过 `connectedInstances` 和 `executeTemplate()` 展开为具体 Vue 代码；默认按钮组放入 `<template #actions>`。SDS 原有未关联按钮仍显示组件引用。普通文字、Frame 和未关联的任意组件不会自动翻译为 Vue 代码。

Code Connect 的 `:open="true"` 与空 `@close` 回调是展示用示例；实际页面使用上面的 `v-model:open` 及业务回调控制弹窗。

## 检查与发布

```powershell
npm.cmd run build
npm.cmd test
```

`build` 检查 Vue、TypeScript 和模板类型并构建页面。`test` 使用官方 CLI 打包后的模板测试 30 个按钮变体、文字转义、Dialog 嵌套及两种插槽，并将生成示例交给 Vue 编译器检查。这些离线检查不代表已经发布到 Figma。

本机已在 `.tools/node/node.exe` 准备了与 React demo 相同的独立 Node 22，供官方 CLI 使用，不修改全局 Node。该本地工具目录被 Git 忽略；其他电脑需自行准备兼容的 Node 环境。

先做本地解析，不需要 Token：

```powershell
& .\.tools\node\node.exe .\node_modules\@figma\code-connect\bin\figma connect parse --skip-update-check
```

准备发布时，在当前 PowerShell 窗口设置 Token。整块复制，运行出现提示后再粘贴 Token：

```powershell
& {
    Write-Host '现在粘贴完整的 Figma Token，然后按回车：'
    $taskSecret = Read-Host -AsSecureString
    $env:FIGMA_ACCESS_TOKEN = [System.Net.NetworkCredential]::new('', $taskSecret).Password.Trim()
    if (-not $env:FIGMA_ACCESS_TOKEN) { throw 'Token 不能为空。' }
}
```

预检，不发布：

```powershell
& .\.tools\node\node.exe .\node_modules\@figma\code-connect\bin\figma connect publish --dry-run --skip-update-check
```

确认后，由你自己执行正式发布：

```powershell
& .\.tools\node\node.exe .\node_modules\@figma\code-connect\bin\figma connect publish --skip-update-check
```

遇到已有界面关联冲突时，明确需要覆盖再追加 `--force`。当前项目使用 `Vue` 标签，发布配置中没有 `React` 标签。

## 官方文档

- [Code Connect 模板文件](https://developers.figma.com/docs/code-connect/template-files/)
- [Template API](https://developers.figma.com/docs/code-connect/template-api/)
- [CLI 命令](https://developers.figma.com/docs/code-connect/cli-reference/)
- [Vue 插槽](https://vuejs.org/guide/components/slots.html)
