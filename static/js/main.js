document.addEventListener("DOMContentLoaded", () => {
    const webcamElement = document.getElementById("webcam");
    const canvasElement = document.getElementById("overlay");
    const ctx = canvasElement.getContext("2d");
    const cameraSelect = document.getElementById("cameraSelect");
    const totalAmountEl = document.getElementById("totalAmount");
    const detectedCountEl = document.getElementById("detectedCount");
    const detectionListEl = document.getElementById("detectionList");
    const statusBadge = document.getElementById("statusBadge");

    let isProcessing = false;

    // Formatter Mata Uang Rupiah
    const rupiahFormatter = new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    });

    // 1. Dapatkan Daftar Kamera (USB Webcam Logitech & Internal)
    async function getCameras() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');

            cameraSelect.innerHTML = '';
            videoDevices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.text = device.label || `Kamera ${index + 1}`;
                cameraSelect.appendChild(option);
            });

            if (videoDevices.length > 0) {
                startWebcam(videoDevices[0].deviceId);
            }
        } catch (err) {
            console.error("Gagal mendapatkan perangkat kamera:", err);
            statusBadge.innerText = "Error: Kamera tidak ditemukan";
            statusBadge.style.backgroundColor = "#ef4444";
        }
    }

    // 2. Jalankan Stream Webcam
    async function startWebcam(deviceId) {
        if (window.stream) {
            window.stream.getTracks().forEach(track => track.stop());
        }

        const constraints = {
            video: {
                deviceId: deviceId ? { exact: deviceId } : undefined,
                width: { ideal: 640 },
                height: { ideal: 480 }
            }
        };

        try {
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            window.stream = stream;
            webcamElement.srcObject = stream;

            webcamElement.onloadedmetadata = () => {
                // Samakan ukuran canvas overlay dengan video webcam
                canvasElement.width = webcamElement.videoWidth;
                canvasElement.height = webcamElement.videoHeight;
                statusBadge.innerText = "Status: Live";
                statusBadge.style.backgroundColor = "#10b981";

                // Mulai siklus deteksi
                processFrameLoop();
            };
        } catch (err) {
            console.error("Gagal mengakses webcam:", err);
            statusBadge.innerText = "Akses Kamera Ditolak";
            statusBadge.style.backgroundColor = "#ef4444";
        }
    }

    // Switch kamera ketika opsi dropdown diubah
    cameraSelect.addEventListener('change', () => {
        startWebcam(cameraSelect.value);
    });

    // 3. Kirim Frame ke Backend (Non-blocking Loop)
    async function processFrameLoop() {
        if (!isProcessing && webcamElement.readyState === 4) {
            isProcessing = true;
            await sendFrameToBackend();
            isProcessing = false;
        }
        // Kirim frame berikutnya setelah jeda singkat (~66ms = ~15 FPS)
        setTimeout(processFrameLoop, 66);
    }

    async function sendFrameToBackend() {
        // Buat canvas memori sementara untuk capture snapshot resolusi 640x480
        const captureCanvas = document.createElement("canvas");
        captureCanvas.width = canvasElement.width;
        captureCanvas.height = canvasElement.height;
        const captureCtx = captureCanvas.getContext("2d");
        captureCtx.drawImage(webcamElement, 0, 0, captureCanvas.width, captureCanvas.height);

        // Convert gambar ke format Blob (JPEG ringan)
        captureCanvas.toBlob(async (blob) => {
            if (!blob) return;

            const formData = new FormData();
            formData.append("file", blob, "frame.jpg");

            try {
                const response = await fetch("/detect", {
                    method: "POST",
                    body: formData
                });

                if (response.ok) {
                    const data = await response.json();
                    updateUI(data);
                }
            } catch (err) {
                console.error("Error mengirim frame ke backend:", err);
            }
        }, "image/jpeg", 0.7); // Quality 70% agar payload upload ringan
    }

    // 4. Update Tampilan Bounding Box & Statistik Uang
    function updateUI(data) {
        // Clear canvas overlay sebelumnya
        ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

        // Update Total Uang & Jumlah
        totalAmountEl.innerText = rupiahFormatter.format(data.total_amount);
        detectedCountEl.innerText = data.detected_count;

        // Reset & isi ulang daftar rincian
        detectionListEl.innerHTML = '';

        if (data.detections.length === 0) {
            detectionListEl.innerHTML = '<li class="empty-state">Belum ada mata uang terdeteksi</li>';
            return;
        }

        // Gambar Bounding Box di Canvas & isi Rincian List
        data.detections.forEach(item => {
            const [x1, y1, x2, y2] = item.box;
            const width = x2 - x1;
            const height = y2 - y1;

            // --- A. Gambar Kotak (Bounding Box) ---
            ctx.strokeStyle = "#10b981"; // Warna hijau
            ctx.lineWidth = 3;
            ctx.strokeRect(x1, y1, width, height);

            // Background Label Kotak
            ctx.fillStyle = "#10b981";
            const text = `${item.label} (${item.confidence}%)`;
            ctx.font = "bold 14px sans-serif";
            const textWidth = ctx.measureText(text).width;
            ctx.fillRect(x1, y1 > 25 ? y1 - 25 : y1, textWidth + 10, 25);

            // Teks Label Kotak
            ctx.fillStyle = "#ffffff";
            ctx.fillText(text, x1 + 5, y1 > 25 ? y1 - 7 : y1 + 17);

            // --- B. Tambah ke Daftar Rincian Kanan ---
            const li = document.createElement("li");
            li.className = "detection-item";
            li.innerHTML = `
                <div>
                    <span class="label">${item.label}</span>
                </div>
                <span class="confidence">${item.confidence}%</span>
            `;
            detectionListEl.appendChild(li);
        });
    }

    // Inisialisasi
    getCameras();
});
