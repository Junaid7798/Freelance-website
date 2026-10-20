const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function kebabFontName(name) {
  return String(name).replace(/_/g, '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function stubNextFontLoader(name) {
  const slug = kebabFontName(name);
  return (opts = {}) => ({
    className: `${slug}-font`,
    variable: typeof opts.variable === 'string' ? opts.variable : `--font-${slug}`,
    style: { fontFamily: name },
  });
}

function stubNextFontModule() {
  return new Proxy({}, { get: (_, name) => stubNextFontLoader(String(name)) });
}

const builtInNextFontGoogle = stubNextFontModule();
const builtInNextFontLocal = stubNextFontModule();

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
    const icon = /^@phosphor-icons\/react\/dist\/(csr|ssr)\/(\w+)$/.exec(name);
    if (icon) {
      // The package's `require` condition points at a CJS file that Node loads as ESM, so load the ESM entry directly.
      if (Object.hasOwn(mocks, '@phosphor-icons/react')) return mocks['@phosphor-icons/react'];
      return require(path.resolve('node_modules/@phosphor-icons/react/dist', icon[1], icon[2] + '.es.js'));
    }
    if (name.endsWith('.css')) return {};
    if (name === 'server-only') return {};
    if (name === 'next/font/google') return Object.hasOwn(mocks, name) ? mocks[name] : builtInNextFontGoogle;
    if (name === 'next/font/local') return Object.hasOwn(mocks, name) ? mocks[name] : builtInNextFontLocal;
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
