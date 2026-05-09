#!/usr/bin/env python3
# Interactive demo for S.E. Global OS

import json
import sys
from se_os import exec_req  # import the working function from your script

def main():
    print("\n" + "="*50)
    print("S.E. Global OS v1 - Interactive Demo")
    print("="*50)
    print("Type a request (or 'quit' to exit).")
    print("Examples:")
    print("  > plan a content strategy")
    print("  > write an academic paper about AI")
    print("  > audit my system with error rate 0.8")
    print("  > convert this into a sales message")
    print("  > Let me explain how this works (will be rejected)\n")
    
    while True:
        user_input = input(">>> ").strip()
        if user_input.lower() in ('quit', 'exit', 'q'):
            break
        
        # Auto‑detect which node to use based on intent
        # (this mimics a Router, but you could also send raw requests)
        il = user_input.lower()
        if any(k in il for k in ["plan", "strategy", "steps", "build"]):
            node = "PlanningNode"
            payload = {"goal": user_input}
        elif any(k in il for k in ["academic", "paper", "cite", "research"]):
            node = "AcademicNode"
            payload = {"schema_template_id": "apa", "data": {"title": user_input, "abstract": "", "citations": []}}
        elif any(k in il for k in ["audit", "check", "diagnose", "error rate"]):
            # try to extract a number
            import re
            match = re.search(r'(\d+\.?\d*)', user_input)
            rate = float(match.group(1)) if match else 0.8
            node = "AuditNode"
            payload = {"metrics": {"error_rate": rate}}
        elif any(k in il for k in ["copy", "message", "sell", "convert"]):
            node = "CopyNode"
            payload = {"intent": user_input, "max_outputs": 2}
        else:
            # fallback to Router (it will return a node name, not content)
            node = "Router"
            payload = {"intent_string": user_input}
        
        # Build the request with proper header
        request = {
            "system_header": {
                "system": "S.E. Global OS",
                "node": node,
                "output_type": "interactive"
            },
            "payload": payload
        }
        
        # Execute
        result = exec_req(request)
        
        # Pretty print
        print("\n[System Response]")
        print(json.dumps(result, indent=2))
        print("-"*50 + "\n")

if __name__ == "__main__":
    main()
