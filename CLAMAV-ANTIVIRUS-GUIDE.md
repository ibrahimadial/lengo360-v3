# ClamAV Antivirus Integration Guide

This guide explains how to set up and configure ClamAV antivirus scanning for file uploads in Lengo360.

## Overview

The antivirus system automatically scans uploaded files for threats using ClamAV, quarantines infected files, and provides comprehensive security monitoring.

## Features

- **Automatic Scanning**: Files are scanned on upload before being permanently stored
- **Threat Detection**: Real-time malware and virus detection using ClamAV
- **Auto-Quarantine**: Infected files are automatically quarantined and removed
- **Scan History**: Complete audit trail of all file scans
- **Daily Limits**: Configurable daily scan limits to manage costs
- **File Type Blocking**: Block specific file extensions (e.g., .exe, .bat)
- **Notifications**: Email alerts when threats are detected

## Architecture

```
User Upload → Storage → Edge Function → ClamAV API → Result
                ↓                           ↓
              Scan Log               Quarantine (if infected)
```

## Setup Options

### Option 1: ClamAV REST API (Recommended)

Deploy your own ClamAV REST API service:

```bash
# Using Docker
docker run -d -p 8080:8080 \
  --name clamav-rest \
  mkodockx/docker-clamav-rest-api

# Wait for virus database to update (5-10 minutes)
docker logs -f clamav-rest
```

Update settings in Portal Admin:
- **API Endpoint**: `http://your-server:8080/scan`
- **Provider**: `clamav_rest`

### Option 2: ClamAV as a Service

Use a managed ClamAV service provider:

1. **ClamAV Cloud** (paid)
   - Sign up at https://clamav.cloud
   - Get your API key
   - Update endpoint and API key in settings

2. **AWS ClamAV Lambda** (self-hosted on AWS)
   - Deploy ClamAV Lambda function
   - Configure S3 bucket scanning
   - Update endpoint URL in settings

### Option 3: Local ClamAV (Development Only)

For local testing:

```bash
# Install ClamAV
sudo apt-get install clamav clamav-daemon

# Update virus database
sudo freshclam

# Start daemon
sudo systemctl start clamav-daemon

# Install REST wrapper
npm install -g clamav-rest-api
clamav-rest-api --port 8080
```

## Configuration

### Portal Admin Settings

Access: Portal Admin → Security → Antivirus

#### General Settings
- **Enabled**: Enable/disable antivirus scanning
- **Scan on Upload**: Automatically scan files on upload
- **Auto Quarantine**: Automatically quarantine infected files
- **Max File Size**: Maximum file size to scan (MB)
- **Scan Timeout**: Maximum time for scan operation (seconds)
- **Daily Scan Limit**: Maximum scans per day

#### File Type Settings
- **Blocked File Types**: Array of extensions to block (e.g., `.exe`, `.bat`, `.cmd`)
- **Allowed File Types**: Optional whitelist of allowed extensions

#### Notification Settings
- **Notify on Threat**: Send email notifications for detected threats
- **Notification Emails**: Email addresses to receive alerts

### Environment Variables

No additional environment variables needed - configuration is stored in database.

## Usage in Code

### Basic File Scan

```typescript
import { useAntivirusScan } from '../hooks/useAntivirusScan';

function MyComponent() {
  const { scanFile, scanning } = useAntivirusScan();

  async function handleUpload(file: File) {
    // Upload file first
    const { error } = await supabase.storage
      .from('documents')
      .upload(filePath, file);

    if (error) throw error;

    // Then scan it
    const scanResult = await scanFile(
      file,
      'documents',
      filePath,
      companyId
    );

    if (!scanResult.success) {
      alert(`Threat detected: ${scanResult.threat_found}`);
      // File is already quarantined
    }
  }
}
```

### Upload and Scan (Recommended)

```typescript
import { useAntivirusScan } from '../hooks/useAntivirusScan';

function MyComponent() {
  const { uploadAndScan, scanning } = useAntivirusScan();
  const [progress, setProgress] = useState(0);

  async function handleUpload(file: File) {
    const result = await uploadAndScan(
      file,
      'documents',
      `${companyId}/${file.name}`,
      companyId,
      {
        onProgress: setProgress,
        skipScan: false
      }
    );

    if (!result.uploaded) {
      alert('Upload failed: ' + result.error);
      return;
    }

    if (!result.scanned) {
      alert('File uploaded but not scanned');
      return;
    }

    if (!result.scanResult?.success) {
      alert('Threat detected and quarantined');
      return;
    }

    alert('File uploaded and scanned successfully');
  }
}
```

## Database Tables

### file_scans
Logs all file scan operations:
- `scan_status`: pending, scanning, clean, infected, suspicious, error
- `threat_found`: Name of detected threat
- `action_taken`: allowed, quarantined, deleted, pending_review
- `scan_duration_ms`: Time taken for scan

### quarantined_files
Stores information about quarantined files:
- `threat_name`: Name of detected malware/virus
- `threat_severity`: low, medium, high, critical
- `review_status`: pending, false_positive, confirmed_threat, restored, permanently_deleted

### antivirus_settings
Global antivirus configuration (single row)

## Security Best Practices

1. **Always Enable Scanning**
   - Never disable scanning in production
   - Use for all file uploads from users

2. **File Type Restrictions**
   - Block executable file types by default
   - Maintain strict whitelist for allowed types

3. **Quarantine Review**
   - Regularly review quarantined files
   - Delete confirmed threats permanently
   - Investigate false positives

4. **Monitor Scan Logs**
   - Review scan history regularly
   - Track scanning patterns
   - Monitor for scan errors

5. **Update ClamAV**
   - Keep virus definitions updated (automatic with most setups)
   - Update ClamAV engine regularly
   - Monitor ClamAV security advisories

## Troubleshooting

### Scans Failing
1. Check ClamAV service is running
2. Verify API endpoint is accessible
3. Check API key if required
4. Increase scan timeout if needed

### Daily Limit Reached
1. Increase daily_scan_limit in settings
2. Consider upgrading to unlimited scanning
3. Review scan patterns for abuse

### False Positives
1. Review quarantined file
2. Submit to ClamAV for analysis
3. Mark as false positive in system
4. Consider file type whitelist

### Performance Issues
1. Increase scan timeout
2. Reduce max file size
3. Use faster ClamAV deployment
4. Consider async scanning for large files

## Cost Considerations

### Self-Hosted ClamAV
- **Pros**: No per-scan costs, unlimited scanning
- **Cons**: Server hosting costs, maintenance overhead
- **Best for**: High volume, predictable costs

### ClamAV Cloud
- **Pros**: No infrastructure, automatic updates
- **Cons**: Per-scan pricing, can get expensive
- **Best for**: Low to medium volume

## Monitoring

Track key metrics:
- Total scans per day
- Threats detected
- Scan failure rate
- Average scan duration
- Quarantine review time

## Support

For issues or questions:
- Check ClamAV documentation: https://docs.clamav.net/
- Review scan logs in Portal Admin
- Contact your security team

## Updates

Last updated: December 27, 2024
Version: 1.0.0
