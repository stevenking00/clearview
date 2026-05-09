#!/usr/bin/env python3
import json, re
filler = re.compile(r'\b(I think|Let me|Sure!|Here is|As an AI|Sorry|Of course|Let me explain|Nice to|I will help)\b', re.I)
def validate(req):
    if req.get('system_header',{}).get('system')!='S.E. Global OS':
        return False,{'error':'INVALID_HEADER'}
    node=req['system_header']['node']
    p=req['payload']
    if node=='Router' and p.get('content'):
        return False,{'error':'FUNCTION_COLLISION'}
    def scan(o):
        if isinstance(o,str): return bool(filler.search(o))
        if isinstance(o,dict): return any(scan(v) for v in o.values())
        if isinstance(o,list): return any(scan(i) for i in o)
        return False
    if scan(p): return False,{'error':'ZERO_DECORATION'}
    return True,{}
def router(i): i=i.lower(); return 'AcademicNode' if any(k in i for k in ['academic','cite','paper']) else 'AuditNode' if any(k in i for k in ['audit','check','diagnose']) else 'CopyNode' if any(k in i for k in ['copy','message','convert']) else 'PlanningNode'
def acad(sid,data): return {'title':data.get('title',''),'abstract':data.get('abstract',''),'citations':data.get('citations',[]),'format':sid}
def audit(m): s=m.get('error_rate',1.0); return {'score':s,'one_corrective_action':'No action' if s<0.1 else 'Review Router accuracy' if s<0.5 else 'Re-run validation gates'}
def copy(i,mx=3): return [f'Message variant {j+1}: {i}' for j in range(min(mx,3))]
def plan(g): return {'steps':['Define spec','Write code','Test','Deploy'],'timeline':'4 days','SOPs':['No freeform reasoning','Header required']}
def out(x): return {'final_output':x}
M={'Router':router,'AcademicNode':acad,'AuditNode':audit,'CopyNode':copy,'PlanningNode':plan,'OutputEngine':out}
def exec_req(req):
    ok,err=validate(req)
    if not ok: return err
    n=req['system_header']['node']; p=req['payload']; f=M[n]
    try:
        if n=='Router': r=f(p.get('intent_string',''))
        elif n=='AcademicNode': r=f(p.get('schema_template_id','default'),p.get('data',{}))
        elif n=='AuditNode': r=f(p.get('metrics',{}))
        elif n=='CopyNode': r=f(p.get('intent',''),p.get('max_outputs',3))
        elif n=='PlanningNode': r=f(p.get('goal',''))
        else: r=f(p)
    except Exception as e: return {'error':str(e)}
    return {'system_header':{'system':'S.E. Global OS','node':n,'output_type':req['system_header'].get('output_type','structured_output')},'payload':r}
if __name__=='__main__':
    tests=[('PlanningNode',{'goal':'Build API enforcement'}),
           ('Router',{'intent_string':'write an academic paper about AI'}),
           ('AuditNode',{'metrics':{'error_rate':0.8}}),
           ('CopyNode',{'intent':'sell this product','max_outputs':2}),
           ('AcademicNode',{'schema_template_id':'apa','data':{'title':'AI Governance','abstract':'This paper...','citations':['Smith2020']}})]
    print('=== S.E. Global OS v1 - Pure Python ===\n')
    for n,p in tests:
        req={'system_header':{'system':'S.E. Global OS','node':n,'output_type':'test'},'payload':p}
        print(f'--- {n} ---')
        print(json.dumps(exec_req(req),indent=2))
        print()

