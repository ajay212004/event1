from flask import Flask, request, jsonify, redirect
from flask_cors import CORS
import json
import os
import webbrowser
import threading

CWD = os.path.dirname(__file__)
# Serve static files (the frontend) from this folder. This makes `/` return index.html
app = Flask(__name__, static_folder=CWD, static_url_path='')
CORS(app)

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
USERS_FILE = os.path.join(DATA_DIR, 'users.json')
CARTS_FILE = os.path.join(DATA_DIR, 'carts.json')

os.makedirs(DATA_DIR, exist_ok=True)
if not os.path.exists(USERS_FILE):
    with open(USERS_FILE, 'w', encoding='utf-8') as f:
        json.dump([], f)
if not os.path.exists(CARTS_FILE):
    with open(CARTS_FILE, 'w', encoding='utf-8') as f:
        json.dump({}, f)

def read_users():
    with open(USERS_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def write_users(users):
    with open(USERS_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, indent=2)

def read_carts():
    with open(CARTS_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def write_carts(carts):
    with open(CARTS_FILE, 'w', encoding='utf-8') as f:
        json.dump(carts, f, indent=2)

@app.route('/api/ping')
def ping():
    return jsonify({'ok': True, 'msg': 'pong'})

@app.route('/api/users', methods=['GET'])
def get_users():
    users = read_users()
    # Do not send passwords
    sanitized = [{k:v for k,v in u.items() if k!='password'} for u in users]
    return jsonify(sanitized)

@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    role = data.get('role') or 'attendee'
    if not email or not password:
        return jsonify({'error': 'email and password required'}), 400
    users = read_users()
    if any(u['email']==email for u in users):
        return jsonify({'error': 'user exists'}), 409
    uid = max((u.get('id',0) for u in users), default=0) + 1
    user = {'id': uid, 'name': name, 'email': email, 'password': password, 'role': role}
    users.append(user)
    write_users(users)
    resp = {k:v for k,v in user.items() if k!='password'}
    return jsonify(resp), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    users = read_users()
    user = next((u for u in users if u['email']==email and u['password']==password), None)
    if not user:
        return jsonify({'error': 'invalid credentials'}), 401
    resp = {k:v for k,v in user.items() if k!='password'}
    return jsonify(resp)


@app.route('/api/cart/<int:user_id>', methods=['GET','POST'])
def cart_for_user(user_id):
    carts = read_carts()
    if request.method=='GET':
        return jsonify({'cart': carts.get(str(user_id), [])})
    # POST - replace cart for user
    data = request.get_json() or {}
    cart = data.get('cart')
    if cart is None:
        return jsonify({'error':'cart required'}), 400
    carts[str(user_id)] = cart
    write_carts(carts)
    return jsonify({'ok': True})

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_root(path):
    # Redirect root to /eventapp/
    return redirect('/eventapp/')

@app.route('/eventapp/', defaults={'path': ''})
@app.route('/eventapp/<path:path>')
def serve_frontend(path):
    # If the requested file exists in this folder, serve it; otherwise serve index.html
    target = os.path.join(CWD, path)
    if path and os.path.exists(target) and os.path.isfile(target):
        return app.send_static_file(path)
    return app.send_static_file('index.html')

if __name__ == '__main__':
    # Open browser after a short delay to ensure server is ready
    def open_browser():
        import time
        time.sleep(1.5)
        webbrowser.open('http://127.0.0.1:5500/eventapp/')
    
    thread = threading.Thread(target=open_browser, daemon=True)
    thread.start()
    
    # Run the API + static server on port 5500 for Live Server compatibility
    app.run(host='0.0.0.0', port=5500, debug=True)
