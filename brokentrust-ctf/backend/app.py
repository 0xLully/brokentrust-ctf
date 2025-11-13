# الكود الكامل لـ backend/app.py
from flask import Flask, request, jsonify, send_from_directory
import jwt
import datetime

# تهيئة Flask
# سنقوم بتوجيه Flask للبحث عن الملفات الثابتة (Static Files) في مجلد 'dist'
app = Flask(__name__, static_folder='dist', static_url_path='')

# NOTE: Intentional vulnerabilities for CTF purposes only.
USERS = {
    1: {"id": 1, "username": "admin", "role": "admin", "flag": "CTF{admin-flag-12345}"},
    2: {"id": 2, "username": "alice", "role": "user", "flag": "CTF{decoy-alice-0001}"},
    3: {"id": 3, "username": "bob", "role": "user", "flag": "CTF{decoy-bob-0002}"},
    4: {"id": 4, "username": "charlie", "role": "user", "flag": "CTF{honey-flag-404}"},
}

TRAP_FLAGS = {
    "xss_probe": "CTF{lol_not_xss_try_something_else}",
    "wrong_endpoint": "CTF{catch_me_if_u_can_-_-}"
}

# simple token issuer (HS256)
def issue_token(user_id):
    payload = {
        "user_id": user_id,
        "role": USERS.get(user_id, {}).get("role", "user"),
        "exp": datetime.datetime.utcnow() + datetime.timedelta(minutes=30),
        "iat": datetime.datetime.utcnow()
    }
    token = jwt.encode(payload, "supersecret_hs_key", algorithm="HS256")
    if isinstance(token, bytes):
        token = token.decode()
    return token

@app.route("/", defaults={'path': ''})
@app.route("/<path:path>")
def serve(path):
    # محاولة عرض index.html من مجلد dist إذا كان المسار هو الجذر
    if path == "" or path == "index.html":
        return send_from_directory(app.static_folder, 'index.html')
    # محاولة عرض أي ملف ثابت آخر (مثل JS, CSS) من مجلد dist
    if path and '.' in path:
        return send_from_directory(app.static_folder, path)
    # في حالة مسار غير معروف، نرجع index.html (مطلوب لـ React Router)
    return send_from_directory(app.static_folder, 'index.html')

@app.route("/register", methods=["POST"])
def register():
    data = request.json or {}
    username = data.get("username")
    if not username:
        return jsonify({"error": "username required"}), 400
    new_id = max(USERS.keys()) + 1
    USERS[new_id] = {"id": new_id, "username": username, "role": "user", "flag": f"CTF{{decoy-newuser-{new_id:04d}}}"}
    return jsonify({"id": new_id, "username": username}), 201

@app.route("/login", methods=["POST"])
def login():
    data = request.json or {}
    username = data.get("username")
    for u in USERS.values():
        if u["username"] == username:
            token = issue_token(u["id"])
            return jsonify({"token": token})
    return jsonify({"error": "invalid user"}), 401

# intentionally insecure decode that ignores signature verification
def insecure_decode(token):
    try:
        payload = jwt.decode(token, options={"verify_signature": False})
        return payload
    except Exception:
        return None

# naive probe detection
def detect_probe(req_body, headers):
    body = ""
    try:
        body = req_body.decode() if isinstance(req_body, bytes) else str(req_body)
    except Exception:
        body = str(req_body)
    suspicious_signatures = ["<script", "onerror=", "javascript:", "alert(", "${", "%3Cscript"]
    for s in suspicious_signatures:
        if s in body.lower():
            return "xss_probe"
    ua = headers.get("User-Agent", "").lower()
    if "sqlmap" in ua or "nmap" in ua or "oast" in ua:
        return "probe_tool"
    return None

@app.route("/api/user/<int:uid>", methods=["GET"])
def get_user(uid):
    # نترك هذا المسار كـ /api/user لتمييزه عن ملفات الواجهة الأمامية
    auth = request.headers.get("Authorization", "")
    token = None
    if auth.startswith("Bearer "):
        token = auth.split(" ", 1)[1]
    else:
        return jsonify({
            "error": "missing token",
            "message": "lol it's not xss -_-",
            "hint": "Try logging in and using a token."
        }), 401

    payload = insecure_decode(token)
    if not payload:
        return jsonify({"error": "invalid token", "message": "idor is fun 0-0"}), 401

    probe = detect_probe(request.get_data() or request.args or request.headers)
    if probe == "xss_probe":
        return jsonify({
            "id": uid,
            "username": "???",
            "message": "lol it's not xss -_-",
            "flag": TRAP_FLAGS["xss_probe"]
        }), 200

    requested = USERS.get(uid)
    if not requested:
        return jsonify({
            "error": "user not found",
            "message": "catch me if u can -_-",
            "flag": TRAP_FLAGS["wrong_endpoint"]
        }), 404

    response = {
        "id": requested["id"],
        "username": requested["username"],
        "role": requested["role"]
    }

    if payload.get("user_id") == requested["id"] or payload.get("role") == "admin":
        response["flag"] = requested.get("flag", "")
    else:
        response["note"] = "no permission to see flag"
        if requested["id"] != 1:
            response["flag"] = requested.get("flag")

    return jsonify(response), 200

@app.route('/api/debug/feedback', methods=['POST'])
def debug_feedback():
    probe = detect_probe(request.get_data() or request.json or "")
    if probe:
        return jsonify({
            "ok": False,
            "message": "lol it's not xss -_-",
            "trap": TRAP_FLAGS["xss_probe"]
        }), 200
    return jsonify({"ok": True, "message": "Thanks for your feedback!"}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
