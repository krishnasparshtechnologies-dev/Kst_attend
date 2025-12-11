import requests
import base64
import time
import json
from io import BytesIO
from PIL import Image, ImageDraw
import numpy as np

API_BASE_URL = "http://localhost:3001"
FACE_SERVICE_URL = "http://localhost:8000"

def create_sample_face_image(face_id=1):
    img = Image.new('RGB', (200, 200), color='white')
    draw = ImageDraw.Draw(img)
    
    draw.ellipse([50, 50, 150, 150], fill='beige', outline='black')
    
    draw.ellipse([70, 80, 90, 100], fill='black')
    draw.ellipse([110, 80, 130, 100], fill='black')
    
    draw.arc([75, 110, 125, 140], 0, 180, fill='black', width=2)
    
    draw.text((90, 45), f"User{face_id}", fill='black')
    
    buffer = BytesIO()
    img.save(buffer, format='JPEG')
    img_bytes = buffer.getvalue()
    
    return base64.b64encode(img_bytes).decode('utf-8')

def test_health_check():
    print("Testing health check...")
    response = requests.get(f"{FACE_SERVICE_URL}/health")
    assert response.status_code == 200
    data = response.json()
    print(f"Health status: {data}")
    assert data['status'] in ['healthy', 'degraded']
    print("✓ Health check passed\n")

def test_face_registration():
    print("Testing face registration...")
    
    test_user_id = 1
    face_image = create_sample_face_image(test_user_id)
    
    payload = {
        "userId": test_user_id,
        "image": face_image
    }
    
    response = requests.post(f"{API_BASE_URL}/face/register", json=payload)
    
    if response.status_code == 200:
        data = response.json()
        print(f"Face registered successfully: {data}")
        embedding_id = data['embeddingId']
        print(f"✓ Face registration passed. Embedding ID: {embedding_id}\n")
        return test_user_id, embedding_id
    else:
        print(f"Face registration failed with status {response.status_code}")
        print(f"Response: {response.text}")
        return None, None

def test_face_verification(user_id):
    print("Testing face verification...")
    
    face_image = create_sample_face_image(user_id)
    
    payload = {
        "image": face_image
    }
    
    response = requests.post(f"{API_BASE_URL}/face/verify", json=payload)
    
    if response.status_code == 200:
        data = response.json()
        print(f"Face verification result: {data}")
        
        if data.get('matched'):
            print(f"✓ Face verification passed. User ID: {data['user_id']}\n")
            return True
        else:
            print("✗ Face not matched\n")
            return False
    else:
        print(f"Face verification failed with status {response.status_code}")
        print(f"Response: {response.text}")
        return False

def test_attendance_marking(user_id):
    print("Testing attendance marking via face verification...")
    
    face_image = create_sample_face_image(user_id)
    
    payload = {
        "image": face_image,
        "eventType": "ATTENDANCE_IN",
        "location": "Main Office"
    }
    
    response = requests.post(f"{API_BASE_URL}/attendance/verify-and-mark", json=payload)
    
    if response.status_code == 200:
        data = response.json()
        print(f"Attendance marked: {data}")
        
        if 'attendance' in data and 'verification' in data:
            attendance = data['attendance']
            print(f"Attendance ID: {attendance['id']}")
            print(f"Event Type: {attendance['eventType']}")
            print(f"Timestamp: {attendance['timestamp']}")
            print(f"✓ Attendance marking passed\n")
            return attendance['id']
        else:
            print("✗ Attendance marking failed: Invalid response structure\n")
            return None
    else:
        print(f"Attendance marking failed with status {response.status_code}")
        print(f"Response: {response.text}")
        return None

def test_get_attendance(attendance_id):
    print("Testing attendance retrieval...")
    
    response = requests.get(f"{API_BASE_URL}/attendance/{attendance_id}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Retrieved attendance: {data}")
        print(f"✓ Attendance retrieval passed\n")
        return True
    else:
        print(f"Attendance retrieval failed with status {response.status_code}")
        print(f"Response: {response.text}")
        return False

def test_user_attendance_stats(user_id):
    print("Testing user attendance statistics...")
    
    response = requests.get(f"{API_BASE_URL}/attendance/user/{user_id}/stats")
    
    if response.status_code == 200:
        data = response.json()
        print(f"User attendance stats: {data}")
        print(f"Total events: {data['totalEvents']}")
        print(f"✓ User statistics passed\n")
        return True
    else:
        print(f"User statistics failed with status {response.status_code}")
        print(f"Response: {response.text}")
        return False

def run_integration_test():
    print("=" * 60)
    print("FACE ATTENDANCE INTEGRATION TEST")
    print("=" * 60 + "\n")
    
    print("Waiting for services to be ready...")
    time.sleep(2)
    
    try:
        test_health_check()
        
        user_id, embedding_id = test_face_registration()
        if not user_id:
            print("✗ Integration test failed at face registration")
            return False
        
        time.sleep(1)
        
        verification_success = test_face_verification(user_id)
        if not verification_success:
            print("✗ Integration test failed at face verification")
            return False
        
        time.sleep(1)
        
        attendance_id = test_attendance_marking(user_id)
        if not attendance_id:
            print("✗ Integration test failed at attendance marking")
            return False
        
        time.sleep(1)
        
        get_success = test_get_attendance(attendance_id)
        if not get_success:
            print("✗ Integration test failed at attendance retrieval")
            return False
        
        stats_success = test_user_attendance_stats(user_id)
        if not stats_success:
            print("✗ Integration test failed at user statistics")
            return False
        
        print("=" * 60)
        print("✓ ALL INTEGRATION TESTS PASSED!")
        print("=" * 60)
        return True
        
    except Exception as e:
        print(f"\n✗ Integration test failed with error: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = run_integration_test()
    exit(0 if success else 1)
