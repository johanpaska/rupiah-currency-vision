import io
import re
from fastapi import FastAPI, File, UploadFile
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from fastapi import Request
from PIL import Image
from ultralytics import YOLO

app = FastAPI(title="Currency Vision Web App")

# 1. Mount Static Files (CSS, JS) dan Templates (HTML)
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# 2. Muat Model YOLO
# Sesuaikan path jika letak file berbeda
MODEL_PATH = "model/my_model.pt"
print("Loading YOLO model...")
model = YOLO(MODEL_PATH)
print("Model loaded successfully!")


def extract_nominal(label: str) -> int:
    """
    Fungsi pembantu untuk mengurai angka nominal dari label YOLO.
    Contoh: '2000' -> 2000, 'Rp 50000' -> 50000, 'uang_10000' -> 10000
    Jika tidak ada angka dalam label, mengembalikan 0.
    """
    numbers = re.findall(r'\d+', label)
    if numbers:
        return int(numbers[0])
    return 0


@app.get("/", response_class=HTMLResponse)
async def serve_ui(request: Request):
    """
    Endpoint utama untuk menampilkan halaman UI web.
    """
    return templates.TemplateResponse("index.html", {"request": request})


@app.post("/detect")
async def detect_currency(file: UploadFile = File(...)):
    """
    Endpoint pemroses gambar dari webcam.
    Menerima frame gambar, menjalankan inferensi YOLO, dan menghitung total nominal.
    """
    try:
        # Read byte data dari upload file
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # Jalankan inferensi YOLO (conf=0.5 -> threshold akurasi 50%)
        # imgsz=640 menjaga pemrosesan tetap cepat dan ringan
        results = model.predict(source=image, conf=0.5, imgsz=640, verbose=False)

        detections = []
        total_amount = 0

        # Iterasi hasil deteksi
        for result in results:
            boxes = result.boxes
            for box in boxes:
                # Ambil koordinat bounding box [x1, y1, x2, y2]
                xyxy = box.xyxy[0].tolist()

                # Ambil tingkat kepercayaan (confidence)
                confidence = float(box.conf[0])

                # Ambil nama kelas/label
                class_id = int(box.cls[0])
                class_name = model.names[class_id]

                # Hitung nilai nominal
                nominal_value = extract_nominal(class_name)
                total_amount += nominal_value

                detections.append({
                    "box": [round(coord, 2) for coord in xyxy],
                    "label": class_name,
                    "confidence": round(confidence * 100, 1),  # Format ke persen (misal 92.5)
                    "nominal": nominal_value
                })

        return JSONResponse(content={
            "status": "success",
            "total_amount": total_amount,
            "detected_count": len(detections),
            "detections": detections
        })

    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": str(e)}
        )
