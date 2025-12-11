# Integration Points & External Services

## Overview

This document describes all integration points with external services, including camera feeds, liveness detection, notification channels, HRMS systems, and third-party APIs.

## Face Recognition Integration

### Camera Feed Integration

#### Web Camera Access

**Browser API: MediaDevices.getUserMedia()**

```typescript
async function getCameraStream(): Promise<MediaStream> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'user', // Front camera
        frameRate: { ideal: 30 }
      },
      audio: false
    });
    return stream;
  } catch (error) {
    handleCameraError(error);
  }
}

async function captureFrame(stream: MediaStream): Promise<Blob> {
  const video = document.createElement('video');
  video.srcObject = stream;
  await video.play();
  
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);
  
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
  });
}
```

#### Mobile Camera Integration

**React Native Camera:**

```typescript
import { Camera } from 'react-native-camera';

function AttendanceCamera() {
  const cameraRef = useRef<Camera>(null);
  
  const takePicture = async () => {
    if (cameraRef.current) {
      const options = {
        quality: 0.9,
        base64: true,
        orientation: 'portrait'
      };
      const data = await cameraRef.current.takePictureAsync(options);
      return data;
    }
  };
  
  return (
    <Camera
      ref={cameraRef}
      type={Camera.Constants.Type.front}
      captureAudio={false}
    />
  );
}
```

#### IP Camera Integration (RTSP/ONVIF)

**For office deployments with fixed cameras:**

```python
import cv2
import onvif
from onvif import ONVIFCamera

class IPCameraClient:
    def __init__(self, ip: str, port: int, username: str, password: str):
        self.camera = ONVIFCamera(ip, port, username, password)
        self.media_service = self.camera.create_media_service()
        
    def get_stream_uri(self) -> str:
        """Get RTSP stream URI"""
        profiles = self.media_service.GetProfiles()
        token = profiles[0].token
        
        stream_setup = {
            'Stream': 'RTP-Unicast',
            'Transport': {'Protocol': 'RTSP'}
        }
        
        uri = self.media_service.GetStreamUri({
            'StreamSetup': stream_setup,
            'ProfileToken': token
        })
        
        return uri.Uri
    
    def capture_frame(self) -> bytes:
        """Capture a single frame from stream"""
        stream_uri = self.get_stream_uri()
        cap = cv2.VideoCapture(stream_uri)
        
        ret, frame = cap.read()
        if ret:
            _, buffer = cv2.imencode('.jpg', frame)
            cap.release()
            return buffer.tobytes()
        
        cap.release()
        raise Exception("Failed to capture frame")

# Usage
camera = IPCameraClient('192.168.1.100', 80, 'admin', 'password')
frame = camera.capture_frame()
```

### Liveness Detection Integration

#### Passive Liveness Detection

**Implementation using TensorFlow.js (Client-side):**

```typescript
import * as tf from '@tensorflow/tfjs';

async function passiveLivenessCheck(imageData: ImageData): Promise<number> {
  // Load pre-trained model
  const model = await tf.loadLayersModel('/models/liveness-detector/model.json');
  
  // Preprocess image
  const tensor = tf.browser.fromPixels(imageData)
    .resizeBilinear([224, 224])
    .expandDims(0)
    .toFloat()
    .div(255.0);
  
  // Predict
  const prediction = await model.predict(tensor) as tf.Tensor;
  const score = await prediction.data();
  
  // Clean up
  tensor.dispose();
  prediction.dispose();
  
  return score[0]; // Returns probability of being a live face (0-1)
}
```

#### Active Liveness Detection

**Challenge-response mechanism:**

```typescript
interface LivenessChallenge {
  type: 'blink' | 'smile' | 'turn_head' | 'nod';
  duration: number;
}

async function activeLivenessCheck(
  stream: MediaStream,
  challenge: LivenessChallenge
): Promise<boolean> {
  const frames: ImageData[] = [];
  const duration = challenge.duration;
  const interval = 100; // Capture every 100ms
  
  // Capture frames during challenge
  for (let i = 0; i < duration / interval; i++) {
    const frame = await captureFrameFromStream(stream);
    frames.push(frame);
    await sleep(interval);
  }
  
  // Analyze frames for challenge completion
  const result = await analyzeChallengeResponse(frames, challenge);
  return result.passed;
}

async function analyzeChallengeResponse(
  frames: ImageData[],
  challenge: LivenessChallenge
): Promise<{ passed: boolean; confidence: number }> {
  switch (challenge.type) {
    case 'blink':
      return detectBlinking(frames);
    case 'smile':
      return detectSmiling(frames);
    case 'turn_head':
      return detectHeadTurn(frames);
    case 'nod':
      return detectNodding(frames);
  }
}
```

### Face Recognition Service API

**Internal API for face operations:**

```python
# Face Service (Python FastAPI)

from fastapi import FastAPI, UploadFile, File
from pydantic import BaseModel
import face_recognition
import numpy as np

app = FastAPI()

class FaceEnrollmentRequest(BaseModel):
    user_id: str
    image: UploadFile

class FaceVerificationRequest(BaseModel):
    user_id: str
    image: UploadFile
    liveness_score: float

@app.post("/api/v1/face/enroll")
async def enroll_face(request: FaceEnrollmentRequest):
    """Enroll a new face for a user"""
    # Load image
    image = face_recognition.load_image_file(request.image.file)
    
    # Detect faces
    face_locations = face_recognition.face_locations(image)
    if len(face_locations) == 0:
        return {"error": "No face detected"}
    if len(face_locations) > 1:
        return {"error": "Multiple faces detected"}
    
    # Calculate face encoding
    face_encodings = face_recognition.face_encodings(image, face_locations)
    encoding = face_encodings[0]
    
    # Calculate quality score
    quality_score = calculate_face_quality(image, face_locations[0])
    
    if quality_score < 0.7:
        return {"error": "Face quality too low"}
    
    # Store encoding in database
    face_id = await store_face_encoding(
        user_id=request.user_id,
        encoding=encoding.tolist(),
        quality_score=quality_score
    )
    
    return {
        "face_id": face_id,
        "quality_score": quality_score,
        "encoding_dimensions": len(encoding)
    }

@app.post("/api/v1/face/verify")
async def verify_face(request: FaceVerificationRequest):
    """Verify a face against enrolled faces"""
    # Check liveness score
    if request.liveness_score < 0.85:
        return {"verified": False, "reason": "Liveness check failed"}
    
    # Load image and extract encoding
    image = face_recognition.load_image_file(request.image.file)
    face_locations = face_recognition.face_locations(image)
    
    if len(face_locations) == 0:
        return {"verified": False, "reason": "No face detected"}
    
    face_encodings = face_recognition.face_encodings(image, face_locations)
    captured_encoding = face_encodings[0]
    
    # Get enrolled faces for user
    enrolled_faces = await get_user_face_encodings(request.user_id)
    
    # Compare with enrolled faces
    matches = face_recognition.compare_faces(
        enrolled_faces,
        captured_encoding,
        tolerance=0.6  # Stricter than default 0.6
    )
    
    if any(matches):
        # Calculate similarity score
        distances = face_recognition.face_distance(enrolled_faces, captured_encoding)
        best_match_index = np.argmin(distances)
        similarity_score = 1 - distances[best_match_index]
        
        return {
            "verified": True,
            "similarity_score": float(similarity_score),
            "face_id": enrolled_faces[best_match_index]['id']
        }
    else:
        return {"verified": False, "reason": "Face does not match"}

def calculate_face_quality(image, face_location):
    """Calculate face quality based on various factors"""
    top, right, bottom, left = face_location
    face_img = image[top:bottom, left:right]
    
    # Check face size
    face_size = (bottom - top) * (right - left)
    if face_size < 10000:  # Too small
        return 0.0
    
    # Check brightness
    brightness = np.mean(face_img)
    if brightness < 50 or brightness > 200:
        return 0.5
    
    # Check sharpness (using Laplacian variance)
    gray = cv2.cvtColor(face_img, cv2.COLOR_RGB2GRAY)
    sharpness = cv2.Laplacian(gray, cv2.CV_64F).var()
    if sharpness < 100:  # Blurry
        return 0.6
    
    # Check pose (frontality)
    # ... additional checks
    
    return min(1.0, (sharpness / 500) * (brightness / 150))
```

## Notification Integrations

### Email Integration

#### SMTP Configuration (SendGrid/AWS SES)

```typescript
import nodemailer from 'nodemailer';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

class EmailService {
  private transporter: nodemailer.Transporter;
  private sesClient: SESClient;
  
  constructor() {
    // Option 1: SMTP (SendGrid)
    this.transporter = nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY
      }
    });
    
    // Option 2: AWS SES
    this.sesClient = new SESClient({ region: 'us-east-1' });
  }
  
  async sendEmail(params: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }) {
    try {
      // Using SMTP
      await this.transporter.sendMail({
        from: 'noreply@attendance.example.com',
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text
      });
      
      // Or using AWS SES
      const command = new SendEmailCommand({
        Source: 'noreply@attendance.example.com',
        Destination: { ToAddresses: [params.to] },
        Message: {
          Subject: { Data: params.subject },
          Body: {
            Html: { Data: params.html },
            Text: { Data: params.text || '' }
          }
        }
      });
      
      await this.sesClient.send(command);
    } catch (error) {
      console.error('Email send failed:', error);
      throw error;
    }
  }
}

// Email templates
const emailTemplates = {
  attendanceMarked: (data: { userName: string; time: string }) => ({
    subject: 'Attendance Marked Successfully',
    html: `
      <h2>Hello ${data.userName}</h2>
      <p>Your attendance has been marked successfully at ${data.time}.</p>
      <p>Have a great day!</p>
    `
  }),
  
  leaveApproved: (data: { userName: string; leaveType: string; dates: string }) => ({
    subject: 'Leave Request Approved',
    html: `
      <h2>Hello ${data.userName}</h2>
      <p>Your ${data.leaveType} request for ${data.dates} has been approved.</p>
    `
  })
};
```

### SMS Integration (Twilio)

```typescript
import twilio from 'twilio';

class SMSService {
  private client: twilio.Twilio;
  
  constructor() {
    this.client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
  
  async sendSMS(params: {
    to: string;
    message: string;
  }) {
    try {
      const result = await this.client.messages.create({
        body: params.message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: params.to
      });
      
      return {
        sid: result.sid,
        status: result.status
      };
    } catch (error) {
      console.error('SMS send failed:', error);
      throw error;
    }
  }
  
  async sendBulkSMS(recipients: Array<{ phone: string; message: string }>) {
    const promises = recipients.map(r => this.sendSMS({
      to: r.phone,
      message: r.message
    }));
    
    return Promise.allSettled(promises);
  }
}

// SMS templates
const smsTemplates = {
  attendanceReminder: (userName: string) =>
    `Hi ${userName}, don't forget to mark your attendance today!`,
  
  leaveApproved: (userName: string, dates: string) =>
    `Hi ${userName}, your leave request for ${dates} has been approved.`,
  
  lateArrival: (userName: string, time: string) =>
    `Hi ${userName}, you were marked late at ${time}. Please contact HR if this is incorrect.`
};
```

### Push Notifications

#### Firebase Cloud Messaging (FCM)

```typescript
import admin from 'firebase-admin';

class PushNotificationService {
  private messaging: admin.messaging.Messaging;
  
  constructor() {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY
      })
    });
    
    this.messaging = admin.messaging();
  }
  
  async sendPushNotification(params: {
    token: string;
    title: string;
    body: string;
    data?: Record<string, string>;
  }) {
    const message: admin.messaging.Message = {
      notification: {
        title: params.title,
        body: params.body
      },
      data: params.data,
      token: params.token
    };
    
    try {
      const response = await this.messaging.send(message);
      return { success: true, messageId: response };
    } catch (error) {
      console.error('Push notification failed:', error);
      throw error;
    }
  }
  
  async sendToTopic(params: {
    topic: string;
    title: string;
    body: string;
    data?: Record<string, string>;
  }) {
    const message: admin.messaging.Message = {
      notification: {
        title: params.title,
        body: params.body
      },
      data: params.data,
      topic: params.topic
    };
    
    return await this.messaging.send(message);
  }
  
  async subscribeToTopic(tokens: string[], topic: string) {
    return await this.messaging.subscribeToTopic(tokens, topic);
  }
}
```

### Slack Integration

```typescript
import { WebClient } from '@slack/web-api';

class SlackService {
  private client: WebClient;
  
  constructor() {
    this.client = new WebClient(process.env.SLACK_BOT_TOKEN);
  }
  
  async sendMessage(params: {
    channel: string;
    text: string;
    blocks?: any[];
  }) {
    return await this.client.chat.postMessage({
      channel: params.channel,
      text: params.text,
      blocks: params.blocks
    });
  }
  
  async sendAttendanceAlert(data: {
    userName: string;
    status: string;
    time: string;
  }) {
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Attendance Alert*\n${data.userName} marked ${data.status} at ${data.time}`
        }
      }
    ];
    
    return await this.sendMessage({
      channel: '#attendance-alerts',
      text: `Attendance alert for ${data.userName}`,
      blocks
    });
  }
}
```

### Microsoft Teams Integration

```typescript
import axios from 'axios';

class TeamsService {
  async sendAdaptiveCard(webhookUrl: string, data: any) {
    const card = {
      '@type': 'MessageCard',
      '@context': 'https://schema.org/extensions',
      summary: 'Attendance Notification',
      themeColor: '0078D4',
      title: data.title,
      sections: [
        {
          activityTitle: data.activityTitle,
          activitySubtitle: data.activitySubtitle,
          facts: data.facts,
          text: data.text
        }
      ]
    };
    
    return await axios.post(webhookUrl, card);
  }
  
  async sendAttendanceNotification(webhookUrl: string, data: {
    userName: string;
    status: string;
    time: string;
  }) {
    return await this.sendAdaptiveCard(webhookUrl, {
      title: 'Attendance Marked',
      activityTitle: data.userName,
      activitySubtitle: 'Attendance Update',
      facts: [
        { name: 'Status:', value: data.status },
        { name: 'Time:', value: data.time }
      ],
      text: `${data.userName} has marked attendance.`
    });
  }
}
```

## HRMS Integration

### Generic HRMS API Integration

```typescript
interface HRMSEmployee {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  position: string;
  hireDate: string;
  manager: string;
}

class HRMSIntegration {
  private apiUrl: string;
  private apiKey: string;
  
  constructor(config: { apiUrl: string; apiKey: string }) {
    this.apiUrl = config.apiUrl;
    this.apiKey = config.apiKey;
  }
  
  async syncEmployees(): Promise<HRMSEmployee[]> {
    const response = await axios.get(`${this.apiUrl}/employees`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.data;
  }
  
  async pushAttendanceData(data: {
    employeeId: string;
    date: string;
    checkIn: string;
    checkOut: string;
    status: string;
  }) {
    return await axios.post(`${this.apiUrl}/attendance`, data, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }
  
  async syncLeaveBalance(employeeId: string) {
    const response = await axios.get(
      `${this.apiUrl}/employees/${employeeId}/leave-balance`,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      }
    );
    
    return response.data;
  }
}
```

### SAP Integration

```typescript
class SAPIntegration {
  private sapClient: any;
  
  async syncEmployeeMasterData() {
    // Connect to SAP using RFC or OData
    const employees = await this.sapClient.call('BAPI_EMPLOYEE_GETDATA', {
      // SAP-specific parameters
    });
    
    return employees;
  }
  
  async postAttendanceToSAP(data: any) {
    return await this.sapClient.call('Z_HR_ATTENDANCE_POST', data);
  }
}
```

## Payroll Integration

```typescript
interface PayrollData {
  employeeId: string;
  period: string;
  regularHours: number;
  overtimeHours: number;
  absences: number;
  lateArrivals: number;
}

class PayrollIntegration {
  async exportPayrollData(
    startDate: string,
    endDate: string
  ): Promise<PayrollData[]> {
    // Aggregate attendance data for payroll
    const attendanceData = await db.query(`
      SELECT 
        user_id as employee_id,
        SUM(work_duration_minutes) / 60 as regular_hours,
        SUM(overtime_minutes) / 60 as overtime_hours,
        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absences,
        COUNT(CASE WHEN status = 'late' THEN 1 END) as late_arrivals
      FROM attendance_records
      WHERE check_in_time BETWEEN $1 AND $2
      GROUP BY user_id
    `, [startDate, endDate]);
    
    return attendanceData;
  }
  
  async generatePayrollFile(format: 'csv' | 'json' | 'xml') {
    const data = await this.exportPayrollData(
      '2024-01-01',
      '2024-01-31'
    );
    
    if (format === 'csv') {
      return this.convertToCSV(data);
    } else if (format === 'json') {
      return JSON.stringify(data);
    } else {
      return this.convertToXML(data);
    }
  }
}
```

## Reporting & Export Integration

### PDF Generation (Puppeteer)

```typescript
import puppeteer from 'puppeteer';

class PDFExportService {
  async generateAttendanceReport(data: any): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #4CAF50; color: white; }
          </style>
        </head>
        <body>
          <h1>Attendance Report</h1>
          <p>Period: ${data.period}</p>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Date</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${data.records.map(r => `
                <tr>
                  <td>${r.employeeName}</td>
                  <td>${r.date}</td>
                  <td>${r.checkIn}</td>
                  <td>${r.checkOut}</td>
                  <td>${r.status}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    
    await page.setContent(html);
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '1cm', right: '1cm', bottom: '1cm', left: '1cm' }
    });
    
    await browser.close();
    return pdf;
  }
}
```

### Excel Generation (ExcelJS)

```typescript
import ExcelJS from 'exceljs';

class ExcelExportService {
  async generateAttendanceReport(data: any): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Attendance Report');
    
    // Add headers
    worksheet.columns = [
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Employee Name', key: 'employeeName', width: 25 },
      { header: 'Date', key: 'date', width: 12 },
      { header: 'Check-in', key: 'checkIn', width: 12 },
      { header: 'Check-out', key: 'checkOut', width: 12 },
      { header: 'Work Hours', key: 'workHours', width: 12 },
      { header: 'Status', key: 'status', width: 15 }
    ];
    
    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4CAF50' }
    };
    
    // Add data
    data.records.forEach(record => {
      worksheet.addRow(record);
    });
    
    // Add summary
    worksheet.addRow([]);
    worksheet.addRow(['Summary']);
    worksheet.addRow(['Total Employees:', data.totalEmployees]);
    worksheet.addRow(['Present:', data.presentCount]);
    worksheet.addRow(['Absent:', data.absentCount]);
    
    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as Buffer;
  }
}
```

## Calendar Integration

### Google Calendar

```typescript
import { google } from 'googleapis';

class GoogleCalendarService {
  private calendar: any;
  
  constructor(credentials: any) {
    const auth = new google.auth.OAuth2(
      credentials.clientId,
      credentials.clientSecret,
      credentials.redirectUri
    );
    
    auth.setCredentials(credentials.tokens);
    this.calendar = google.calendar({ version: 'v3', auth });
  }
  
  async createLeaveEvent(data: {
    summary: string;
    start: string;
    end: string;
    description: string;
  }) {
    return await this.calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: data.summary,
        description: data.description,
        start: { date: data.start },
        end: { date: data.end },
        colorId: '11' // Red for leave
      }
    });
  }
}
```

### Outlook Calendar

```typescript
import { Client } from '@microsoft/microsoft-graph-client';

class OutlookCalendarService {
  private client: Client;
  
  constructor(accessToken: string) {
    this.client = Client.init({
      authProvider: (done) => done(null, accessToken)
    });
  }
  
  async createLeaveEvent(data: {
    subject: string;
    start: string;
    end: string;
    body: string;
  }) {
    const event = {
      subject: data.subject,
      body: {
        contentType: 'HTML',
        content: data.body
      },
      start: {
        dateTime: data.start,
        timeZone: 'UTC'
      },
      end: {
        dateTime: data.end,
        timeZone: 'UTC'
      }
    };
    
    return await this.client.api('/me/events').post(event);
  }
}
```

## Webhooks (Outgoing)

```typescript
import crypto from 'crypto';
import axios from 'axios';

class WebhookService {
  async sendWebhook(params: {
    url: string;
    event: string;
    data: any;
    secret: string;
  }) {
    const payload = {
      id: generateId(),
      event: params.event,
      timestamp: new Date().toISOString(),
      data: params.data
    };
    
    const signature = this.generateSignature(
      JSON.stringify(payload),
      params.secret
    );
    
    try {
      await axios.post(params.url, payload, {
        headers: {
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': params.event,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });
    } catch (error) {
      // Log failed webhook for retry
      await this.logFailedWebhook(params.url, payload, error);
    }
  }
  
  private generateSignature(payload: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
  }
  
  private async logFailedWebhook(url: string, payload: any, error: any) {
    // Store in database for retry
    await db.webhookFailures.create({
      url,
      payload,
      error: error.message,
      retryCount: 0,
      nextRetry: new Date(Date.now() + 5 * 60 * 1000) // Retry in 5 minutes
    });
  }
}
```

## Single Sign-On (SSO)

### SAML 2.0

```typescript
import { SAML } from '@node-saml/node-saml';

class SAMLService {
  private saml: SAML;
  
  constructor(config: {
    entryPoint: string;
    issuer: string;
    cert: string;
    callbackUrl: string;
  }) {
    this.saml = new SAML({
      entryPoint: config.entryPoint,
      issuer: config.issuer,
      cert: config.cert,
      callbackUrl: config.callbackUrl
    });
  }
  
  async getLoginUrl(relayState?: string) {
    return await this.saml.getAuthorizeUrlAsync(relayState || '');
  }
  
  async validateResponse(body: any) {
    const result = await this.saml.validatePostResponseAsync(body);
    return {
      userId: result.profile.nameID,
      email: result.profile.email,
      firstName: result.profile.firstName,
      lastName: result.profile.lastName
    };
  }
}
```

### OAuth 2.0 / OpenID Connect

```typescript
import { Issuer, generators } from 'openid-client';

class OIDCService {
  async initialize(discoveryUrl: string) {
    const issuer = await Issuer.discover(discoveryUrl);
    
    const client = new issuer.Client({
      client_id: process.env.OIDC_CLIENT_ID,
      client_secret: process.env.OIDC_CLIENT_SECRET,
      redirect_uris: [process.env.OIDC_REDIRECT_URI],
      response_types: ['code']
    });
    
    return client;
  }
  
  async getAuthorizationUrl(client: any) {
    const codeVerifier = generators.codeVerifier();
    const codeChallenge = generators.codeChallenge(codeVerifier);
    
    const authUrl = client.authorizationUrl({
      scope: 'openid email profile',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    });
    
    return { authUrl, codeVerifier };
  }
  
  async handleCallback(client: any, params: any, codeVerifier: string) {
    const tokenSet = await client.callback(
      process.env.OIDC_REDIRECT_URI,
      params,
      { code_verifier: codeVerifier }
    );
    
    const userinfo = await client.userinfo(tokenSet.access_token);
    
    return {
      accessToken: tokenSet.access_token,
      refreshToken: tokenSet.refresh_token,
      user: userinfo
    };
  }
}
```

## Analytics Integration

### Google Analytics

```typescript
import { BetaAnalyticsDataClient } from '@google-analytics/data';

class AnalyticsService {
  private analyticsClient: BetaAnalyticsDataClient;
  
  async trackEvent(params: {
    category: string;
    action: string;
    label?: string;
    value?: number;
  }) {
    // Track custom events
    await this.analyticsClient.runReport({
      property: `properties/${process.env.GA_PROPERTY_ID}`,
      // ... configuration
    });
  }
}
```

## Geolocation Services

### IP Geolocation

```typescript
import axios from 'axios';

class GeolocationService {
  async getLocationFromIP(ip: string) {
    const response = await axios.get(
      `https://ipapi.co/${ip}/json/`
    );
    
    return {
      country: response.data.country_name,
      city: response.data.city,
      latitude: response.data.latitude,
      longitude: response.data.longitude
    };
  }
  
  async reverseGeocode(lat: number, lon: number) {
    const response = await axios.get(
      `https://nominatim.openstreetmap.org/reverse`,
      {
        params: {
          lat,
          lon,
          format: 'json'
        }
      }
    );
    
    return response.data.display_name;
  }
}
```
