import io
from PIL import Image
from fastapi.testclient import TestClient

from main import app, extract_nominal

client = TestClient(app)


def test_extract_nominal():
    assert extract_nominal("uang_10000") == 10000
    assert extract_nominal("Rp 50000") == 50000
    assert extract_nominal("2000") == 2000
    assert extract_nominal("unknown_label") == 0


def test_serve_ui():
    response = client.get("/")
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "TOTAL NOMINAL UANG" in response.text


def test_detect_endpoint_returns_valid_schema():
    img = Image.new("RGB", (640, 480), color=(240, 240, 240))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)

    response = client.post(
        "/detect",
        files={"file": ("sample.jpg", buf, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert isinstance(data["total_amount"], int)
    assert isinstance(data["detected_count"], int)
    assert isinstance(data["detections"], list)
    assert data["detected_count"] == len(data["detections"])
