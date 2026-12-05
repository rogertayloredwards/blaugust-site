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
// One editable invitation URL, shared by the sidebar and Discord page.
const discordInvite=safeUrl(data.site.discordUrl);
if(discordInvite)$('sidebar-discord').href=discordInvite;
const toggle=$('menu-toggle'),sidebar=$('sidebar');
function closeMenu(){sidebar.classList.remove('open');toggle.setAttribute('aria-expanded','false');}
toggle.addEventListener('click',()=>{const open=sidebar.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
function section(title){const s=el('section',undefined,'section');s.append(el('h2',title,'section-title'));return s;}
function integration(id){const p=el('div',undefined,'placeholder');const url=safeUrl(data.site[{latest:'latestUrl',forums:'forumUrl',discord:'discordUrl'}[id]]);const msg={latest:'Recent posts integration has not been configured.',forums:'Forum integration has not been configured.',discord:'Discord invitation has not been configured.'}[id];if(url)p.append(link({latest:'Open recent posts',forums:'Open the forums',discord:'Join Discord'}[id],url,'button'));else p.append(el('p',msg));return p;}
// One shared JSON request per page session; retry after failure or five minutes.
let feedRequest=null, feedRequestedAt=0;
function getFeed(){
  if(feedRequest && Date.now()-feedRequestedAt<300000)return feedRequest;
  const endpoint=safeUrl(data.site.latestUrl);
  if(!endpoint)return Promise.reject(new Error('Feed not configured'));
  feedRequestedAt=Date.now();
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  feedRequest=fetch(endpoint,{cache:'no-cache',signal:controller.signal,credentials:'omit'})
    .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
    .then(payload=>{if(payload.schema_version!==1||!Array.isArray(payload.posts))throw new Error('Invalid feed format');return payload;})
    .catch(err=>{feedRequest=null;throw err;}).finally(()=>clearTimeout(timeout));
  return feedRequest;
}
function recentPosts(limit){
  const wrap=el('div',undefined,'recent-posts');
  const status=el('p','Loading recent posts…','feed-status');status.setAttribute('role','status');
  const list=el('ol',undefined,'feed-list');wrap.append(status,list);
  const fallback='https://rogertayloredwards.github.io/blaugust-rss/';
  getFeed().then(payload=>{
    if(!wrap.isConnected)return;
    const posts=payload.posts.filter(p=>p && typeof p.title==='string' && p.title.trim() && typeof p.blog==='string' && safeUrl(p.url)).slice(0,limit);
    for(const post of posts){
      const item=el('li',undefined,'feed-item');
      const title=link(post.title,safeUrl(post.url),'feed-title');
      const meta=el('div',undefined,'feed-meta');
      const blogUrl=safeUrl(post.blog_url);meta.append(blogUrl?link(post.blog,blogUrl):el('span',post.blog));
      const published=new Date(post.published_utc);
      if(post.published_utc && Number.isFinite(published.getTime())){
        const time=el('time',published.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}));time.dateTime=published.toISOString();meta.append(document.createTextNode(' · '),time);
      }
      item.append(title,meta);list.append(item);
    }
    const updated=new Date(payload.generated_utc);
    status.textContent=posts.length ? (payload.generated_utc && Number.isFinite(updated.getTime())?'Last updated: '+updated.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC':'Recent posts') : 'No recent posts are currently available.';
    if(!posts.length)wrap.append(link('Open RSS preview',fallback,'button'));
  }).catch(()=>{if(!wrap.isConnected)return;status.textContent='Recent posts are temporarily unavailable. Please try again later.';wrap.append(link('Open RSS preview',fallback,'button'));});
  return wrap;
}
function render(){let id=location.hash.slice(1);if(id==='main')return;if(!order.includes(id))id='home';const p=data.pages[id];document.title=p.title+' — '+data.site.name;for(const a of nav.children){if(a.dataset.page===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}const target=$('page');target.replaceChildren();const hero=el('section',undefined,'hero');hero.append(el('h1',p.title),el('p',p.subtitle,'eyebrow'),el('p',p.body,'body-copy'));target.append(hero);if(id==='home'){const s=section(data.homeSections.exploreTitle);const cards=el('div',undefined,'cards');for(const item of ['start','resources','forums','discord']){const f=el('article',undefined,'feature');const h=el('h3');h.append(link(data.pages[item].label,'#'+item));f.append(h,el('p',data.pages[item].summary),link('Explore '+data.pages[item].label,'#'+item,'button'));cards.append(f);}s.append(cards);target.append(s);const recent=section(data.homeSections.latestTitle);const box=el('div');box.append(el('p',data.homeSections.latestPlaceholder,'feed-intro'),recentPosts(10),link('View all latest posts and disclaimer','#latest','button'));recent.append(box);target.append(recent);}else{const s=el('section',undefined,'section page-body');if(id==='latest')s.append(recentPosts(100));else if(id==='discord' && discordInvite)s.append(link('Join the Blaugust Discord',discordInvite,'button'));else if(['forums','discord'].includes(id))s.append(integration(id));else s.append(link('Return to home','#home','button'));target.append(s);}closeMenu();}
window.addEventListener('hashchange',()=>{render();if(location.hash!=='#main'){$('main').focus({preventScroll:true});window.scrollTo(0,0);}});render();
