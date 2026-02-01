/*
  # Remove Unused Antivirus Providers

  1. Changes
    - Keep only Bitdefender Cloud and Wazuh Security Platform
    - Remove all other antivirus providers

  2. Providers Removed
    - ClamAV Cloud
    - ClamAV REST API
    - Cloudmersive Virus Scan
    - Custom Endpoint
    - MetaDefender
    - VirusTotal
*/

-- Delete all providers except Bitdefender Cloud and Wazuh Security Platform
DELETE FROM antivirus_settings
WHERE provider NOT IN ('bitdefender', 'wazuh');
