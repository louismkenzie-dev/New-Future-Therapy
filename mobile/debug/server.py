import http.server, json, os
HOME = open(os.path.join(os.path.dirname(__file__), "home.json")).read()
USER = json.dumps({"id": "00000000-0000-0000-0000-000000000001", "email": "apptest@newfuturetherapy.co.uk", "aud": "authenticated", "role": "authenticated", "user_metadata": {}, "app_metadata": {}})
class H(http.server.BaseHTTPRequestHandler):
    def _send(self, code, body):
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(body.encode())
    def do_GET(self):
        print("GET", self.path, flush=True)
        if self.path.startswith("/api/app/home"): return self._send(200, HOME)
        if self.path.startswith("/auth/v1/user"): return self._send(200, USER)
        if self.path.startswith("/api/app/together"): return self._send(200, json.dumps({"partner": {"name": "Alex"}, "canInvitePartner": True, "practice": {"weeks": 1, "thisWeek": True, "since": "2026-11-30"}, "milestones": [], "shared": [], "checkins": {"mine": [], "partner": []}, "settings": {"nudgeShares": True, "nudgeMilestones": True, "nudgeResponses": True, "nudgePauses": True, "shareMilestones": True, "shareCheckins": False}}))
        return self._send(404, '{"error":"mock"}')
    def do_POST(self):
        print("POST", self.path, flush=True); return self._send(404, '{"error":"mock"}')
http.server.ThreadingHTTPServer(("127.0.0.1", 8787), H).serve_forever()
