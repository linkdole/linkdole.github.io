// 위치 판단 코드를 한 파일로 묶어 아이폰·안드로이드 양쪽에 넣는다. 안드로이드의 Rhino 엔진을 위해 옛 문법(ES5)으로 바꾼다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
import ts from 'typescript';

const bundle = await rolldown({ input: 'src/native/brain.js', transform: { define: { 'import.meta.env': '{}' } } });
const { output } = await bundle.generate({ format: 'iife', name: 'kkiriBrainModule' });
const code = output[0].code.replaceAll('globalThis', '__root');
const es5 = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES5, downlevelIteration: true, allowJs: true, module: ts.ModuleKind.None } }).outputText;
const text = `var __root = this;\n${es5}`;
for (const dir of ['native/tracker/ios/Sources/KkiriTracker/Resources', 'native/tracker/android/src/main/assets']) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/kkiri-brain.js`, text);
}
console.log('brain', text.length);
