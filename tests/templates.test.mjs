import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { compileTemplate } from '@vue/compiler-sfc'

const require = createRequire(import.meta.url)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ts = require('typescript')
const sdk = fs.realpathSync(path.join(root, 'node_modules/@figma/code-connect'))
const { parseRawFile } = require(path.join(sdk, 'dist/connect/raw_templates.js'))
const config = JSON.parse(fs.readFileSync(path.join(root, 'figma.config.json'), 'utf8')).codeConnect
const docs = new Map()
for (const file of config.include) {
  const doc = await parseRawFile(path.join(root, file), config.label, config, root)
  docs.set(path.basename(file, '.figma.ts'), doc)
}

// Fixtures cover the template API and generated Vue syntax, not Figma's UI runtime.
let nextId = 0
class Instance {
  constructor(template, name, props = {}, children = []) {
    Object.assign(this, { type: 'INSTANCE', id: `test-${++nextId}`, template, name, props, children })
  }
  getString(name) {
    assert.ok(name in this.props, `Missing property ${name}`)
    return String(this.props[name])
  }
  getBoolean(name) { return this.props[name] === true }
  getEnum(name, mapping) { return mapping[this.getString(name)] }
  getSlot(name) {
    this.requestedSlot = name
    return this.slots?.[name]
  }
  findLayers(predicate, options = {}) {
    const result = []
    const visit = (children, parents = []) => {
      for (const node of children) {
        if (predicate(node) && (options.path ?? []).every((name) => parents.includes(name))) result.push(node)
        if (node.children && (node.type !== 'INSTANCE' || options.traverseInstances)) {
          visit(node.children, [...parents, node.name])
        }
      }
    }
    visit(this.children)
    return result
  }
  findText(name) { return this.findLayers((node) => node.type === 'TEXT' && node.name === name)[0] ?? { type: 'ERROR' } }
  findInstance(name, options) { return this.findLayers((node) => node.type === 'INSTANCE' && node.name === name, options)[0] ?? { type: 'ERROR' } }
  executeTemplate() {
    return this.template ? execute(this.template, this) : { example: [{ type: 'INSTANCE', guid: this.id }] }
  }
}

function code(strings, ...values) {
  const sections = []
  const append = (value) => {
    if (value === undefined || value === null) return
    if (Array.isArray(value)) value.forEach(append)
    else if (value.sections) value.sections.forEach(append)
    else if (typeof value === 'object') sections.push(value)
    else sections.push({ type: 'CODE', code: String(value) })
  }
  strings.forEach((part, index) => { append(part); append(values[index]) })
  return { sections }
}

function execute(key, instance) {
  const module = { exports: {} }
  const figma = { selectedInstance: instance, code }
  const compiled = ts.transpileModule(docs.get(key).template, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'module', 'exports', compiled)(
    (name) => { assert.equal(name, 'figma'); return figma }, module, module.exports,
  )
  const result = module.exports.default
  const example = result.example.sections.map((item) => ({ ...item }))
  if (example[0]) example[0].nestedImports = result.imports ?? []
  return { ...result, example }
}

function flatten(sections) {
  const imports = new Set()
  const text = sections.map((section) => {
    for (const item of section.nestedImports ?? []) imports.add(item)
    if (section.type === 'CODE') return section.code
    if (section.type === 'INSTANCE') return '<span data-figma-reference="true"></span>'
    throw new Error(`Unexpected section ${section.type}; the whole Slot should not be inserted`)
  }).join('')
  assert.doesNotMatch(text, /\[object Object\]|="undefined"|<>|<\/>/)
  return { text, imports: [...imports] }
}

function compile(text) {
  const result = compileTemplate({ source: text, filename: 'Example.vue', id: 'example' })
  assert.deepEqual(result.errors, [], result.errors.map(String).join('\n'))
  return result.ast
}

function button(label = '确认', props = {}, layer = '按钮名称') {
  return new Instance('Button', '任意按钮图层名', { State: 'Normal', Size: '32px', variant: 'primary', ...props }, [
    { type: 'TEXT', name: layer, textContent: label },
  ])
}

function dialog(key, type = 'Card', dismissible = true) {
  const group = new Instance(null, 'Button Group', {}, [new Instance(null, 'Button'), new Instance(null, 'Button')])
  const body = new Instance(null, 'Dialog Body', {
    Type: type, Dismissible: dismissible, Heading: '标题 "测试" & <标题>', Body: '正文\n第二行\r尾行',
  }, [group])
  const slotName = type === 'Sheet' ? 'Slot 2' : 'Slot'
  body.slots = { [slotName]: Object.assign([{ type: 'SLOT', propertyName: slotName }], { connectedInstances: [button('插槽按钮')] }) }
  return key === 'DialogBody' ? body : new Instance(null, 'Dialog', {}, [new Instance(null, 'Dialog', {}, [body])])
}

test('官方 CLI 打包三个 Vue 模板及相对路径 helper，均指向现有真实设计节点', () => {
  // 53:131 是实例，必须关联它的主组件 9:588。
  const nodes = { Button: '53-219', Dialog: '9-588', DialogBody: '53-116' }
  assert.equal(docs.size, 3)
  for (const [key, doc] of docs) {
    assert.equal(doc.label, 'Vue')
    assert.equal(doc.language, 'html')
    assert.equal(doc.templateData.isParserless, true)
    assert.ok(doc.source.endsWith('.vue'))
    assert.equal(new URL(doc.figmaNode).searchParams.get('node-id'), nodes[key])
  }
})

test('Button 的全部 30 个变体生成合法 Vue，特殊文字经属性转义后保持原值', () => {
  const label = '提交 "审核" & <内容>\n第二行\r{{文字}}'
  for (const variant of ['primary', 'danger']) {
    for (const [Size, size] of [['28px', 'sm'], ['32px', 'md'], ['40px', 'lg']]) {
      for (const State of ['Normal', 'Hover', 'Press', 'Focus', 'Disable']) {
        const layer = State === 'Focus' && Size === '32px' && variant === 'primary' ? '按钮' : '按钮名称'
        const rendered = flatten(execute('Button', button(label, { variant, Size, State }, layer)).example)
        const ast = compile(rendered.text)
        const props = ast.children[0].props
        assert.equal(props.find((prop) => prop.name === 'label').value.content, label)
        assert.equal(props.find((prop) => prop.name === 'variant').value.content, variant)
        assert.equal(props.find((prop) => prop.name === 'size').value.content, size)
        assert.ok(rendered.text.includes(`:disabled="${State === 'Disable'}"`))
        assert.ok(rendered.imports.some((item) => item.includes('Button')))
      }
    }
  }
})

test('两个 Dialog 模板支持 Card/Sheet、关闭开关、默认插槽与 actions 具名插槽', () => {
  for (const key of ['Dialog', 'DialogBody']) {
    for (const type of ['Card', 'Sheet']) {
      for (const dismissible of [true, false]) {
        const instance = dialog(key, type, dismissible)
        const body = key === 'DialogBody' ? instance : instance.children[0].children[0]
        body.executeTemplate = () => { throw new Error('Do not delegate to the unrelated library Body mapping') }
        const rendered = flatten(execute(key, instance).example)
        const ast = compile(rendered.text)
        const props = ast.children[0].props
        assert.equal(props.find((prop) => prop.name === 'heading').value.content, body.props.Heading)
        assert.equal(props.find((prop) => prop.name === 'body').value.content, body.props.Body)
        assert.ok(rendered.text.includes(`type="${type.toLowerCase()}"`))
        assert.ok(rendered.text.includes(`:dismissible="${dismissible}"`))
        assert.equal(body.requestedSlot, type === 'Sheet' ? 'Slot 2' : 'Slot')
        assert.match(rendered.text, /<Button label="插槽按钮"/)
        assert.match(rendered.text, /<template #actions>/)
        assert.equal((rendered.text.match(/data-figma-reference/g) ?? []).length, 2)
        assert.ok(rendered.imports.some((item) => item.includes('Button')))
        assert.ok(rendered.imports.some((item) => item.includes('Dialog')))
      }
    }
  }
})

test('Slot 可组合多个按钮并响应内容更新；空插槽或缺失按钮组不会崩溃', () => {
  for (const key of ['Dialog', 'DialogBody']) {
    const instance = dialog(key)
    const body = key === 'DialogBody' ? instance : instance.children[0].children[0]
    body.slots.Slot.connectedInstances = [button('第一个'), button('第二个', { variant: 'danger' })]
    const rendered = flatten(execute(key, instance).example)
    compile(rendered.text)
    assert.ok(rendered.text.indexOf('第一个') < rendered.text.indexOf('第二个'))
    assert.match(rendered.text, /variant="danger"/)
    body.slots = undefined
    body.children = []
    const empty = flatten(execute(key, instance).example).text
    compile(empty)
    assert.doesNotMatch(empty, /<Button|#actions/)
  }
  assert.equal(flatten(execute('Dialog', new Instance(null, 'Missing')).example).text, '')
})

test('已作为 Slot 子组件展开的 Button Group 不重复生成 actions', () => {
  const instance = dialog('DialogBody')
  const group = instance.children[0]
  group.executeTemplate = () => ({ example: [{ type: 'CODE', code: '<div data-group="connected"></div>' }] })
  instance.slots.Slot.connectedInstances.unshift(group)
  const rendered = flatten(execute('DialogBody', instance).example).text
  compile(rendered)
  assert.equal((rendered.match(/data-group/g) ?? []).length, 1)
  assert.doesNotMatch(rendered, /#actions|data-figma-reference/)
})
