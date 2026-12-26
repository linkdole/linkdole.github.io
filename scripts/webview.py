"""디버그 앱의 웹 화면에서 자바스크립트를 실행하고 결과를 찍는다: webview.py '<코드>'"""
import json, sys, urllib.request
import websocket

page = next(p for p in json.load(urllib.request.urlopen('http://localhost:9222/json')) if p['type'] == 'page')
ws = websocket.create_connection(page['webSocketDebuggerUrl'], suppress_origin=True, timeout=20)
ws.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': sys.argv[1], 'userGesture': True, 'returnByValue': True}}))
while True:
    m = json.loads(ws.recv())
    if m.get('id') == 1:
        r = m['result']
        print(r.get('exceptionDetails', {}).get('exception', {}).get('description') or r['result'].get('value'))
        break
