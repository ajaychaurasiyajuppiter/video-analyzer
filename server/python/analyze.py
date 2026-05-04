import cv2
import numpy as np
import sys
import json

try:
    import mediapipe as mp
    has_mediapipe = hasattr(mp, "solutions")
except Exception:
    mp = None
    has_mediapipe = False

try:
    video_path = sys.argv[1]

    cap = cv2.VideoCapture(video_path)

    if not cap.isOpened():
        print(json.dumps({"error": "Cannot open video"}))
        sys.exit(1)

    # =====================
    # BASIC VIDEO METADATA
    # =====================
    width = cap.get(cv2.CAP_PROP_FRAME_WIDTH)
    height = cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
    fps = cap.get(cv2.CAP_PROP_FPS)

    # =====================
    # INIT VARIABLES
    # =====================
    sharpness_vals = []
    brightness_vals = []
    contrast_vals = []
    saturation_vals = []
    motion_vals = []
    blur_scores = []

    prev_frame = None
    prev_gray = None

    # MediaPipe setup
    hands = None
    if has_mediapipe:
        try:
            mp_hands = mp.solutions.hands
            hands = mp_hands.Hands()
        except Exception:
            hands = None

    hand_positions = []
    hand_confidences = []

    frame_count = 0
    processed_frames = 0
    MAX_FRAMES = 120
    FRAME_STEP = 3

    # =====================
    # PROCESS VIDEO
    # =====================
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_count += 1
        if frame_count > MAX_FRAMES * FRAME_STEP:
            break

        if (frame_count - 1) % FRAME_STEP != 0:
            continue

        processed_frames += 1

        # Convert to different color spaces
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

        # ---- Enhanced Sharpness Analysis ----
        # Laplacian variance (edge detection)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()

        # Sobel edge detection for additional sharpness measure
        sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
        sobel_magnitude = np.sqrt(sobelx**2 + sobely**2)
        sobel_mean = np.mean(sobel_magnitude)

        # Combined sharpness score
        sharpness = (laplacian_var * 0.7) + (sobel_mean * 0.3)
        sharpness_vals.append(sharpness)

        # ---- Enhanced Brightness Analysis ----
        # Use histogram analysis for better exposure assessment
        hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
        hist = hist.flatten()

        # Calculate percentage of pixels in different brightness ranges
        dark_pixels = np.sum(hist[:64]) / np.sum(hist)  # < 25% brightness
        bright_pixels = np.sum(hist[192:]) / np.sum(hist)  # > 75% brightness
        mid_pixels = np.sum(hist[64:192]) / np.sum(hist)  # 25-75% brightness

        # Ideal exposure has balanced distribution
        exposure_balance = 1 - abs(mid_pixels - 0.6) - (dark_pixels * 0.5) - (bright_pixels * 0.5)
        brightness_score = max(0, min(100, exposure_balance * 100))
        brightness_vals.append(brightness_score)

        # ---- Contrast Analysis ----
        # RMS contrast (Michelson contrast)
        min_val = np.min(gray)
        max_val = np.max(gray)
        if max_val > min_val:
            contrast = (max_val - min_val) / (max_val + min_val)
        else:
            contrast = 0
        contrast_vals.append(contrast * 100)  # Convert to percentage

        # ---- Saturation Analysis ----
        saturation = np.mean(hsv[:, :, 1])  # Mean saturation channel
        saturation_vals.append(saturation)

        # ---- Enhanced Stability Analysis ----
        if prev_gray is not None:
            # Optical flow for better motion estimation
            flow = cv2.calcOpticalFlowFarneback(prev_gray, gray, None, 0.5, 3, 15, 3, 5, 1.2, 0)

            # Calculate motion magnitude
            mag, _ = cv2.cartToPolar(flow[..., 0], flow[..., 1])
            motion_magnitude = np.mean(mag)

            # Also calculate simple frame difference as backup
            diff = cv2.absdiff(prev_gray, gray)
            frame_diff = np.mean(diff)

            # Combine optical flow and frame difference
            stability_score = max(0, 100 - (motion_magnitude * 50 + frame_diff * 0.5))
            motion_vals.append(stability_score)
        else:
            motion_vals.append(100)  # First frame is perfectly stable

        prev_gray = gray

        # ---- Blur Detection ----
        # FFT-based blur detection
        try:
            f = np.fft.fft2(gray)
            fshift = np.fft.fftshift(f)
            magnitude_spectrum = 20*np.log(np.abs(fshift))

            # High frequency content indicates sharpness
            rows, cols = gray.shape
            crow, ccol = rows//2, cols//2
            mask = np.zeros((rows, cols), np.uint8)
            cv2.circle(mask, (ccol, crow), min(rows, cols)//4, 1, -1)

            high_freq_energy = np.sum(np.abs(fshift * mask))
            total_energy = np.sum(np.abs(fshift))

            if total_energy > 0:
                blur_ratio = high_freq_energy / total_energy
                blur_scores.append(blur_ratio * 100)
            else:
                blur_scores.append(0)
        except:
            blur_scores.append(50)  # Default if FFT fails

        # ---- Enhanced Hand Detection ----
        if hands is not None:
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            result = hands.process(rgb)

            if result and getattr(result, "multi_hand_landmarks", None):
                for hand_landmarks in result.multi_hand_landmarks:
                    # Get wrist position
                    x = hand_landmarks.landmark[0].x
                    y = hand_landmarks.landmark[0].y

                    # Calculate confidence (average landmark visibility)
                    confidences = [lm.visibility if hasattr(lm, 'visibility') else 0.5
                                 for lm in hand_landmarks.landmark]
                    confidence = np.mean(confidences)

                    hand_positions.append((x, y))
                    hand_confidences.append(confidence)

    cap.release()

    # =====================
    # CALCULATIONS
    # =====================

    # Enhanced Sharpness Score (combine multiple methods)
    avg_sharpness = np.mean(sharpness_vals) if sharpness_vals else 0
    avg_blur = np.mean(blur_scores) if blur_scores else 50

    # Normalize sharpness (higher values = sharper)
    sharpness_score = min(max(avg_sharpness / 500, 0) * 100, 100)

    # Use blur score as additional factor
    blur_penalty = max(0, 100 - avg_blur)
    final_sharpness = (sharpness_score * 0.7) + (blur_penalty * 0.3)

    # Brightness Score (already calculated per frame)
    avg_brightness_score = np.mean(brightness_vals) if brightness_vals else 50

    # Contrast Score
    avg_contrast = np.mean(contrast_vals) if contrast_vals else 0
    contrast_score = min(avg_contrast, 100)  # Contrast as percentage

    # Saturation Score
    avg_saturation = np.mean(saturation_vals) if saturation_vals else 0
    saturation_score = min(avg_saturation * 2.5, 100)  # Scale saturation to 0-100

    # Stability Score (already calculated per frame)
    avg_stability = np.mean(motion_vals) if motion_vals else 100

    # =====================
    # HAND ANALYSIS
    # =====================
    # Enhanced hand speed calculation with confidence weighting
    speed_vals = []
    weighted_positions = []

    if hand_positions:
        # Weight positions by confidence
        for i, (pos, conf) in enumerate(zip(hand_positions, hand_confidences)):
            weighted_positions.append((pos[0], pos[1], conf))

        # Calculate speeds with confidence weighting
        for i in range(1, len(weighted_positions)):
            x1, y1, c1 = weighted_positions[i - 1]
            x2, y2, c2 = weighted_positions[i]

            dist = np.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
            # Weight speed by average confidence
            weighted_speed = dist * ((c1 + c2) / 2)
            speed_vals.append(weighted_speed)

    avg_speed = np.mean(speed_vals) if speed_vals else 0
    # More sophisticated hand speed scoring
    hand_speed_score = max(0, 100 - avg_speed * 200)  # Adjusted scaling

    # Enhanced position scoring with confidence
    center_count = 0
    total_weight = 0

    for x, y, conf in weighted_positions:
        if 0.25 < x < 0.75 and 0.25 < y < 0.75:  # More generous center region
            center_count += conf
        total_weight += conf

    position_score = (center_count / max(total_weight, 1)) * 100 if weighted_positions else 0

    # =====================
    # QUALITY CHECK
    # =====================
    quality_score = 100
    is_1080p = width == 1920 and height == 1080

    if not is_1080p:
        quality_score -= 25  # Reduced penalty

    if fps < 24:  # More lenient FPS requirement
        quality_score -= 15

    # Penalize for poor contrast
    if contrast_score < 30:
        quality_score -= 10

    # Penalize for low saturation
    if saturation_score < 40:
        quality_score -= 10

    # =====================
    # FINAL SCORE
    # =====================
    final_score = (
        final_sharpness * 0.20 +      # Increased weight for sharpness
        avg_brightness_score * 0.15 + # Brightness
        contrast_score * 0.10 +       # New contrast metric
        saturation_score * 0.08 +     # New saturation metric
        avg_stability * 0.15 +        # Stability
        hand_speed_score * 0.12 +     # Hand speed
        position_score * 0.10 +       # Position
        quality_score * 0.10          # Technical quality
    )

    # =====================
    # ISSUES & SUGGESTIONS
    # =====================
    issues = []
    suggestions = []

    if final_sharpness < 50:
        issues.append("Video appears blurry or out of focus")
        suggestions.append("Use better camera focus or stabilize the camera")

    if avg_brightness_score < 50:
        issues.append("Poor exposure/brightness")
        suggestions.append("Adjust lighting or camera exposure settings")

    if contrast_score < 40:
        issues.append("Low contrast")
        suggestions.append("Increase lighting contrast or adjust camera settings")

    if saturation_score < 50:
        issues.append("Low color saturation")
        suggestions.append("Use more vibrant lighting or adjust white balance")

    if avg_stability < 50:
        issues.append("Camera movement detected")
        suggestions.append("Use a tripod or stabilize the camera")

    if hand_speed_score < 50:
        issues.append("Hand movements are too fast")
        suggestions.append("Slow down hand movements for better tracking")

    if position_score < 50:
        issues.append("Hands not positioned well in frame")
        suggestions.append("Keep hands centered and visible in the frame")

    if quality_score < 80:
        if not is_1080p:
            issues.append("Not 1080p resolution")
            suggestions.append("Record in 1080p (1920x1080) for best quality")
        if fps < 24:
            issues.append("Low frame rate")
            suggestions.append("Record at 24fps or higher for smooth playback")

    # =====================
    # OUTPUT JSON
    # =====================
    result = {
        "sharpness": round(final_sharpness, 2),
        "brightness": round(avg_brightness_score, 2),
        "contrast": round(contrast_score, 2),
        "saturation": round(saturation_score, 2),
        "stability": round(avg_stability, 2),
        "handSpeed": round(hand_speed_score, 2),
        "position": round(position_score, 2),
        "quality": int(quality_score),
        "is1080p": bool(is_1080p),
        "fps": round(fps, 2),
        "score": round(final_score, 2),
        "issues": issues,
        "suggestions": suggestions
    }

    # Convert NumPy scalar types to native Python values before JSON serialization
    def normalize_value(value):
        if isinstance(value, np.generic):
            return value.item()
        return value

    result = {key: normalize_value(val) for key, val in result.items()}

    print(json.dumps(result))
except Exception as e:
    print(json.dumps({"error": str(e)}))
    sys.exit(1)
