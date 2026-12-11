'use strict';
const data=window.BLAUGUST_CONTENT;
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const link=(text,href,cls)=>{const a=el('a',text,cls);a.href=href;return a;};
const safeUrl=raw=>{try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};
const order=['home','about','start','resources','news','latest','forums','discord','faq','contact'];
const articles=(window.BLAUGUST_ARTICLES||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
const nav=$('nav');
const contactPage=document.body.hasAttribute('data-contact-page');
for(const id of order){const a=link(data.pages[id].label,id==='contact'?'contact.html':(contactPage?'index.html':'')+'#'+id,'nav-link');a.dataset.page=id;nav.append(a);}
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
function rssLink(text,href){const a=link(text,href,'rss-link');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','rss-icon');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2.6');path.setAttribute('stroke-linecap','round');const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx','5');dot.setAttribute('cy','19');dot.setAttribute('r','2');dot.setAttribute('fill','currentColor');svg.append(path,dot);a.prepend(svg,document.createTextNode('RSS · '));return a;}
function articleDate(article){const date=el('time',new Date(article.date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}),'feed-meta');date.dateTime=article.date;return date;}
function articleList(limit){const wrap=el('div',undefined,'recent-posts');const list=el('ol',undefined,'feed-list');for(const article of articles.slice(0,limit)){const item=el('li',undefined,'feed-item');item.append(link(article.title,'#article/'+article.slug,'feed-title'),articleDate(article));if(article.summary)item.append(el('p',article.summary,'feed-intro'));list.append(item);}if(!articles.length)wrap.append(el('p','No official articles have been published yet.','feed-status'));else wrap.append(list);return wrap;}
function render(){
  let id=location.hash.slice(1);if(id==='main')return;
  if(id==='contact'){location.replace('contact.html');return;}
  const isArticle=id.startsWith('article/');const article=isArticle?articles.find(a=>a.slug===id.slice(8)):null;
  if(isArticle)id='news';if(!order.includes(id))id='home';
  const p=data.pages[id];document.title=(article?article.title:p.title)+' — '+data.site.name;
  for(const a of nav.children){if(a.dataset.page===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  const target=$('page');target.replaceChildren();const hero=el('section',undefined,'hero');
  if(isArticle){hero.append(el('h1',article?article.title:'Article not found'));if(article){hero.append(articleDate(article),el('p',article.body,'body-copy'));}hero.append(link('Back to news and articles','#news','button'));target.append(hero);closeMenu();return;}
  hero.append(el('h1',p.title),el('p',p.subtitle,'eyebrow'),el('p',p.body,'body-copy'));target.append(hero);
  if(id==='home'){
    const s=section(data.homeSections.exploreTitle);const cards=el('div',undefined,'cards');
    for(const item of ['start','resources','forums','discord']){const f=el('article',undefined,'feature');const h=el('h3');h.append(link(data.pages[item].label,'#'+item));f.append(h,el('p',data.pages[item].summary),link('Explore '+data.pages[item].label,'#'+item,'button'));cards.append(f);}s.append(cards);target.append(s);
    const news=section(data.pages.news.title);news.append(rssLink('Subscribe to news and articles','feed.xml'),articleList(5),link('View all news and articles','#news','button'));target.append(news);
    const recent=section(data.homeSections.latestTitle);const box=el('div');box.append(rssLink('Subscribe to community blog posts','blogs.xml'),el('p',data.homeSections.latestPlaceholder,'feed-intro'),recentPosts(10),link('View all latest posts and disclaimer','#latest','button'));recent.append(box);target.append(recent);
  }else{
    const s=el('section',undefined,'section page-body');
    if(id==='latest')s.append(rssLink('Subscribe to community blog posts','blogs.xml'),recentPosts(100));
    else if(id==='news')s.append(rssLink('Subscribe to news and articles','feed.xml'),articleList(Infinity));
    else if(id==='discord' && discordInvite)s.append(link('Join the Blaugust Discord',discordInvite,'button'));
    else if(['forums','discord'].includes(id))s.append(integration(id));else s.append(link('Return to home','#home','button'));target.append(s);
  }closeMenu();
}
if(contactPage){
  for(const a of nav.children){if(a.dataset.page==='contact')a.setAttribute('aria-current','page');}
}else{
  window.addEventListener('hashchange',()=>{render();if(location.hash!=='#main'){$('main').focus({preventScroll:true});window.scrollTo(0,0);}});render();
}
