"""List question pairs whose stems and keys look alike. An editorial screen, not a verdict.
python3 scripts/similar.py [threshold]"""
import json,sys,glob,re,os
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','authoring')
cut=float(sys.argv[1]) if len(sys.argv)>1 else .42
rows=[]
for kind in ('daily','extra','plus','exam'):
    for f in sorted(glob.glob(os.path.join(root,kind,'*.json'))):
        tid=os.path.basename(f)[:-5]
        for i,q in enumerate(json.load(open(f))):
            # Phrases that every exam question shares say nothing about its content.
            t=re.sub(r'以下哪一项|信息系统审计师|最应|最能|首先|最值得|应当|引起|关注|审计师|审计|哪一项','',q['zh']+q['opts'][0][0])
            t=re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]','',t)
            rows.append((q.get('id') or f'{kind}/{tid}#{i+1}',tid,{t[j:j+2] for j in range(len(t)-1)},q['zh'],q['opts'][0][0]))
out=[]
for a in range(len(rows)):
    for b in range(a+1,len(rows)):
        x,y=rows[a][2],rows[b][2]
        s=len(x&y)/len(x|y)
        if s>=cut: out.append((s,a,b))
for s,a,b in sorted(out,reverse=True)[:80]:
    print(f'{s:.2f} {rows[a][0]} | {rows[b][0]}\n   {rows[a][3]} => {rows[a][4]}\n   {rows[b][3]} => {rows[b][4]}')
print(len(rows),'questions,',len(out),'pairs at or above',cut)
