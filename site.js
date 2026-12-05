'use strict';
const data=window.BLAUGUST_CONTENT;
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const link=(text,href,cls)=>{const a=el('a',text,cls);a.href=href;return a;};
const safeUrl=raw=>{try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};
const order=['home','about','start','resources','latest','forums','discord','faq','contact'];
const nav=$('nav');
for(const id of order){const a=link(data.pages[id].label,'#'+id,'nav-link');a.dataset.page=id;nav.append(a);}
for(const e of document.querySelectorAll('[data-brand]'))e.textContent=data.site.name;
for(const e of document.querySelectorAll('[data-tagline]'))e.textContent=data.site.tagline;
$('sidebar-note').textContent=data.site.sidebarNote;
const toggle=$('menu-toggle'),sidebar=$('sidebar');
function closeMenu(){sidebar.classList.remove('open');toggle.setAttribute('aria-expanded','false');}
toggle.addEventListener('click',()=>{const open=sidebar.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
function section(title){const s=el('section',undefined,'section');s.append(el('h2',title,'section-title'));return s;}
function integration(id){const p=el('div',undefined,'placeholder');const url=safeUrl(data.site[{latest:'latestUrl',forums:'forumUrl',discord:'discordUrl'}[id]]);const msg={latest:'Recent posts integration has not been configured.',forums:'Forum integration has not been configured.',discord:'Discord invitation has not been configured.'}[id];if(url)p.append(link({latest:'Open recent posts',forums:'Open the forums',discord:'Join Discord'}[id],url,'button'));else p.append(el('p',msg));return p;}
function render(){let id=location.hash.slice(1);if(id==='main')return;if(!order.includes(id))id='home';const p=data.pages[id];document.title=p.title+' — '+data.site.name;for(const a of nav.children){if(a.dataset.page===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}const target=$('page');target.replaceChildren();const hero=el('section',undefined,'hero');hero.append(el('h1',p.title),el('p',p.subtitle,'eyebrow'),el('p',p.body,'body-copy'));target.append(hero);if(id==='home'){const s=section(data.homeSections.exploreTitle);const cards=el('div',undefined,'cards');for(const item of ['start','resources','forums','discord']){const f=el('article',undefined,'feature');const h=el('h3');h.append(link(data.pages[item].label,'#'+item));f.append(h,el('p',data.pages[item].summary),link('Explore '+data.pages[item].label,'#'+item,'button'));cards.append(f);}s.append(cards);target.append(s);const recent=section(data.homeSections.latestTitle);const box=el('div',undefined,'placeholder');box.append(el('p',data.homeSections.latestPlaceholder),link('View latest posts','#latest','button'));recent.append(box);target.append(recent);}else{const s=el('section',undefined,'section page-body');if(['latest','forums','discord'].includes(id))s.append(integration(id));else s.append(link('Return to home','#home','button'));target.append(s);}closeMenu();}
window.addEventListener('hashchange',()=>{render();if(location.hash!=='#main'){$('main').focus({preventScroll:true});window.scrollTo(0,0);}});render();
