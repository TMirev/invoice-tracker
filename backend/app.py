
from flask import Flask, jsonify
from flask_cors import CORS

# Create Flask application
app = Flask(__name__)

# Allow communication with the frontend
CORS(app)


# Test endpoint
@app.route("/api/health", methods=["GET"])
def health_check():

    return jsonify({
        "status": "success",
        "message": "InvoiceFlow API is running!"
    }), 200


# Start development server
if __name__ == "__main__":
    app.run(debug=True, port=5000)
