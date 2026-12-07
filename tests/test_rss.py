import unittest
import tempfile
from pathlib import Path
import xml.etree.ElementTree as ET
from scripts.build_rss import community, official, validate_articles, write_xml, BASE, ATOM

POST = {'title':'A & B <test>','blog':'Blog <script>','url':'https://example.org/post?a=1&b=2','blog_url':'https://example.org/','published_utc':'2026-12-07T12:30:00Z'}
ARTICLE = {'slug':'hello-world','title':'News & updates','date':'2026-12-07','summary':'<test> & news','body':'First article.'}
class RSS(unittest.TestCase):
    def test_community(self):
        root=community({'schema_version':1,'posts':[POST,POST,dict(POST,url='javascript:alert(1)')]})
        self.assertEqual(len(root.findall('channel/item')),1)
        i=root.find('channel/item')
        self.assertEqual(i.findtext('title'),POST['title'])
        self.assertEqual(i.findtext('guid'),POST['url'])
        self.assertEqual(i.findtext('link'),POST['url'])
        self.assertEqual(i.findtext('pubDate'),'Mon, 07 Dec 2026 12:30:00 GMT')
        self.assertEqual(i.findtext('description'),'From Blog &lt;script&gt;')
        self.assertEqual(root.find(f'channel/{{{ATOM}}}link').get('href'),BASE+'blogs.xml')
    def test_community_limit_and_order(self):
        posts=[dict(POST,url=f'https://example.org/{i}') for i in range(105)]
        root=community({'schema_version':1,'posts':posts})
        self.assertEqual(len(root.findall('channel/item')),100)
        self.assertEqual(root.findall('channel/item')[-1].findtext('link'),posts[99]['url'])
    def test_invalid_community(self):
        for p in ({'schema_version':2,'posts':[POST]}, {'schema_version':1,'posts':[]}, {'schema_version':1,'posts':[dict(POST,url='javascript:alert(1)')]}, []):
            with self.assertRaises(ValueError):community(p)
    def test_official(self):
        root=official([ARTICLE,dict(ARTICLE,slug='older',date='2026-12-06')]); items=root.findall('channel/item')
        self.assertEqual(items[0].findtext('link'),BASE+'#article/hello-world')
        self.assertEqual(items[0].findtext('description'),'&lt;test&gt; &amp; news')
        self.assertEqual(items[0].findtext('pubDate'),'Mon, 07 Dec 2026 00:00:00 GMT')
        self.assertEqual(root.find(f'channel/{{{ATOM}}}link').get('href'),BASE+'feed.xml')
        self.assertEqual(len(official([]).findall('channel/item')),0)
    def test_duplicate_slug_and_date(self):
        for a in ([ARTICLE,ARTICLE],[dict(ARTICLE,date='2026-02-30')],[dict(ARTICLE,slug='bad/slug')]):
            with self.assertRaises(ValueError):validate_articles(a)
    def test_xml_roundtrip(self):
        with tempfile.TemporaryDirectory() as folder:
            p=Path(folder)/'blogs.xml';write_xml(community({'schema_version':1,'posts':[POST]}),p)
            self.assertEqual(ET.parse(p).findtext('channel/item/title'),POST['title'])
    def test_official_limit_and_stable_guid(self):
        articles=[dict(ARTICLE,slug=f'article-{i}') for i in range(55)]
        self.assertEqual(len(official(articles).findall('channel/item')),50)
        self.assertEqual(official([ARTICLE]).findtext('channel/item/guid'),official([dict(ARTICLE,title='Revised')]).findtext('channel/item/guid'))
if __name__=='__main__':unittest.main()
