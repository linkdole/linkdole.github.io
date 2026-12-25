import json,subprocess,sys,urllib.request,urllib.error,time
F='/tmp/f.json'
run=lambda *a: subprocess.run([sys.executable,'family.py',F,*a],check=True)
run('make'); run('talk')
c=json.load(open(F)); P='projects/gyeot-ecb4e/databases/(default)/documents'; A=f'https://firestore.googleapis.com/v1/{P}'; g=f"groups/{c['gid']}"
def call(u,b):
    r=urllib.request.Request(u,json.dumps(b).encode(),{'Content-Type':'application/json','Authorization':'Bearer '+c['token']})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: return f'실패 {e.code} {e.read().decode()[:300]}'
eq=lambda f,v:{'fieldFilter':{'field':{'fieldPath':f},'op':'EQUAL','value':{'stringValue':v}}}
q=lambda col,*w:{'from':[{'collectionId':col}],'where':{'compositeFilter':{'op':'AND','filters':list(w)}}}
n=int(time.time()*1000)
print('도착 기록',str(call(A+':commit',{'writes':[{'update':{'name':f'{P}/{g}/events/x{n}','fields':{'type':{'stringValue':'arrive'},'uid':{'stringValue':c['uid']},'placeId':{'stringValue':'home'},'at':{'integerValue':str(n)}}}},{'update':{'name':f"{P}/{g}/tracks/{c['uid']}_20261225_10",'fields':{'uid':{'stringValue':c['uid']},'day':{'stringValue':'20261225'},'points':{'arrayValue':{}}}}}]}))[:80])
print('방문 횟수',call(f'{A}/{g}:runAggregationQuery',{'structuredAggregationQuery':{'structuredQuery':q('events',eq('placeId','home'),eq('type','arrive')),'aggregations':[{'alias':'n','count':{}}]}}))
print('7일 경로',str(call(f'{A}/{g}:runQuery',{'structuredQuery':q('tracks',eq('uid',c['uid']),{'fieldFilter':{'field':{'fieldPath':'day'},'op':'IN','value':{'arrayValue':{'values':[{'stringValue':'20261225'},{'stringValue':'20261224'}]}}}})}))[:200])
for v in ({'mapValue':{'fields':{'name':{'stringValue':'집'},'at':{'integerValue':str(n)}}}},None):
    print('가는 중',str(call(A+':commit',{'writes':[{'update':{'name':f"{P}/{g}/members/{c['uid']}",'fields':{'trip':v} if v else {}},'updateMask':{'fieldPaths':['trip']},'currentDocument':{'exists':True}}]}))[:120])
run('clean')
