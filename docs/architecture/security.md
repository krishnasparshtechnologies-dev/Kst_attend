# Security Architecture

## Overview

Security is a foundational pillar of the Multi-Role Attendance Platform. This document outlines the comprehensive security controls, compliance measures, and best practices implemented throughout the system.

## Security Principles

1. **Defense in Depth**: Multiple layers of security controls
2. **Least Privilege**: Minimal access rights for users and services
3. **Zero Trust**: Verify every access request
4. **Encryption Everywhere**: Data encrypted at rest and in transit
5. **Audit Everything**: Comprehensive logging and monitoring
6. **Security by Design**: Security integrated from the start

## Authentication & Authorization

### Multi-Factor Authentication (MFA)

**Supported MFA Methods:**
- Time-based One-Time Password (TOTP) - Google Authenticator, Authy
- SMS-based OTP
- Email-based OTP
- Hardware security keys (FIDO2/WebAuthn)
- Biometric authentication (for mobile apps)

**MFA Enforcement:**
- Mandatory for admin roles
- Optional but encouraged for all users
- Configurable per organization
- Backup codes for account recovery

### Password Policy

**Requirements:**
- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character
- Cannot be same as last 5 passwords
- Password expiry: 90 days (configurable)
- Account lockout after 5 failed attempts
- Lockout duration: 30 minutes

**Password Hashing:**
- Algorithm: Argon2id
- Memory cost: 64 MB
- Time cost: 3 iterations
- Parallelism: 4 threads
- Salt: 16 bytes (auto-generated per password)

### JWT Token Management

**Access Token:**
- Algorithm: RS256 (RSA-SHA256)
- Expiry: 1 hour
- Payload includes: userId, organizationId, roles, permissions
- Signed with private key
- Verified with public key

**Refresh Token:**
- Expiry: 30 days
- Stored in database with hash
- One-time use (rotated on refresh)
- Revoked on logout
- Max 5 active refresh tokens per user

**Token Security:**
- HTTPOnly cookies for web (prevents XSS)
- Secure flag enabled (HTTPS only)
- SameSite=Strict (prevents CSRF)
- Token fingerprinting (device binding)

### Role-Based Access Control (RBAC)

**System Roles:**

1. **Super Admin**
   - Full system access
   - Manage organizations
   - System configuration
   - Audit log access

2. **Organization Admin**
   - Manage organization settings
   - User management
   - Department management
   - Report access
   - Integration configuration

3. **Manager**
   - View team attendance
   - Approve leave requests
   - Manual attendance marking
   - Team reports
   - User face enrollment (team members)

4. **Employee**
   - Mark own attendance
   - View own attendance history
   - Submit leave requests
   - View own reports
   - Update own profile

**Permission Granularity:**
```
resource:action:scope

Examples:
- users:read:own          // Read own user data
- users:read:department   // Read department users
- users:read:organization // Read all organization users
- attendance:create:own   // Mark own attendance
- attendance:update:team  // Update team attendance
- reports:export:all      // Export all reports
```

### API Key Management

**API Key Types:**
- Read-only keys (reports, analytics)
- Read-write keys (attendance marking, user management)
- Admin keys (full access)

**API Key Security:**
- Prefix-based identification (e.g., `apk_live_...`, `apk_test_...`)
- SHA-256 hashed storage
- Scoped permissions
- IP whitelist support
- Rate limiting per key
- Expiry dates
- Usage tracking
- Revocation capability

## Data Encryption

### Encryption at Rest

**Database Encryption:**
- PostgreSQL: Transparent Data Encryption (TDE)
- Encryption algorithm: AES-256
- Managed by AWS RDS
- Automated key rotation (365 days)

**Object Storage Encryption:**
- S3 Server-Side Encryption (SSE-S3)
- AES-256 encryption
- Automatic encryption on upload
- Encryption keys managed by AWS KMS

**Application-Level Encryption:**
Sensitive fields encrypted at application level before storage:
- User MFA secrets: AES-256-GCM
- Integration credentials: AES-256-GCM
- Face embeddings (optional): AES-256-GCM
- Personal data (GDPR compliance)

**Encryption Implementation:**
```typescript
// Pseudo-code
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

function encrypt(plaintext: string, masterKey: Buffer): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-gcm', masterKey, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return JSON.stringify({
    iv: iv.toString('hex'),
    data: encrypted,
    tag: authTag.toString('hex')
  });
}

function decrypt(ciphertext: string, masterKey: Buffer): string {
  const { iv, data, tag } = JSON.parse(ciphertext);
  
  const decipher = createDecipheriv(
    'aes-256-gcm',
    masterKey,
    Buffer.from(iv, 'hex')
  );
  
  decipher.setAuthTag(Buffer.from(tag, 'hex'));
  
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

### Encryption in Transit

**TLS/SSL Configuration:**
- TLS 1.3 minimum (TLS 1.2 for legacy support)
- Perfect Forward Secrecy (PFS) enabled
- HSTS enabled (max-age: 31536000)
- Certificate pinning for mobile apps
- Automatic certificate renewal (Let's Encrypt)

**Supported Cipher Suites:**
```
TLS_AES_256_GCM_SHA384
TLS_AES_128_GCM_SHA256
TLS_CHACHA20_POLY1305_SHA256
TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
```

**Database Connections:**
- PostgreSQL: SSL/TLS required
- Redis: TLS enabled
- RabbitMQ: TLS enabled

**Internal Service Communication:**
- mTLS (mutual TLS) for service-to-service
- Service mesh (Istio) for automated certificate management
- Certificate rotation every 30 days

## Secrets Management

### AWS Secrets Manager

**Secret Types:**
- Database credentials
- API keys (third-party services)
- JWT signing keys
- Encryption master keys
- Integration credentials
- SMTP credentials

**Secret Rotation:**
- Automated rotation every 90 days
- Zero-downtime rotation
- Rotation Lambda functions
- Notification on rotation failure

**Access Control:**
- IAM role-based access
- Least privilege principle
- Audit logging for secret access
- Secrets tagged by environment

### Environment Variables

**Prohibited in Environment Variables:**
- Passwords
- API keys
- Encryption keys
- Any sensitive credentials

**Allowed in Environment Variables:**
- Feature flags
- Non-sensitive configuration
- Public endpoints
- Log levels

## Face Recognition Security

### Biometric Data Protection

**Face Embedding Security:**
- Embeddings stored as vectors (not raw images)
- Optional encryption at rest
- Access restricted to face service
- Cannot reverse-engineer original face
- Comply with GDPR, CCPA, BIPA

**Liveness Detection:**
- Passive liveness (challenge-response not required)
- Active liveness (user performs actions)
- Detection of printed photos
- Detection of digital screen replays
- Detection of 3D masks
- Minimum liveness score: 0.85

**Anti-Spoofing Measures:**
- Multi-frame analysis
- Depth perception
- Texture analysis
- Motion detection
- Reflection analysis
- Challenge-based verification (optional)

### Face Data Privacy

**Data Minimization:**
- Store only face embeddings (128-512 dimensions)
- Original photos deleted after embedding extraction
- Thumbnail stored for UI (optional, configurable)
- No unnecessary metadata collected

**User Consent:**
- Explicit consent required for face enrollment
- Consent tracked and audited
- Right to withdraw consent
- Data deletion within 30 days of withdrawal

**Data Retention:**
- Face data deleted within 30 days of user account deletion
- Temporary face photos deleted immediately after processing
- Audit logs retained separately (anonymized)

## Network Security

### Virtual Private Cloud (VPC)

**Network Segmentation:**
```
VPC: 10.0.0.0/16

Subnets:
- Public Subnet A:  10.0.1.0/24 (Load Balancers)
- Public Subnet B:  10.0.2.0/24 (Load Balancers)
- Private Subnet A: 10.0.10.0/24 (Application Layer)
- Private Subnet B: 10.0.11.0/24 (Application Layer)
- Data Subnet A:    10.0.20.0/24 (Databases)
- Data Subnet B:    10.0.21.0/24 (Databases)
```

**Security Groups:**

1. **Load Balancer SG:**
   - Inbound: 443 (HTTPS) from 0.0.0.0/0
   - Inbound: 80 (HTTP) from 0.0.0.0/0 (redirects to 443)
   - Outbound: All to Application SG

2. **Application SG:**
   - Inbound: 3000-8000 from Load Balancer SG
   - Outbound: 5432 to Database SG
   - Outbound: 6379 to Redis SG
   - Outbound: 5672 to RabbitMQ SG
   - Outbound: 443 to 0.0.0.0/0 (external APIs)

3. **Database SG:**
   - Inbound: 5432 from Application SG
   - Outbound: None

4. **Redis SG:**
   - Inbound: 6379 from Application SG
   - Outbound: None

5. **RabbitMQ SG:**
   - Inbound: 5672 from Application SG
   - Outbound: None

**Network ACLs:**
- Stateless firewall at subnet level
- Deny all by default
- Explicit allow rules for required traffic
- DDoS protection rules

### DDoS Protection

**AWS Shield Standard:**
- Automatic protection against common DDoS attacks
- No additional cost

**AWS Shield Advanced (Optional):**
- Advanced DDoS protection
- 24/7 DDoS Response Team (DRT)
- Cost protection

**Rate Limiting:**
- Global rate limit: 1000 req/min per IP
- Endpoint-specific rate limits:
  - `/api/auth/login`: 5 req/min per IP
  - `/api/attendance/check-in`: 10 req/min per user
  - `/api/face/enroll`: 5 req/min per user
  - `/api/reports/generate`: 5 req/hour per user

**WAF Rules:**
- SQL injection protection
- XSS protection
- Known malicious IP blocking
- Geo-blocking (optional)
- Bot detection
- Request size limits (10MB)

## Application Security

### Input Validation

**Server-Side Validation:**
- All user inputs validated
- Schema validation (Zod, class-validator)
- Type checking (TypeScript)
- Sanitization of HTML inputs
- File upload validation (type, size, content)

**SQL Injection Prevention:**
- Parameterized queries only
- ORM usage (TypeORM) with safe APIs
- No dynamic SQL construction
- Database user with minimal privileges

**XSS Prevention:**
- Content Security Policy (CSP)
- Output encoding
- HTTPOnly cookies
- X-XSS-Protection header
- Sanitize user-generated content

**CSRF Prevention:**
- CSRF tokens for state-changing operations
- SameSite cookie attribute
- Origin and Referer header validation

### File Upload Security

**Allowed File Types:**
- Images: JPEG, PNG (for face enrollment)
- Documents: PDF, Excel, CSV (for reports)

**File Upload Validation:**
```typescript
async function validateUpload(file: Express.Multer.File) {
  // Check file size
  if (file.size > 10 * 1024 * 1024) { // 10MB
    throw new Error('File too large');
  }
  
  // Check MIME type
  const allowedTypes = ['image/jpeg', 'image/png'];
  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type');
  }
  
  // Check file signature (magic bytes)
  const signature = await getFileSignature(file.buffer);
  if (!isValidSignature(signature, file.mimetype)) {
    throw new Error('File signature mismatch');
  }
  
  // Scan for malware (optional)
  await scanForMalware(file.buffer);
  
  return true;
}
```

**File Storage:**
- Files stored in S3 with private ACL
- Presigned URLs for temporary access (5 minutes)
- Files scanned for malware on upload
- Files encrypted at rest
- Original filename not used (UUID-based naming)

### Dependency Security

**Dependency Scanning:**
- npm audit on every build
- Snyk for continuous monitoring
- Automated PRs for security updates
- Dependabot alerts enabled

**Docker Image Scanning:**
- Trivy for vulnerability scanning
- Scan on build and periodically
- Block deployment of critical vulnerabilities
- Base images regularly updated

## Audit Logging

### Audit Events

**Authentication Events:**
- User login (success/failure)
- User logout
- MFA enabled/disabled
- Password reset
- Account locked/unlocked

**Authorization Events:**
- Permission granted/revoked
- Role assigned/removed
- API key created/revoked

**Data Events:**
- User created/updated/deleted
- Attendance marked/updated
- Leave request submitted/approved/rejected
- Report generated/exported
- Face enrolled/deleted
- Organization settings changed

**Security Events:**
- Failed authentication attempts
- Suspicious activity detected
- Rate limit exceeded
- Malware detected
- Encryption key rotated

### Audit Log Format

```json
{
  "id": "uuid",
  "timestamp": "2024-01-15T10:00:00.000Z",
  "level": "info",
  "eventType": "user.login",
  "actor": {
    "userId": "uuid",
    "email": "user@example.com",
    "ip": "192.168.1.100",
    "userAgent": "Mozilla/5.0..."
  },
  "resource": {
    "type": "user",
    "id": "uuid"
  },
  "action": "login",
  "result": "success",
  "metadata": {
    "mfaUsed": true,
    "loginMethod": "password"
  },
  "changes": null
}
```

### Audit Log Storage

- Logs stored in Elasticsearch
- Retention: 1 year (minimum)
- Immutable logs (append-only)
- Tamper-proof (checksums)
- Encrypted at rest
- Access restricted to security team
- Regular exports to S3 (compliance)

## Compliance

### GDPR (General Data Protection Regulation)

**Data Subject Rights:**
- Right to access (export user data)
- Right to rectification (update user data)
- Right to erasure (delete user data)
- Right to data portability
- Right to withdraw consent

**Implementation:**
- Data export API endpoint
- Data anonymization on deletion
- Consent management system
- Privacy policy acceptance tracking
- Cookie consent banner

### CCPA (California Consumer Privacy Act)

**Consumer Rights:**
- Right to know
- Right to delete
- Right to opt-out
- Right to non-discrimination

**Implementation:**
- "Do Not Sell My Personal Information" link
- Opt-out mechanism
- Disclosure of data collection practices

### SOC 2 Type II

**Trust Service Criteria:**
- Security
- Availability
- Processing Integrity
- Confidentiality
- Privacy

**Implementation:**
- Annual audit by third-party auditor
- Continuous monitoring
- Documented policies and procedures
- Regular security assessments

### BIPA (Biometric Information Privacy Act)

**Requirements:**
- Informed consent for biometric data collection
- Written policy on retention and destruction
- Prohibition on selling biometric data
- Reasonable security measures

**Implementation:**
- Explicit consent flow for face enrollment
- Biometric data retention policy (documented)
- No third-party sharing of biometric data
- Encryption and access controls

## Incident Response

### Security Incident Response Plan

**Phases:**
1. **Preparation**: Tools, training, documentation
2. **Detection**: Monitoring, alerts, reports
3. **Containment**: Isolate affected systems
4. **Eradication**: Remove threat, patch vulnerabilities
5. **Recovery**: Restore systems, verify integrity
6. **Lessons Learned**: Post-incident review, improve controls

**Incident Severity Levels:**
- **P0 (Critical)**: Data breach, system-wide outage
- **P1 (High)**: Partial outage, security vulnerability exploited
- **P2 (Medium)**: Performance degradation, non-critical vulnerability
- **P3 (Low)**: Minor issue, potential vulnerability

**Response Times:**
- P0: Immediate (< 15 minutes)
- P1: < 1 hour
- P2: < 4 hours
- P3: < 24 hours

**Communication Plan:**
- Internal notification (Slack, PagerDuty)
- Management notification
- Customer notification (if applicable)
- Regulatory notification (if required)
- Post-mortem documentation

### Data Breach Response

**Immediate Actions:**
1. Contain the breach (isolate systems)
2. Assess the scope (what data, how many users)
3. Notify security team and management
4. Preserve evidence (logs, system snapshots)

**Within 24 Hours:**
1. Complete initial investigation
2. Notify affected users (if required)
3. Notify regulators (GDPR: 72 hours)
4. Engage legal counsel
5. Prepare public statement (if applicable)

**Post-Breach:**
1. Complete forensic investigation
2. Implement remediation measures
3. Update security controls
4. Conduct lessons learned session
5. Monitor for further activity

## Security Testing

### Penetration Testing
- Annual third-party penetration testing
- Scope: Web application, API, infrastructure
- Remediation of findings within 30 days

### Vulnerability Scanning
- Weekly automated vulnerability scans
- Immediate scanning of new deployments
- Prioritized remediation based on CVSS score

### Security Code Review
- Manual code review for security-critical changes
- Automated SAST (Static Application Security Testing)
- Focus areas: authentication, authorization, data handling

### Bug Bounty Program
- Private bug bounty program (HackerOne, Bugcrowd)
- Rewards based on severity
- Responsible disclosure policy
- Scope: web application, API, mobile apps

## Security Training

### Employee Security Training
- Onboarding security training (required)
- Annual security awareness training
- Phishing simulations (quarterly)
- Incident response training (security team)

### Secure Development Training
- OWASP Top 10 training
- Secure coding practices
- Security-focused code reviews
- Threat modeling workshops

## Third-Party Security

### Vendor Risk Assessment
- Security questionnaire for all vendors
- SOC 2 report review (if applicable)
- Data processing agreements
- Regular vendor security reviews

### Third-Party Integrations
- OAuth 2.0 for authentication
- Scoped permissions (least privilege)
- Audit logging of third-party access
- Regular review of active integrations

## Monitoring & Alerting

### Security Monitoring

**Real-time Monitoring:**
- Failed login attempts (5+ in 5 minutes)
- Privilege escalation attempts
- Unusual data access patterns
- Anomalous API usage
- Malware detection
- DDoS attacks

**SIEM (Security Information and Event Management):**
- Centralized log collection
- Correlation rules for threat detection
- Automated incident creation
- Integration with incident response tools

**Alerting:**
- Critical alerts: PagerDuty
- High alerts: Slack + Email
- Medium/Low alerts: Email

## Security Metrics

**Key Security Metrics:**
- Mean Time to Detect (MTTD)
- Mean Time to Respond (MTTR)
- Number of security incidents
- Vulnerability patching time
- Failed authentication rate
- MFA adoption rate
- Security training completion rate
- Audit log coverage
- Encryption coverage

**Target Metrics:**
- MTTD: < 15 minutes
- MTTR: < 1 hour (critical)
- Security incidents: 0 per month
- Vulnerability patching: < 7 days
- MFA adoption: > 90%
- Audit log coverage: 100%
- Encryption coverage: 100%
