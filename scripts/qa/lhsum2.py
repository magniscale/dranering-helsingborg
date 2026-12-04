import json,glob
for f in sorted(glob.glob('reports/lighthouse/*.json')):
    d=json.load(open(f)); c=d['categories']; a=d['audits']
    seo_other=[r['id'] for r in c['seo']['auditRefs'] if r['weight']>0 and a[r['id']]['score'] is not None and a[r['id']]['score']<1 and r['id']!='is-crawlable']
    m=lambda k:a[k].get('displayValue','').replace('\xa0',' ')
    print(f"{f.split('/')[-1][0]} {d['finalDisplayedUrl'][21:]:36} P{round(c['performance']['score']*100):>4} A{round(c['accessibility']['score']*100):>4} BP{round(c['best-practices']['score']*100):>4} SEO{round(c['seo']['score']*100):>4} | LCP {m('largest-contentful-paint'):6} CLS {m('cumulative-layout-shift'):4} TBT {m('total-blocking-time'):6} | SEO-fel utöver noindex: {seo_other or 'inga'} | a11y<1: {[r['id'] for r in c['accessibility']['auditRefs'] if r['weight']>0 and a[r['id']]['score'] is not None and a[r['id']]['score']<1] or 'inga'}")
