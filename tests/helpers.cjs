const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function loadTs(file, mocks = {}, cache = new Map()) {
  const absolute = path.resolve(file);
  if (cache.has(absolute)) return cache.get(absolute).exports;
  const source = fs.readFileSync(absolute, 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const loadedModule = { exports: {} };
  cache.set(absolute, loadedModule);
  const localRequire = (name) => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (name.endsWith('.css')) return {};
    if (name === 'server-only') return {};
    if (name.startsWith('.') || name.startsWith('@/')) {
      const base = name.startsWith('@/') ? path.resolve('src', name.slice(2)) : path.resolve(path.dirname(absolute), name);
      const target = ['', '.ts', '.tsx', '.js', '/index.ts'].map((extension) => base + extension).find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      if (target) return loadTs(target, mocks, cache);
    }
    return require(name);
  };
  const context = { ...globalThis, module: loadedModule, exports: loadedModule.exports, require: localRequire, __dirname: path.dirname(absolute), __filename: absolute, process, Buffer, console, Error, TypeError, Date, Intl, File, setTimeout, clearTimeout, setInterval, clearInterval, URL, URLSearchParams, Request, Response, Headers, Blob, FormData, AbortController, AbortSignal, TextEncoder, TextDecoder, ...mocks.__globals };
  vm.runInNewContext(code, context, { filename: absolute });
  return loadedModule.exports;
}

module.exports = { loadTs };
