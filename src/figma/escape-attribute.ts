/** 转义 Vue 模板的静态属性值，保留引号、换行和特殊字符。 */
export function escapeAttribute(value: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;',
    '\n': '&#10;', '\r': '&#13;',
  }
  return value.replace(/[&"<>\n\r]/g, (character) => entities[character]!)
}
