/**
 * Vite 资源导入的类型声明。
 *
 * pdf.js 的 worker 必须当静态资源处理（`import workerUrl from '...pdf.worker.min.mjs?url'`），
 * 这样 Vite 会在构建时把它拷到 /_astro/ 下并给出带 hash 的地址。
 * 若改成 CDN 地址，站内 PDF 工具就没法完全离线跑，违背「文件不出浏览器」的承诺。
 *
 * 这条声明同时覆盖 pdfjs-dist 的 worker 与 pdf-lib 相关的 ?url 用法。
 */
declare module '*?url' {
  const src: string;
  export default src;
}
