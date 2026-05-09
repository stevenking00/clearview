#!/usr/bin/env python3
import json
import re
from typing import Any

FILLER = re.compile(r'\b(I think|Let me|Sure!|Here is|As an AI|Sorry|Of course|Let me explain|Nice to|I will help)\b', re.IGNORECASE)

def validate(req):
    sh = req.get("system_header", {})
    if sh.get("system") != "S.E. Global OS":
        return False, {"error": "INVALID_HEADER"}
    node = sh.get("node")
    if node not in ["Router","AcademicNode","AuditNode","CopyNode","PlanningNode","OutputEngine"]:
        return False, {"error": "Invalid node"}
    if "payload" not in req or not isinstance(req["payload"], dict):
        return False, {"error": "Missing payload"}
    if node == "Router" and req["payload"].get("content"):
        return False, {"error": "Router cannot generate content"}
    def scan(x):
        if isinstance(x, str) and FILLER.search(x): return True
        if isinstance(x, dict): return any(scan(v) for v in x.values())
        if isinstance(x, list): return any(scan(i) for i in x)
        return False
    if scan(req["payload"]):
        return False, {"error": "ZERO_DECORATION_VIOLATION"}
    return True, {}

def router(intent): 
    i = intent.lower()
    if any(k in i for k in ["academic","cite","paper"]): return "AcademicNode"
    if any(k in i for k in ["audit","check","diagnose"]): return "AuditNode"
    if any(k in i for k in ["copy","message","convert"]): return "CopyNode"
    return "PlanningNode"

def academic(sid, data): return {"title": data.get("title",""), "abstract": data.get("abstract",""), "citations": data.get("citations",[]), "format": sid}
def audit(m): 
    s = m.get("error_rate",1.0)
    a = "No action needed" if s<0.1 else ("Review Router accuracy" if s<0.5 else "Re-run validation gates")
    return {"score": s, "one_corrective_action": a}
def copy(intent, maxo=3): return [f"Variant {i+1}: {intent}" for i in range(min(maxo,3))]
def plan(goal): return {"steps":["Define","Write","Test","Deploy"], "timeline":"4 days", "SOPs":["No freeform"]}
def fmt(x): return {"final_output": x}

MAP = {
    "Router": router,
    "AcademicNode": academic,
    "AuditNode": audit,
    "CopyNode": copy,
    "PlanningNode": plan,
    "OutputEngine": fmt,
}

def execute(req):
    ok, err = validate(req)
    if not ok: return err
    node = req["system_header"]["node"]
    p = req["payload"]
    f = MAP[node]
    try:
        if node == "Router": res = f(p.get("intent_string",""))
        elif node == "AcademicNode": res = f(p.get("schema_template_id","default"), p.get("data",{}))
        elif node == "AuditNode": res = f(p.get("metrics",{}))
        elif node == "CopyNode": res = f(p.get("intent",""), p.get("max_outputs",3))
        elif node == "PlanningNode": res = f(p.get("goal",""))
        else: res = f(p)
    except Exception as e: return {"error": str(e)}
    return {"system_header":{"system":"S.E. Global OS","node":node,"output_type":req["system_header"].get("output_type","out")},"payload":res}

if __name__ == "__main__":
    tests = [
        ("PlanningNode", {"goal": "Build API"}),
        ("Router", {"intent_string": "write academic paper"}),
        ("AuditNode", {"metrics": {"error_rate": 0.8}}),
        ("CopyNode", {"intent": "sell product"}),
    ]
    for node, pl in tests:
        req = {"system_header": {"system": "S.E. Global OS", "node": node, "output_type": "t"}, "payload": pl}
        print(f"\n--- {node} ---")
        print(json.dumps(execute(req), indent=2))
