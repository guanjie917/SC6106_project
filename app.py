import os

from flask import Flask, render_template

app = Flask(__name__)


@app.route("/")
def market():
    return render_template("index.html")


@app.route("/mint")
def mint():
    return render_template("mint.html")


@app.route("/my")
def my_nfts():
    return render_template("my.html")


@app.route("/healthz")
def healthz():
    return {"status": "ok"}


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5055"))
    debug = os.environ.get("FLASK_DEBUG") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
