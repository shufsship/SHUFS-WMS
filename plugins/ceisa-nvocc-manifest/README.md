# CEISA NVOCC Manifest plugin

A Claude plugin that files NVOCC house B/L manifests in Indonesia's CEISA 4.0 portal (Manifes Online → NVOCC), inward (BC 1.1 merge) or outward.

## What it does
1. **Extract** each house B/L from PDFs (text or scanned): master/house B/L, vessel and voyage, ports, parties, packages, goods, HS code, weight, volume, containers and seals.
2. **Validate** before touching the portal: ISO 6346 container check digits, same master B/L / vessel / voyage on every house B/L, package and weight totals, duplicates, Indonesian port of loading or discharge, filing deadline. For outward: PEB/NPE coverage per container, transshipment BC 1.1 references, and the before-departure deadline.
3. **Fill** the CEISA NVOCC form in the browser: header, each house B/L, containers.
4. **Confirm** with the user, then send (Kirim Data) only after an explicit yes.
5. **Report** the BC 1.1 number and date or the rejection reason, and produce a CSV filing log per vessel.

The user logs in to CEISA themselves; the plugin never enters passwords or one-time codes, and never submits, amends or cancels without approval.

## Requirements
- A CEISA 4.0 account with an approved carrier (Pengangkut) permit of type NVOCC and the NVOCC menu enabled under Manifes Online.
- A browser tool available to Claude.

## Install
Add this repository as a plugin marketplace, then install the plugin:

```
/plugin marketplace add shufsship/SHUFS-WMS
/plugin install ceisa-nvocc-manifest@shufs-plugins
```

## Use
Attach the house B/L PDFs (and the master B/L if available) and say "file inward" or "file outward".
