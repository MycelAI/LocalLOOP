// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

/** The pages of every section, listed in a row above each page (SectionTabs). */

export const sectionConfigs = {
  docs: {
    title: 'Docs',
    href: '/docs/',
    groups: [
      {
        label: 'Guides',
        links: [
          { href: '/docs/implementation/', label: 'Implementation' },
          { href: '/docs/regulatory-alignment/', label: 'Regulatory alignment' },
          { href: '/docs/lab-demo/', label: 'Lab demo' },
          { href: '/docs/federation/', label: 'Federation handshake' },
          { href: '/docs/security/', label: 'Security guide' },
          { href: '/docs/secure-coding/', label: 'Secure coding' },
          { href: '/docs/incident-response/', label: 'Incident response' },
          { href: '/docs/api/', label: 'API docs' },
          { href: '/docs/metrics/', label: 'Metrics' }
        ]
      },
      {
        label: 'Reference',
        links: [
          { href: '/docs/faq/', label: 'FAQ' },
          { href: '/docs/glossary/', label: 'Glossary' },
          { href: '/docs/threat-model/', label: 'Threat model' },
          { href: '/docs/dpia-lite/', label: 'DPIA lite' },
          { href: '/docs/licenses/', label: 'Licences' }
        ]
      }
    ]
  },

  protocol: {
    title: 'Protocol',
    href: '/protocol/',
    groups: [
      {
        label: 'Reference',
        links: [
          { href: '/protocol/what-is-loop/', label: 'What is LOOP?' },
          { href: '/protocol/spec/', label: 'Specification' },
          { href: '/protocol/changelog/', label: 'Changelog' },
          { href: '/protocol/security/', label: 'Security policy' }
        ]
      }
    ]
  },

  governance: {
    title: 'Governance',
    href: '/governance/',
    groups: [
      {
        label: 'RFCs',
        links: [
          { href: '/governance/rfcs/', label: 'RFC guide' },
          { href: '/governance/template/', label: 'RFC template' },
          { href: '/governance/smart-contracts/', label: 'Smart contract RFC' },
          { href: '/governance/solo-operator/', label: 'Solo operator RFC' }
        ]
      },
      {
        label: 'Policies',
        links: [
          { href: '/governance/charter/', label: 'Charter' },
          { href: '/governance/claims-policy/', label: 'Claims policy' }
        ]
      }
    ]
  },

  library: {
    title: 'Library',
    href: '/library/',
    groups: [
      {
        label: 'Artifacts',
        links: [
          { href: '/library/schemas/', label: 'Schemas' },
          { href: '/library/examples/', label: 'Examples' }
        ]
      }
    ]
  },

  platform: {
    title: 'Platform',
    href: '/platform/',
    groups: [
      {
        label: 'Identity layers',
        links: [
          { href: '/platform/materialdna/', label: 'MaterialDNA' },
          { href: '/platform/productdna/', label: 'ProductDNA' }
        ]
      },
      {
        label: 'Exchange mechanics',
        links: [
          { href: '/platform/loopcoin/', label: 'LoopCoin' },
          { href: '/platform/loopsignal/', label: 'LoopSignal' },
          { href: '/platform/loopcost/', label: 'LoopCost' }
        ]
      },
      {
        label: 'City portals',
        links: [
          { href: '/platform/city-portals/', label: 'City portals' },
          { href: '/platform/demo-city/', label: 'DEMO City' },
          { href: '/platform/scenarios/', label: 'Scenarios' }
        ]
      }
    ]
  },

  engage: {
    title: 'Engage',
    href: '/interest/',
    groups: [
      {
        label: 'Engage',
        links: [
          { href: '/interest/', label: 'Expression of interest' },
          { href: '/projects/', label: 'Project hub' },
          { href: '/contribute/', label: 'Contribute' }
        ]
      }
    ]
  }
};
