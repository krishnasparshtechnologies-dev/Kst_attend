import cv2
import numpy as np
from typing import Tuple
import face_recognition

class LivenessDetectionService:
    def __init__(self):
        self.eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')
        self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    
    def detect_blink(self, image: np.ndarray) -> bool:
        gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
        faces = self.face_cascade.detectMultiScale(gray, 1.3, 5)
        
        if len(faces) == 0:
            return False
        
        for (x, y, w, h) in faces:
            roi_gray = gray[y:y+h, x:x+w]
            eyes = self.eye_cascade.detectMultiScale(roi_gray)
            if len(eyes) >= 2:
                return True
        
        return False
    
    def detect_movement(self, image: np.ndarray) -> bool:
        face_landmarks = face_recognition.face_landmarks(image)
        
        if len(face_landmarks) == 0:
            return False
        
        nose_tip = face_landmarks[0].get('nose_tip', [])
        if len(nose_tip) > 0:
            return True
        
        return False
    
    def check_liveness(self, image: np.ndarray) -> Tuple[bool, bool, bool, float]:
        blink_detected = self.detect_blink(image)
        movement_detected = self.detect_movement(image)
        
        is_live = blink_detected or movement_detected
        
        confidence = 0.0
        if blink_detected and movement_detected:
            confidence = 0.95
        elif blink_detected or movement_detected:
            confidence = 0.70
        else:
            confidence = 0.30
        
        return is_live, blink_detected, movement_detected, confidence

liveness_detection_service = LivenessDetectionService()
