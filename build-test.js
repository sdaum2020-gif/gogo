const fs = require('fs');

console.log('=== 빌드 테스트 시작 ===\n');

// 1. 파일 존재 확인
console.log('1. 파일 존재 확인');
const files = ['index.html', 'script.js', 'style.css'];
let allFilesExist = true;
files.forEach(file => {
    const exists = fs.existsSync(file);
    console.log(`   ${file}: ${exists ? '✓' : '✗'}`);
    if (!exists) allFilesExist = false;
});
console.log('');

// 2. HTML 무결성 검사
console.log('2. HTML 무결성 검사');
const html = fs.readFileSync('index.html', 'utf8');
console.log(`   파일 크기: ${html.length} bytes`);
console.log(`   DOCTYPE 선언: ${html.includes('<!DOCTYPE html') ? '✓' : '✗'}`);
console.log(`   html 태그: ${html.includes('<html') ? '✓' : '✗'}`);
console.log(`   head 태그: ${html.includes('<head>') ? '✓' : '✗'}`);
console.log(`   body 태그: ${html.includes('<body>') ? '✓' : '✗'}`);
console.log(`   script 링크: ${html.includes('<script src="script.js">') ? '✓' : '✗'}`);
console.log(`   CSS 링크: ${html.includes('rel="stylesheet"') ? '✓' : '✗'}`);

// 열린 태그와 닫힌 태그 수 확인
const openTags = (html.match(/<html/g) || []).length;
const closeTags = (html.match(/<\/html>/g) || []).length;
console.log(`   <html> 태그 수: 열림 ${openTags}, 닫힘 ${closeTags}`);

const openBody = (html.match(/<body/g) || []).length;
const closeBody = (html.match(/<\/body>/g) || []).length;
console.log(`   <body> 태그 수: 열림 ${openBody}, 닫힘 ${closeBody}`);

const openDiv = (html.match(/<div/g) || []).length;
const closeDiv = (html.match(/<\/div>/g) || []).length;
console.log(`   <div> 태그 수: 열림 ${openDiv}, 닫힘 ${closeDiv} ${openDiv === closeDiv ? '✓' : '✗ 불일치!'}`);
console.log('');

// 3. JavaScript 무결성 검사
console.log('3. JavaScript 무결성 검사');
const js = fs.readFileSync('script.js', 'utf8');
console.log(`   파일 크기: ${js.length} bytes`);
console.log(`   함수 정의 수: ${(js.match(/function\s+\w+/g) || []).length}개`);
console.log(`   DOMContentLoaded: ${js.includes('DOMContentLoaded') ? '✓' : '✗'}`);
console.log(`   localStorage 사용: ${js.includes('localStorage') ? '✓' : '✗'}`);
console.log('');

// 4. CSS 무결성 검사
console.log('4. CSS 무결성 검사');
const css = fs.readFileSync('style.css', 'utf8');
console.log(`   파일 크기: ${css.length} bytes`);
console.log(`   media 쿼리: ${(css.match(/@media/g) || []).length}개`);
console.log(`   애니메이션: ${(css.match(/@keyframes/g) || []).length}개`);
console.log('');

// 5. HTML-JavaScript 참조 무결성
console.log('5. HTML-JavaScript 참조 무결성');
const elementIds = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
console.log(`   HTML ID 요소: ${elementIds.length}개`);

const jsReferences = [...js.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
console.log(`   JS에서 참조하는 ID: ${jsReferences.length}개`);

const missingIds = jsReferences.filter(id => !elementIds.includes(id));
if (missingIds.length > 0) {
    console.log(`   ✗ 누락된 ID: ${missingIds.join(', ')}`);
} else {
    console.log(`   ✓ 모든 ID 참조 일치`);
}
console.log('');

// 6. CSS 클래스-JavaScript 참조 무결성
console.log('6. CSS 클래스-JavaScript 참조 무결성');
const cssClasses = [...css.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)\s*{/g)].map(m => m[1]);
const jsClasses = [...js.matchAll(/classList\.(?:add|remove|toggle|contains)\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
const jsClassList = [...new Set(jsClasses)];
console.log(`   CSS 클래스: ${cssClasses.length}개`);
console.log(`   JS에서 사용 클래스: ${jsClassList.length}개`);

const missingClasses = jsClassList.filter(cls => !cssClasses.includes(cls));
if (missingClasses.length > 0) {
    console.log(`   ✗ CSS에 없는 클래스: ${missingClasses.join(', ')}`);
} else {
    console.log(`   ✓ 모든 클래스 참조 일치`);
}
console.log('');

// 최종 결과
console.log('=== 빌드 테스트 완료 ===');
if (allFilesExist && missingIds.length === 0) {
    console.log('✓ 모든 빌드 테스트를 통과했습니다!');
} else {
    console.log('✗ 일부 테스트에서 문제가 발견되었습니다.');
}