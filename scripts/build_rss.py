#!/usr/bin/env python3
"""Generate both independent RSS 2.0 feeds and stage the static website."""
import argparse
import datetime as dt
import html
import json
import re
import shutil
from email.utils import format_datetime
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://blaugust.com/'
ATOM = 'http://www.w3.org/2005/Atom'
ET.register_namespace('atom', ATOM)
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*\Z')
BAD_XML = re.compile(r'[^\x09\x0a\x0d\x20-\ud7ff\ue000-\ufffd\U00010000-\U0010ffff]')
PUBLIC_FILES = ('index.html','content.js','articles.js','site.js','style.css','contact-test.html','contact-thank-you.html')


def read_assignment(path, name):
    raw = path.read_text(encoding='utf-8').strip()
    prefix = 'window.' + name + ' = '
    if not raw.startswith(prefix) or not raw.endswith(';'):
        raise ValueError(f'Invalid assignment in {path.name}')
    return json.loads(raw[len(prefix):-1])


def safe_url(value):
    if not isinstance(value, str) or any(c.isspace() for c in value):
        return None
    try:
        u = urlsplit(value)
        return value if u.scheme in ('http','https') and u.hostname and not u.username and not u.password else None
    except ValueError:
        return None


def utc_date(value):
    if not isinstance(value, str):
        return None
    try:
        date = dt.datetime.fromisoformat(value.replace('Z','+00:00'))
        if date.tzinfo is None:
            date = date.replace(tzinfo=dt.timezone.utc)
        return format_datetime(date.astimezone(dt.timezone.utc), usegmt=True)
    except (ValueError, OverflowError):
        return None


def text(parent, tag, value):
    node = ET.SubElement(parent,tag)
    node.text = BAD_XML.sub('',value)
    return node


def channel(title, filename, description, page):
    root = ET.Element('rss',version='2.0')
    c = ET.SubElement(root,'channel')
    text(c,'title',title)
    text(c,'link',BASE + page)
    text(c,'description',description)
    text(c,'language','en-GB')
    ET.SubElement(c,f'{{{ATOM}}}link',href=BASE+filename,rel='self',type='application/rss+xml')
    return root,c


def item(c,title,url,description,date):
    i = ET.SubElement(c,'item')
    text(i,'title',title)
    text(i,'link',url)
    text(i,'guid',url).set('isPermaLink','true')
    # RSS descriptions can be interpreted as HTML by readers; escape source text first.
    text(i,'description',html.escape(description,quote=False))
    if date:
        text(i,'pubDate',date)


def community(payload):
    if not isinstance(payload,dict) or payload.get('schema_version') != 1 or not isinstance(payload.get('posts'),list):
        raise ValueError('Unexpected community JSON schema; expected website widget schema version 1')
    root,c=channel('Blaugust – Community Blog Posts','blogs.xml','Recent posts from participating blogs. Content belongs to the original publishers.','#latest')
    seen=set()
    for p in payload['posts']:
        if not isinstance(p,dict):
            continue
        title,blog,url=p.get('title'),p.get('blog'),safe_url(p.get('url'))
        if not isinstance(title,str) or not title.strip() or not isinstance(blog,str) or not blog.strip() or not url or url in seen:
            continue
        seen.add(url)
        item(c,title,url,'From '+blog,utc_date(p.get('published_utc')))
        if len(seen)>=100:
            break
    if not seen:
        raise ValueError('Community source contains no usable posts; refusing to publish an empty replacement feed')
    return root


def validate_articles(articles):
    if not isinstance(articles,list):
        raise ValueError('Articles must be a list')
    seen=set()
    for a in articles:
        if not isinstance(a,dict) or any(not isinstance(a.get(k),str) for k in ('slug','title','date','summary','body')):
            raise ValueError('Invalid article fields')
        slug=a['slug']
        if not SLUG.fullmatch(slug) or slug in seen or not a['title'].strip() or not a['body'].strip():
            raise ValueError(f'Invalid or duplicate article: {slug}')
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}',a['date']):
            raise ValueError(f'Invalid article date: {slug}')
        dt.date.fromisoformat(a['date'])
        seen.add(slug)
    return sorted(sorted(articles,key=lambda a:a['slug']),key=lambda a:a['date'],reverse=True)


def official(articles):
    root,c=channel('Blaugust – News and Articles','feed.xml','Official news, announcements and articles from Blaugust.','#news')
    for a in validate_articles(articles)[:50]:
        item(c,a['title'],BASE+'#article/'+a['slug'],a['summary'] or a['body'][:300],utc_date(a['date']))
    return root


def fetch(url):
    if not safe_url(url):
        raise ValueError('Invalid widget endpoint')
    req=Request(url,headers={'User-Agent':'BlaugustRSS/1.0','Accept':'application/json'})
    with urlopen(req,timeout=30) as response:
        raw=response.read(5_000_001)
    if len(raw)>5_000_000:
        raise ValueError('Community source exceeded size limit')
    return json.loads(raw)


def write_xml(tree,path):
    ET.indent(tree)
    ET.ElementTree(tree).write(path,encoding='utf-8',xml_declaration=True)


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--source-json',type=Path,help='Local community JSON fixture for offline testing only')
    ap.add_argument('--output',type=Path,default=ROOT/'_site')
    args=ap.parse_args()
    content=read_assignment(ROOT/'content.js','BLAUGUST_CONTENT')
    articles=read_assignment(ROOT/'articles.js','BLAUGUST_ARTICLES')
    own=official(articles)
    payload=json.loads(args.source_json.read_text(encoding='utf-8')) if args.source_json else fetch(content['site']['latestUrl'])
    blogs=community(payload)
    args.output.mkdir(parents=True,exist_ok=True)
    for filename in PUBLIC_FILES:
        shutil.copy2(ROOT/filename,args.output/filename)
    for filename in ('CNAME','robots.txt','favicon.ico','404.html'):
        if (ROOT/filename).is_file():
            shutil.copy2(ROOT/filename,args.output/filename)
    (args.output/'.nojekyll').touch()
    write_xml(own,args.output/'feed.xml')
    write_xml(blogs,args.output/'blogs.xml')
    print(f'Generated {len(blogs.findall("channel/item"))} community and {len(own.findall("channel/item"))} official RSS items.')

if __name__=='__main__':
    main()
