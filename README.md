# Rupiah Currency Vision AI — Real-Time Banknote Detection & Total Counter

![Rupiah Currency Vision AI Banner](static/banner.png)

[![CI](https://github.com/johanpaska/rupiah-currency-vision/actions/workflows/ci.yml/badge.svg)](https://github.com/johanpaska/rupiah-currency-vision/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi&logoColor=white)
![Ultralytics YOLO](https://img.shields.io/badge/YOLO-Ultralytics-00FFFF)
![WebRTC](https://img.shields.io/badge/Frontend-WebRTC%20%2B%20HTML5%20Canvas-FF6F00)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

An open-source, **ready-to-use** real-time **Indonesian Rupiah (IDR) banknote detection and automatic cash-counting web application** powered by **Ultralytics YOLO**, **FastAPI**, and **WebRTC + HTML5 Canvas**.

Point any laptop or external USB webcam at one or multiple banknotes — the app draws real-time bounding boxes, identifies each denomination, and instantly calculates the **total Rupiah amount** in the browser or via REST API.

---

## Key Features

- **Ready to Run Out-of-the-Box** — Includes the pre-trained lightweight YOLO weights (`model/my_model.pt`, **5.21 MB**) so you can start detecting banknotes immediately after `pip install`.
- **Real-Time Browser Webcam & Canvas Overlay** — Streams live video via WebRTC with multi-camera switching (`Pilih Kamera`) and draws bounding boxes + labels smoothly on an HTML5 `<canvas>` overlay.
- **Automatic Denomination Parsing & Cash Totaling** — Detects multiple banknotes in a single frame, extracts the numeric denomination from each YOLO label (`extract_nominal`), displays a live item-by-item breakdown, and sums the total value (`Rp ...`).
- **FastAPI REST API + Interactive Swagger Docs** — Exposes `POST /detect` for programmatic integration with mobile apps, kiosks, or POS systems, complete with auto-generated OpenAPI docs at `/docs`.
- **Easy to Adapt to Any Currency** — Swap `model/my_model.pt` with your own YOLO weights (any label format containing digits like `2000`, `Rp 50000`, `USD_20`, or `uang_10000`) and the denomination parser works automatically.

---

## Architecture

```mermaid
flowchart LR
    CAM["Browser WebRTC Webcam<br/>+ Camera Selector"] -->|"Capture Frame (JPEG)"| API["FastAPI Backend<br/>POST /detect"]
    API --> YOLO["Ultralytics YOLO<br/>model/my_model.pt (imgsz=640)"]
    YOLO --> SUM["Nominal Parser &<br/>Total Rupiah Counter"]
    SUM -->|"JSON: boxes, labels,<br/>confidence, total_amount"| UI["HTML5 Canvas Overlay<br/>+ Live Breakdown Panel"]
```

---

## Quick Start (Ready in 3 Commands)

### 1. Clone & Create Virtual Environment

```bash
git clone https://github.com/johanpaska/rupiah-currency-vision.git
cd rupiah-currency-vision

# Windows (PowerShell)
python -m venv venv
.\venv\Scripts\Activate.ps1

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Start the FastAPI Server

```bash
uvicorn main:app --reload
```

- **Web App UI:** Open `http://127.0.0.1:8000` and allow webcam access.
- **Interactive API Docs (Swagger UI):** Open `http://127.0.0.1:8000/docs`.

---

## REST API Usage

### `POST /detect`

Upload an image (`multipart/form-data` with field `file`) to detect banknotes and compute the total amount.

#### cURL Example

```bash
curl -X POST "http://127.0.0.1:8000/detect" \
  -F "file=@sample_rupiah.jpg"
```

#### Python Example

```python
import requests

with open("sample_rupiah.jpg", "rb") as f:
    response = requests.post("http://127.0.0.1:8000/detect", files={"file": f})

print(response.json())
```

#### Example JSON Response

```json
{
  "status": "success",
  "total_amount": 17000,
  "detected_count": 3,
  "detections": [
    {
      "box": [112.4, 85.1, 310.8, 220.6],
      "label": "uang_10000",
      "confidence": 94.2,
      "nominal": 10000
    },
    {
      "box": [325.0, 90.3, 512.7, 224.9],
      "label": "uang_5000",
      "confidence": 91.8,
      "nominal": 5000
    },
    {
      "box": [180.2, 240.0, 368.5, 372.4],
      "label": "uang_2000",
      "confidence": 89.5,
      "nominal": 2000
    }
  ]
}
```

---

## Project Structure

```text
rupiah-currency-vision/
├── main.py                 # FastAPI app, YOLO inference & /detect REST endpoint
├── model/
│   └── my_model.pt         # Pre-trained YOLO banknote detection model (5.21 MB)
├── templates/
│   └── index.html          # Real-time webcam UI & live total counter panel
├── static/
│   ├── css/style.css       # Responsive dark-themed UI styling
│   └── js/main.js          # WebRTC capture loop, camera selector & Canvas bounding box renderer
├── requirements.txt        # Python dependencies
└── LICENSE                 # MIT License
```

---

## Customization

- **Use Your Own YOLO Model:** Replace `model/my_model.pt` (or update `MODEL_PATH` in `main.py`).
- **Adjust Detection Sensitivity:** Modify `conf=0.5` or `imgsz=640` in `main.py` (`model.predict(...)`) to tune precision vs. recall for your lighting environment.

---

## License

This project is open source and available under the [MIT License](LICENSE).
