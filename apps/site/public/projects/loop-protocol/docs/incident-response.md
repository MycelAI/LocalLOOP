# Incident Response Playbook

This playbook covers the localLOOP lab services at https://loop.urbnia.com and
https://loop.urbnia.com/api/. Contact: dev@mycel-ai.de (maintainer: GitHub
`alpha912`). Lab demo only.

## 1. Preparation
- Know where failures show: `systemctl --failed`, the journal of the
  `localloop-backend-*` units, and the alert webhook if one is set.
- Keep a recent, tested backup (see the
  [backup and restore runbook](backup-restore-runbook.md)).

## 2. Identification
- Note when and how the incident was discovered.
- Find out which services, data and credentials are affected.

## 3. Containment
- Stop public API access by stopping the `api` service in `apps/backend`; the
  site then answers `/api/` with a 503.
- Before changing anything, keep a copy of the container logs and the latest
  database dump.
- Replace exposed credentials.

## 4. Personal data check
- The interest registry holds names, organisations and email addresses. Copies
  exist in the nightly database dumps. Server logs hold IP addresses.
- Record which fields and how many people are affected, and the likely
  consequences.
- If personal data was exposed, lost or altered, notify the data protection
  authority without undue delay and, where feasible, within 72 hours of becoming
  aware of it (GDPR Article 33), unless a risk to the people affected is
  unlikely. For Mycel UG (haftungsbeschränkt) this is the Berliner Beauftragte
  für Datenschutz und Informationsfreiheit (https://www.datenschutz-berlin.de).
  Record the reasoning if no notification is made.
- If the risk to those people is high, inform them directly as well (GDPR
  Article 34).

## 5. Eradication
- Remove malicious files and fix the cause.
- Compare the system with a known good release and backup.

## 6. Recovery
- Restore data if needed, then start the services one at a time.
- Check `/health`, the public pages and the logs for signs of recurrence.

## 7. Post-incident review
- Document the timeline, the impact and the decisions made.
- Fix what made the incident possible or slow to notice, and update this
  playbook.
- Report findings to the people and organisations affected where required.
