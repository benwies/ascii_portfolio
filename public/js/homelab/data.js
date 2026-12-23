/**
 * Public description of the homelab. This file is readable by anyone:
 * no IP addresses, hostnames, ports, rules or open weaknesses in here.
 *
 * x is a share of the diagram width, y and r are pixels.
 * label: side of the text next to a leaf (1 right, -1 left, unset below).
 */
export const NODES = [
  { name: 'internet', x: 0.43, y: 38, r: 16, label: 1, offset: 18, text: 'Nothing gets in by default. Remote access only goes through a WireGuard VPN with its own narrow rules.' },
  { name: 'firewall', x: 0.56, y: 132, r: 37, label: 1, offset: 40, notch: 2.2, text: 'A physical Sophos XG115 running OPNsense. It separates the zones and runs Suricata as IDS.' },
  { name: 'switch', x: 0.4, y: 238, r: 28, label: -1, offset: 34, notch: 0.3, text: 'A Cisco Catalyst 2960 switch carries the VLANs to the firewall over a trunk.' },
  { name: 'admin', x: 0.14, y: 312, r: 23, notch: 4.1, text: 'Management. The only zone that administers the infrastructure.' },
  { name: 'lab', x: 0.77, y: 308, r: 39, notch: 5.6, text: 'Two Proxmox hosts with Wazuh and a Splunk VM. Things get built and broken here.' },
  { name: 'main', x: 0.25, y: 416, r: 33, notch: 1.1, text: 'Everyday devices, kept apart from the lab.' },
  { name: 'tor', x: 0.85, y: 432, r: 21, notch: 3.4, text: 'Its own network with its own rules.' },
  { name: 'wlan', x: 0.68, y: 492, r: 27, notch: 0.9, text: 'My own WiFi in its own VLAN.' },
  { name: 'guest', x: 0.33, y: 512, r: 21, notch: 2.9, text: 'A second SSID for visitors. Internet only, nothing inside.' },
  { name: 'raspberry pi 4', x: 0.47, y: 392, r: 31, label: 1, offset: 36, notch: 5.9, text: 'A self built access point running hostapd, watched by a Wazuh agent. It serves both WiFi networks.' },
];
