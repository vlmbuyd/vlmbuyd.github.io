/**
 * 새로 배포한 뒤 옛 페이지가 지워진 CSS나 JS 조각을 부르면, 스타일 없는 화면이 잠깐 보이거나 화면이 멈춘 듯 끊깁니다.
 * 배포할 때 지난 파일을 며칠 남겨 두지만(scripts/keep-static.mjs), 그래도 받지 못한 경우를 위해 head 에 바로 넣는 안전장치입니다.
 *
 * - /_next/static 의 스타일시트나 스크립트를 받지 못하면, 화면을 잠깐 가리고 브라우저가 기억한 옛 HTML을 새로 받아 한 번만 다시 엽니다.
 * - 30초 안에 같은 일이 또 생기면 다시 열지 않고 그대로 둡니다. 계속 새로 고침되는 일을 막습니다.
 */
export const ASSET_RECOVERY_SCRIPT = `(function(){
var K='asset-retry',done=false;
function ours(el){if(!el||!el.tagName)return false;var t=el.tagName,u='';
if(t==='LINK'&&/stylesheet/.test(el.rel||''))u=el.href||'';else if(t==='SCRIPT')u=el.src||'';
return u.indexOf('/_next/static/')>-1;}
function recover(){if(done||navigator.onLine===false)return;var last=0;try{last=+sessionStorage.getItem(K)||0}catch(e){}
if(Date.now()-last<30000)return;done=true;try{sessionStorage.setItem(K,String(Date.now()))}catch(e){}
document.documentElement.classList.add(K);var go=function(){location.reload()};setTimeout(go,4000);
try{fetch(location.href,{cache:'reload',credentials:'same-origin'}).then(go,go)}catch(e){go()}}
addEventListener('error',function(e){if(ours(e.target))recover()},true);
addEventListener('load',function(){var l=document.querySelectorAll('link[rel="stylesheet"]');
for(var i=0;i<l.length;i++){if(ours(l[i])&&!l[i].sheet){recover();return}}});
})();`;

/**
 * CSS를 하나도 받지 못했을 때만 쓰이는 최소한의 모양입니다.
 * global.css 가 --css-ready 를 정하므로, CSS를 받은 화면에서는 아무것도 바꾸지 않습니다.
 * 받지 못한 화면에서는 크기가 적히지 않은 SVG 그림이 화면 가득 커지지 않게 막고, 다시 여는 동안 화면을 가립니다.
 */
export const ASSET_FALLBACK_STYLE =
  ':where(svg){max-width:var(--css-ready,4rem);max-height:var(--css-ready,4rem)}html.asset-retry body{visibility:hidden}';
